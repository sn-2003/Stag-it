import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth.config"
import crypto from "crypto"
import Razorpay from "razorpay"
import { Prisma } from "@prisma/client"

type RazorpayInstance = InstanceType<typeof Razorpay>

interface OrderData {
  id: string
  amount: number
  currency: string
  status: string
}

const eventWithClubAndTicketsQuery = Prisma.validator<Prisma.EventDefaultArgs>()({
  include: {
    ticketTypes: true,
    club: {
      select: {
        id: true,
        name: true,
        isPaymentEnabled: true,
        razorpayAccountId: true,
        razorpayOauthSetupComplete: true,
      },
    },
  },
})

type EventWithClubAndTickets = Prisma.EventGetPayload<typeof eventWithClubAndTicketsQuery>

export async function POST(request: NextRequest) {
  try {
    const { amount, eventId, userId, ticketTypeId, quantity = 1 } = await request.json()
    
    if (!eventId) {
      return NextResponse.json({ error: "Event ID is required" }, { status: 400 })
    }
    
    // Verify user authentication
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized - No session" }, { status: 401 })
    }

    // Use the session user ID if userId is not provided
    const effectiveUserId = userId || session.user.id
    const userEmail = session.user.email
    
    if (!effectiveUserId && !userEmail) {
      return NextResponse.json({ 
        error: "No user identification available"
      }, { status: 400 })
    }
    
    if (userId && session.user.id !== userId) {
      return NextResponse.json({ error: "Unauthorized - User ID mismatch" }, { status: 403 })
    }
    

    // Get event details with club information
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      ...eventWithClubAndTicketsQuery,
    })

    if (!event || !event.club) {
      return NextResponse.json({ error: "Event or club not found" }, { status: 404 })
    }

    // Verify the club has payment enabled
    if (!event.club.isPaymentEnabled) {
      return NextResponse.json({ error: "Payments are not enabled for this club" }, { status: 400 })
    }


    // Check if this is a retry attempt
    const isRetry = request.nextUrl.searchParams.get('retry') === 'true';
    let existingPaymentId = request.nextUrl.searchParams.get('paymentId');
    
    // If this is a retry, get the existing payment
    if (isRetry && existingPaymentId) {
      const existingPayment = await prisma.$queryRaw<Array<{
        id: string
        payment_status: string
        retry_attempts: number | null
        last_retry_attempt: Date | null
      }>>`
        SELECT id, payment_status, retry_attempts, last_retry_attempt
        FROM payments
        WHERE id = ${existingPaymentId}::uuid
        AND user_id = ${effectiveUserId}::uuid
        AND payment_status = 'FAILED'
        AND (retry_attempts IS NULL OR retry_attempts < 3)
        LIMIT 1
      `

      if (existingPayment && existingPayment.length > 0) {
        const payment = existingPayment[0];
        const now = new Date();
        const lastAttempt = payment.last_retry_attempt ? new Date(payment.last_retry_attempt) : null;
        const minRetryTime = lastAttempt ? new Date(lastAttempt.getTime() + 15 * 60 * 1000) : now;
        
        if (now < minRetryTime) {
          const minutesLeft = Math.ceil((minRetryTime.getTime() - now.getTime()) / (60 * 1000));
          return NextResponse.json({
            success: false,
            error: 'RETRY_TOO_SOON',
            message: `Please wait ${minutesLeft} minutes before retrying`,
            retryAfter: minRetryTime.toISOString()
          }, { status: 429 });
        }
      }
    }

    // Get the appropriate Razorpay client
    const razorpay = getRazorpayClient(event.club);

    // Validate ticket type if provided
    let ticketType = null
    if (ticketTypeId) {
      ticketType = event.ticketTypes.find((tt: { id: string }) => tt.id === ticketTypeId)
      if (!ticketType) {
        return NextResponse.json({ error: "Invalid ticket type" }, { status: 400 })
      }

      // Check availability
      if (ticketType.maxQuantity && ticketType.soldCount + quantity > ticketType.maxQuantity) {
        return NextResponse.json({ error: "Not enough tickets available" }, { status: 400 })
      }
    }
    // Check if user already has a ticket
    const existingTicket = await prisma.ticket.findFirst({
      where: {
        userId: effectiveUserId,
        eventId
      }
    })

    if (existingTicket) {
      return NextResponse.json({ error: "You already have a ticket for this event" }, { status: 400 })
    }

    // Create order ID
    const orderId = `order_${Date.now()}_${crypto.randomBytes(8).toString("hex")}`
    
    // Create Razorpay order
    const orderResponse = await razorpay.orders.create({
      amount: Math.round(amount * 100), // Convert to paise and ensure integer
      currency: 'INR',
      receipt: orderId,
      payment_capture: true
    })
    
    // Type assertion for the order response
    const order = orderResponse as unknown as {
      id: string
      amount: number
      currency: string
      status: string
      [key: string]: any
    }

    let payment;
    if (isRetry && existingPaymentId) {
      payment = await prisma.payment.update({
        where: {
          id: existingPaymentId,
          userId: effectiveUserId,
          paymentStatus: 'FAILED',
        },
        data: {
          paymentStatus: 'PENDING',
          razorpayOrderId: order.id,
          retryAttempts: { increment: 1 },
          lastRetryAttempt: new Date(),
          errorCode: null,
          errorDescription: null,
        },
        select: { id: true },
      });
    } else {
      payment = await prisma.payment.create({
        data: {
          userId: effectiveUserId,
          eventId: event.id,
          ticketTypeId: ticketTypeId,
          amount: Number(amount),
          currency: 'INR',
          paymentMethod: 'razorpay',
          paymentStatus: 'PENDING',
          razorpayOrderId: order.id,
                  },
        select: { id: true },
      });
    }


    return NextResponse.json({
      success: true,
      data: {
        orderId: order.id,
        paymentId: payment.id,
        amount: order.amount,
        currency: order.currency,
        key: process.env.RAZORPAY_KEY_ID,
        name: event.club.name,
        description: `Payment for ${event.title}`,
        prefill: {
          name: session.user.name || '',
          email: userEmail || '',
          contact: ''
        },
        notes: {
          address: 'Razorpay Corporate Office',
          payment_id: payment.id,
          is_retry: isRetry.toString(),
          retry_attempt: isRetry ? 
            (await prisma.$queryRaw<Array<{retry_attempts: number}>>`
              SELECT COALESCE(retry_attempts, 0) as retry_attempts 
              FROM payments 
              WHERE id = ${payment.id}::uuid
            `)[0]?.retry_attempts || 0 : 0
        },
        theme: {
          color: '#3399cc'
        }
      }
    })
  } catch (error) {
    console.error('Error creating order:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'ORDER_CREATION_FAILED',
        message: 'Failed to create order',
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}

function getRazorpayClient(club: NonNullable<EventWithClubAndTickets['club']>): RazorpayInstance {
  const platformKeyId = process.env.RAZORPAY_KEY_ID!;
  const platformKeySecret = process.env.RAZORPAY_KEY_SECRET!;

  if (club.razorpayOauthSetupComplete && club.razorpayAccountId) {
    // Use platform credentials but create order on behalf of the club's connected account
    return new Razorpay({
      key_id: platformKeyId,
      key_secret: platformKeySecret,
      headers: {
        'X-Razorpay-Account': club.razorpayAccountId,
      },
    });
  } else {
    // Fallback to platform's own account
    return new Razorpay({
      key_id: platformKeyId,
      key_secret: platformKeySecret,
    });
  }
}

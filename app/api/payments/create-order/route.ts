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
    ticketTypes: {
      select: {
        id: true,
        name: true,
        description: true,
        price: true,
        maxQuantity: true,
        soldCount: true,
        isActive: true,
        eventId: true,
        createdAt: true,
        updatedAt: true,
      },
    },
    club: {
      select: {
        id: true,
        name: true,
        isPaymentEnabled: true,
        razorpayAccountId: true,
        razorpayOauthSetupComplete: true,
      },
    },
    _count: {
      select: {
        tickets: true,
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

    // Check if we should use platform's Razorpay account as fallback
    const usePlatformAccount = !event.club.isPaymentEnabled || 
                             !event.club.razorpayAccountId || 
                             !event.club.razorpayOauthSetupComplete;

    if (usePlatformAccount) {
      console.log('Using platform Razorpay account for payment processing');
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
    // Create a modified club object for the Razorpay client
    const razorpayClientConfig = {
      ...event.club,
      // If using platform account, override the settings
      ...(usePlatformAccount ? {
        razorpayAccountId: undefined,
        razorpayOauthSetupComplete: false
      } : {})
    };
    
    const razorpay = getRazorpayClient(razorpayClientConfig);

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
    
    // Calculate amount based on ticket type
    let calculatedAmount = 0;
    
    if (ticketType) {
      // If we have a ticket type, use its price
      let ticketPrice = 0;
      
      if (typeof ticketType.price === 'number') {
        ticketPrice = ticketType.price;
      } else if (ticketType.price && typeof ticketType.price === 'object' && 'toNumber' in ticketType.price) {
        // Handle Decimal.js or similar object
        ticketPrice = ticketType.price.toNumber();
      } else {
        // Fallback to parsing as number
        ticketPrice = Number(ticketType.price) || 0;
      }
      
      calculatedAmount = Math.max(0, ticketPrice) * (quantity || 1);
      console.log('Calculated amount from ticket type:', { 
        ticketTypeId: ticketType.id, 
        price: ticketType.price, 
        parsedPrice: ticketPrice,
        quantity: quantity || 1,
        calculatedAmount 
      });
    } else {
      // If no ticket type, use the provided amount or default to 100 INR
      calculatedAmount = amount && !isNaN(Number(amount)) 
        ? Number(amount) 
        : 100; // Default to 100 INR
      console.warn('No ticket type specified, using provided/default amount:', calculatedAmount);
    }

    // Ensure amount is a positive integer in paise (smallest currency unit)
    const amountInPaise = Math.max(100, Math.round(calculatedAmount * 100)); // Minimum 1 INR
    
    if (isNaN(amountInPaise) || amountInPaise <= 0) {
      console.error('Invalid amount calculated:', { amount, calculatedAmount, amountInPaise });
      return NextResponse.json(
        { error: 'Invalid amount specified for payment' },
        { status: 400 }
      );
    }

    console.log('Creating Razorpay order with amount:', {
      originalAmount: amount,
      calculatedAmount,
      amountInPaise,
      quantity,
      ticketTypeId,
      ticketPrice: ticketType?.price,
      ticketType: ticketType
    });

    // Create Razorpay order
    const orderResponse = await razorpay.orders.create({
      amount: amountInPaise,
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
          amount: Number(amount),
          currency: 'INR',
          paymentMethod: 'razorpay',
          paymentStatus: 'PENDING',
          razorpayOrderId: order.id,
        },
        select: { id: true },
      });
    }

    // Create PaymentItem if ticketTypeId is provided
    if (ticketTypeId && ticketType) {
      const unitPrice = typeof ticketType.price === 'number' 
        ? ticketType.price 
        : Number(ticketType.price);
      
      await prisma.paymentItem.create({
        data: {
          paymentId: payment.id,
          ticketTypeId: ticketTypeId,
          quantity: quantity || 1,
          unitPrice: unitPrice,
          totalPrice: unitPrice * (quantity || 1),
        },
      });
    }


    // Return the amount in paise as a number (not string)
    // Razorpay expects the amount in the smallest currency unit (paise for INR)
    return NextResponse.json({
      success: true,
      data: {
        orderId: order.id,
        paymentId: payment.id,
        amount: amountInPaise, // Use the calculated amount in paise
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

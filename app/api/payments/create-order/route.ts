import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import crypto from "crypto"
import Razorpay from "razorpay"

// Define types for the event with club data
type EventWithClub = {
  id: string
  title: string
  description: string | null
  clubId: string
  club: {
    id: string
    name: string
    razorpay_key_id: string | null
    razorpay_key_secret: string | null
    is_payment_enabled: boolean
  } | null
  ticketTypes: Array<{
    id: string
    name: string
    price: number
    quantity: number
    available: number
    maxQuantity?: number
    soldCount?: number
  }>
}

type RazorpayInstance = InstanceType<typeof Razorpay>

interface OrderData {
  id: string
  amount: number
  currency: string
  status: string
}

declare global {
  interface Headers {
    get(name: string): string | null
  }
}

export async function POST(request: NextRequest) {
  try {
    const { amount, eventId, userId, ticketTypeId, quantity = 1 } = await request.json()
    
    if (!eventId) {
      return NextResponse.json({ error: "Event ID is required" }, { status: 400 })
    }
    
    // Verify user authentication
    const session = await getServerSession(authOptions)
    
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
      include: {
        ticketTypes: true,
        club: true
      }
    }) as unknown as EventWithClub | null

    if (!event || !event.club) {
      return NextResponse.json({ error: "Event or club not found" }, { status: 404 })
    }

    // Verify the club has payment enabled
    if (!event.club.is_payment_enabled) {
      return NextResponse.json({ error: "Payments are not enabled for this club" }, { status: 400 })
    }

    // Verify the club has Razorpay credentials
    if (!event.club.razorpay_key_id || !event.club.razorpay_key_secret) {
      return NextResponse.json({ error: "This club has not set up payment processing" }, { status: 400 })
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

    // Initialize Razorpay with club's credentials
    const razorpay = new Razorpay({
      key_id: event.club.razorpay_key_id,
      key_secret: event.club.razorpay_key_secret
    })

    // Validate ticket type if provided
    let ticketType = null
    if (ticketTypeId) {
      ticketType = (event as EventWithClub).ticketTypes.find(tt => tt.id === ticketTypeId)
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

    // Create or update payment record in the database
    let payment;
    
    if (isRetry && existingPaymentId) {
      // Update existing payment for retry
      const [updatedPayment] = await prisma.$queryRaw<Array<{id: string}>>`
        UPDATE payments 
        SET 
          payment_status = 'PENDING',
          razorpay_order_id = ${order.id},
          updated_at = NOW(),
          retry_attempts = COALESCE(retry_attempts, 0) + 1,
          last_retry_attempt = NOW(),
          error_code = NULL,
          error_description = NULL
        WHERE id = ${existingPaymentId}::uuid
        AND user_id = ${effectiveUserId}::uuid
        AND payment_status = 'FAILED'
        RETURNING id
      `;
      
      if (!updatedPayment) {
        return NextResponse.json({
          success: false,
          error: 'PAYMENT_UPDATE_FAILED',
          message: 'Failed to update payment for retry'
        }, { status: 400 });
      }
      
      payment = { id: updatedPayment.id };
    } else {
      // Create new payment record
      const [newPayment] = await prisma.$queryRaw<Array<{id: string}>>`
        INSERT INTO payments (
          user_id,
          event_id,
          ticket_type_id,
          amount,
          currency,
          payment_method,
          payment_status,
          razorpay_order_id,
          metadata,
          created_at,
          updated_at
        ) VALUES (
          ${effectiveUserId}::uuid,
          ${event.id}::uuid,
          ${ticketTypeId || null}::uuid,
          ${Number(amount)},
          'INR',
          'razorpay',
          'PENDING',
          ${order.id},
          ${JSON.stringify({
            event_title: event.title,
            ticket_type: ticketTypeId ? event.ticketTypes.find(t => t.id === ticketTypeId)?.name : null,
            quantity
          })}::jsonb,
          NOW(),
          NOW()
        )
        RETURNING id
      `;
      
      payment = { id: newPayment.id };
    }

    // Create ticket using raw query to handle custom fields
    await prisma.$executeRaw`
      INSERT INTO tickets (
        id,
        user_id,
        event_id,
        ticket_type_id,
        ticket_number,
        qr_code_data,
        amount_paid,
        payment_method,
        quantity,
        status,
        created_at,
        updated_at
      ) VALUES (
        gen_random_uuid(),
        ${effectiveUserId}::uuid,
        ${eventId}::uuid,
        ${ticketTypeId || null}::uuid,
        ${`TKT-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`},
        ${`EVENT-${eventId}-${Date.now()}`},
        ${amount},
        'razorpay',
        ${quantity || 1},
        'CONFIRMED',
        NOW(),
        NOW()
      )
    `

    return NextResponse.json({
      success: true,
      data: {
        orderId: order.id,
        paymentId: payment.id,
        amount: order.amount,
        currency: order.currency,
        key: event.club.razorpay_key_id,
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

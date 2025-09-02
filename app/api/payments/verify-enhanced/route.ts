import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import crypto from "crypto"

// Maximum number of retry attempts for failed payments
const MAX_RETRY_ATTEMPTS = 3

// Time to wait before allowing another retry (in milliseconds)
const RETRY_DELAY = 15 * 60 * 1000 // 15 minutes

export async function POST(request: NextRequest) {
  try {
    const { 
      razorpay_payment_id, 
      razorpay_order_id, 
      razorpay_signature, 
      orderId, 
      ticketTypeId, 
      quantity = 1,
      isRetry = false
    } = await request.json()

    // Verify required parameters
    if (!razorpay_payment_id || !razorpay_order_id || !razorpay_signature) {
      return NextResponse.json(
        { 
          success: false,
          error: "MISSING_PARAMETERS",
          message: "Missing required payment parameters" 
        },
        { status: 400 }
      )
    }

    // Verify user authentication
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { 
          success: false,
          error: "UNAUTHORIZED",
          message: "Please log in to complete payment" 
        },
        { status: 401 }
      )
    }

    // Get the payment record with related data using raw query to handle custom fields
    const [payment] = await prisma.$queryRaw<Array<{
      id: string
      user_id: string
      event_id: string | null
      ticket_type_id: string | null
      amount: number
      currency: string
      payment_method: string
      payment_status: string
      razorpay_payment_id: string | null
      razorpay_order_id: string | null
      razorpay_signature: string | null
      transaction_fee: number
      net_amount: number | null
      retry_attempts: number | null
      last_retry_attempt: Date | null
      failed_at: Date | null
      error_code: string | null
      error_description: string | null
      completed_at: Date | null
      refunded_at: Date | null
      created_at: Date
      updated_at: Date
      event: any
      user: any
    }>>`
      SELECT p.*,
             jsonb_build_object(
               'id', e.id,
               'name', e.name,
               'club', jsonb_build_object(
                 'id', c.id,
                 'name', c.name,
                 'razorpay_key_secret', c.razorpay_key_secret
               ),
               'ticketTypes', COALESCE((
                 SELECT jsonb_agg(jsonb_build_object('id', tt.id, 'price', tt.price))
                 FROM ticket_types tt
                 WHERE tt.event_id = e.id
               ), '[]'::jsonb)
             ) as event,
             jsonb_build_object(
               'id', u.id,
               'name', u.name,
               'email', u.email
             ) as "user"
      FROM payments p
      LEFT JOIN events e ON p.event_id = e.id
      LEFT JOIN clubs c ON e.club_id = c.id
      LEFT JOIN users u ON p.user_id = u.id
      WHERE p.razorpay_order_id = ${orderId}
        AND p.user_id = ${session.user.id}
      LIMIT 1
    `

    if (!payment) {
      return NextResponse.json(
        { 
          success: false,
          error: "PAYMENT_NOT_FOUND",
          message: "Payment record not found" 
        },
        { status: 404 }
      )
    }

    // Check if this is a retry attempt
    if (isRetry) {
      const lastAttempt = payment.last_retry_attempt
      const attempts = payment.retry_attempts || 0
      
      // Check if max retries reached
      if (attempts >= MAX_RETRY_ATTEMPTS) {
        return NextResponse.json(
          { 
            success: false,
            error: "MAX_RETRIES_EXCEEDED",
            message: "Maximum number of retry attempts reached" 
          },
          { status: 400 }
        )
      }

      // Check if enough time has passed since last attempt
      if (lastAttempt) {
        const timeSinceLastAttempt = Date.now() - new Date(lastAttempt).getTime()
        if (timeSinceLastAttempt < RETRY_DELAY) {
          return NextResponse.json(
            { 
              success: false,
              error: "RETRY_TOO_SOON",
              message: `Please wait ${Math.ceil((RETRY_DELAY - timeSinceLastAttempt) / (60 * 1000))} minutes before retrying` 
            },
            { status: 429 }
          )
        }
      }
    }

    // Verify the payment signature
    const hmac = crypto.createHmac('sha256', payment.event.club.razorpay_key_secret || '')
    hmac.update(`${payment.razorpay_order_id}|${razorpay_payment_id}`)
    const generatedSignature = hmac.digest('hex')

    if (generatedSignature !== razorpay_signature) {
      // Update payment status to failed using raw query to handle custom fields
      await prisma.$executeRaw`
        UPDATE payments 
        SET 
          payment_status = 'FAILED',
          error_code = 'INVALID_SIGNATURE',
          error_description = 'Payment signature verification failed',
          failed_at = NOW(),
          updated_at = NOW()
        WHERE id = ${payment.id}
      `
      return NextResponse.json(
        { 
          success: false,
          error: "INVALID_SIGNATURE",
          message: "Payment verification failed" 
        },
        { status: 400 }
      )
    }

    // Update payment status to completed using raw query to handle custom fields
    await prisma.$executeRaw`
      UPDATE payments 
      SET 
        razorpay_payment_id = ${razorpay_payment_id},
        razorpay_signature = ${razorpay_signature},
        payment_status = 'COMPLETED',
        completed_at = NOW(),
        updated_at = NOW(),
        retry_attempts = 0,
        last_retry_attempt = NULL,
        error_code = NULL,
        error_description = NULL
      WHERE id = ${payment.id}
    `

    // Create ticket if this is a ticket purchase
    if (ticketTypeId && payment.event) {
      const ticketType = payment.event.ticketTypes.find((tt: { id: string }) => tt.id === ticketTypeId)
      
      if (!ticketType) {
        return NextResponse.json(
          { 
            success: false,
            error: "INVALID_TICKET_TYPE",
            message: "Invalid ticket type specified" 
          },
          { status: 400 }
        )
      }

      // Create ticket using raw query to handle custom fields
      await prisma.$executeRaw`
        INSERT INTO tickets (
          event_id, 
          user_id, 
          ticket_type_id, 
          payment_id, 
          status, 
          price, 
          quantity, 
          metadata, 
          created_at, 
          updated_at
        ) VALUES (
          ${payment.event_id}::uuid, 
          ${payment.user_id}::uuid, 
          ${ticketTypeId}::uuid, 
          ${payment.id}::uuid, 
          'CONFIRMED', 
          ${ticketType.price * quantity}, 
          ${quantity}, 
          ${JSON.stringify({
            payment_method: payment.payment_method,
            transaction_id: razorpay_payment_id
          })}::jsonb, 
          NOW(), 
          NOW()
        )
      `

      // Update ticket type quantity using raw query
      await prisma.$executeRaw`
        UPDATE ticket_types 
        SET 
          quantity_sold = COALESCE(quantity_sold, 0) + ${quantity},
          updated_at = NOW()
        WHERE id = ${ticketTypeId}::uuid
      `
    }

    return NextResponse.json({
      success: true,
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
      status: 'COMPLETED',
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error("Payment verification error:", error)
    
    // Update payment status to failed
    try {
      const { orderId } = await request.json()
      if (orderId) {
        // Use raw SQL to update payment with new fields
        await prisma.$executeRaw`
          UPDATE payments 
          SET 
            payment_status = 'FAILED',
            error_code = 'INTERNAL_ERROR',
            error_description = ${error instanceof Error ? error.message : 'Unknown error'},
            failed_at = NOW(),
            retry_attempts = COALESCE(retry_attempts, 0) + 1,
            last_retry_attempt = NOW(),
            updated_at = NOW()
          WHERE razorpay_order_id = ${orderId}
        `
      }
    } catch (updateError) {
      console.error("Failed to update payment status:", updateError)
    }

    return NextResponse.json(
      { 
        success: false,
        error: "INTERNAL_SERVER_ERROR",
        message: "An error occurred while processing your payment" 
      },
      { status: 500 }
    )
  }
}

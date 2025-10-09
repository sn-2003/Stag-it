import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { retryPayment } from "@/lib/payment-utils"

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { 
          success: false,
          error: "UNAUTHORIZED",
          message: "Please log in to retry payment" 
        },
        { status: 401 }
      )
    }

    const { orderId, ticketTypeId, quantity = 1 } = await request.json()
    
    if (!orderId) {
      return NextResponse.json(
        { 
          success: false,
          error: "MISSING_ORDER_ID",
          message: "Order ID is required" 
        },
        { status: 400 }
      )
    }

    // First, verify the payment exists and belongs to the user
    const [payment] = await prisma.$queryRaw<Array<{
      id: string
      payment_status: string
      retry_attempts: number | null
      last_retry_attempt: Date | null
      failed_at: Date | null
    }>>`
      SELECT id, payment_status, retry_attempts, last_retry_attempt, failed_at
      FROM payments
      WHERE phonepe_merchant_order_id = ${orderId}
      AND user_id = ${session.user.id}::uuid
      LIMIT 1
    `

    if (!payment) {
      return NextResponse.json(
        { 
          success: false,
          error: "PAYMENT_NOT_FOUND",
          message: "Payment not found or you don't have permission to retry it" 
        },
        { status: 404 }
      )
    }

    // Check if payment is in a retryable state
    if (payment.payment_status !== 'FAILED') {
      return NextResponse.json(
        { 
          success: false,
          error: "PAYMENT_NOT_RETRYABLE",
          message: "This payment cannot be retried" 
        },
        { status: 400 }
      )
    }

    // Check max retry attempts (3)
    if ((payment.retry_attempts || 0) >= 3) {
      return NextResponse.json(
        { 
          success: false,
          error: "MAX_RETRIES_EXCEEDED",
          message: "Maximum number of retry attempts reached" 
        },
        { status: 400 }
      )
    }

    // Check retry cooldown (15 minutes)
    const now = new Date()
    const lastAttempt = payment.last_retry_attempt || payment.failed_at
    const minRetryTime = lastAttempt ? new Date(new Date(lastAttempt).getTime() + 15 * 60 * 1000) : now
    
    if (now < minRetryTime) {
      const minutesLeft = Math.ceil((minRetryTime.getTime() - now.getTime()) / (60 * 1000))
      return NextResponse.json(
        { 
          success: false,
          error: "RETRY_TOO_SOON",
          message: `Please wait ${minutesLeft} minutes before retrying`,
          retryAfter: minRetryTime.toISOString()
        },
        { status: 429 }
      )
    }

    // Call the retry payment utility
    const result = await retryPayment({
      orderId,
      userId: session.user.id,
      ticketTypeId,
      quantity
    })

    if (!result.success) {
      return NextResponse.json(
        { 
          success: false,
          error: result.error || "PAYMENT_RETRY_FAILED",
          message: result.message || "Failed to retry payment"
        },
        { status: 400 }
      )
    }

    if (!result.success) {
      return NextResponse.json(
        { 
          success: false,
          error: result.error || "PAYMENT_RETRY_FAILED",
          message: result.message || "Failed to retry payment"
        },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        paymentId: result.data?.paymentId,
        orderId: result.data?.orderId,
        amount: result.data?.amount,
        currency: result.data?.currency,
        retryAttempt: result.retryAttempt || 1
      }
    })

  } catch (error) {
    console.error("Payment retry error:", error)
    return NextResponse.json(
      { 
        success: false,
        error: "INTERNAL_SERVER_ERROR",
        message: "An error occurred while processing your request" 
      },
      { status: 500 }
    )
  }
}

import { NextResponse } from "next/server"
import { headers } from "next/headers"
import { prisma } from "@/lib/prisma"
import crypto from "crypto"

export async function POST(request: Request) {
  try {
    const WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET
    if (!WEBHOOK_SECRET) {
      console.error("RAZORPAY_WEBHOOK_SECRET is not set")
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      )
    }

    // Get the raw body and headers
    const payload = await request.text()
    const headersList = await headers()
    const signature = headersList.get("x-razorpay-signature")

    if (!signature) {
      return NextResponse.json(
        { error: "Missing signature" },
        { status: 400 }
      )
    }

    // Verify the webhook signature
    const expectedSignature = crypto
      .createHmac("sha256", WEBHOOK_SECRET)
      .update(payload)
      .digest("hex")

    const isSignatureValid = crypto.timingSafeEqual(
      Buffer.from(signature, 'utf8'),
      Buffer.from(expectedSignature, 'utf8')
    )

    if (!isSignatureValid) {
      return NextResponse.json(
        { error: "Invalid signature" },
        { status: 400 }
      )
    }

    const event = JSON.parse(payload)
    const { event: eventType, payload: eventPayload } = event

    // Handle different webhook events
    switch (eventType) {
      case "payment.failed":
        await handleFailedPayment(eventPayload.payment.entity)
        break
      
      case "refund.processed":
        await handleProcessedRefund(eventPayload.refund.entity)
        break
      
      // Add more event types as needed
      default:
        console.log(`Unhandled event type: ${eventType}`)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error("Webhook error:", error)
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 }
    )
  }
}

async function handleFailedPayment(payment: any) {
  try {
    const { id: razorpayPaymentId, order_id: razorpayOrderId, amount, currency, error } = payment
    
    // Update payment status in database using raw SQL
    await prisma.$executeRaw`
      UPDATE payments
      SET 
        payment_status = 'FAILED',
        error_code = ${error?.code || 'UNKNOWN_ERROR'},
        error_description = ${error?.description || 'Payment failed'},
        failed_at = NOW(),
        updated_at = NOW()
      WHERE 
        razorpay_payment_id = ${razorpayPaymentId}
        AND razorpay_order_id = ${razorpayOrderId}
        AND payment_status = 'PENDING'
    `

    // Get the payment with user and event details using raw SQL
    const paymentRecords = await prisma.$queryRaw<Array<{
      id: string;
      user_id: string;
      event_id: string;
      user_name: string | null;
      user_email: string | null;
      event_title: string;
      club_name: string;
    }>>`
      SELECT 
        p.id,
        p.user_id,
        p.event_id,
        u.name as user_name,
        u.email as user_email,
        e.title as event_title,
        c.name as club_name
      FROM payments p
      JOIN users u ON p.user_id = u.id
      JOIN events e ON p.event_id = e.id
      JOIN clubs c ON e.club_id = c.id
      WHERE p.razorpay_payment_id = ${razorpayPaymentId}
      LIMIT 1
    `

    const paymentRecord = paymentRecords[0]
    if (paymentRecord) {
      await sendPaymentFailedNotification(
        {
          id: paymentRecord.user_id,
          name: paymentRecord.user_name,
          email: paymentRecord.user_email
        },
        {
          id: paymentRecord.event_id,
          title: paymentRecord.event_title,
          club: {
            name: paymentRecord.club_name
          }
        },
        {
          amount: amount / 100, // Convert from paise to rupees
          currency,
          error: error?.description || 'Payment failed',
          orderId: razorpayOrderId
        }
      )

      console.warn(`Payment failed for order ${razorpayOrderId}:`, error)
    }
  } catch (error) {
    console.error("Error handling failed payment:", error)
    // Consider implementing retry logic or dead letter queue here
  }
}

async function handleProcessedRefund(refund: any) {
  try {
    const { id: razorpayRefundId, payment_id: razorpayPaymentId, amount, status } = refund
    
    // Update payment status in database using raw SQL
    await prisma.$executeRaw`
      UPDATE payments
      SET 
        refund_status = ${status.toUpperCase()},
        refund_id = ${razorpayRefundId},
        refunded_at = NOW(),
        updated_at = NOW()
      WHERE 
        razorpay_payment_id = ${razorpayPaymentId}
    `
    
    console.log(`Refund ${status} for payment ${razorpayPaymentId}`)
  } catch (error) {
    console.error("Error processing refund:", error)
    // Consider implementing retry logic or dead letter queue here
  }
}

async function sendPaymentFailedNotification(
  user: any,
  event: any,
  paymentDetails: {
    amount: number
    currency: string
    error: string
    orderId: string
  }
) {
  // Implement your notification logic here
  // This could be an email, push notification, or in-app notification
  console.log(`Payment failed notification sent to ${user.email} for order ${paymentDetails.orderId}`)
  
  // Example implementation with a notification service:
  /*
  await notificationService.send({
    to: user.email,
    template: 'payment-failed',
    data: {
      userName: user.name,
      eventName: event.title,
      amount: paymentDetails.amount,
      currency: paymentDetails.currency,
      error: paymentDetails.error,
      orderId: paymentDetails.orderId,
      retryUrl: `${process.env.NEXT_PUBLIC_APP_URL}/payment/retry/${paymentDetails.orderId}`
    }
  })
  */
}

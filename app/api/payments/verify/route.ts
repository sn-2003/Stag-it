import { type NextRequest, NextResponse } from "next/server"
import crypto from "crypto"
import { prisma } from "@/lib/prisma"
import type { Prisma } from "@prisma/client"

// IMPORTANT: Set this in your environment variables
const WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET!

export async function POST(request: NextRequest) {
  const secret = WEBHOOK_SECRET

  try {
    const text = await request.text()
    const signature = request.headers.get("x-razorpay-signature")

    if (!signature) {
      return NextResponse.json({ error: "No signature found" }, { status: 400 })
    }

    // 1. Verify the signature
    const generated_signature = crypto
      .createHmac("sha256", secret)
      .update(text)
      .digest("hex")

    if (generated_signature !== signature) {
      console.error("Webhook signature verification failed.")
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 })
    }

    const body = JSON.parse(text)

    // 2. Handle the event
    if (body.event === "payment.captured") {
      const paymentEntity = body.payload.payment.entity
      const orderId = paymentEntity.order_id

      // Find the corresponding payment record in our database
      const payment = await prisma.payment.findFirst({
        where: {
          razorpayOrderId: orderId,
          paymentStatus: "PENDING",
        },
        include: {
          event: true,
        },
      })

      if (!payment) {
        console.log(`Payment with Razorpay Order ID ${orderId} not found or already processed.`)
        // Return a 200 OK to acknowledge receipt, even if we don't process it
        return NextResponse.json({ success: true })
      }

      // 3. Create ticket and update payment status in a transaction
            await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
        // Update payment status
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            paymentStatus: "COMPLETED",
            razorpayPaymentId: paymentEntity.id,
            razorpaySignature: signature,
            completedAt: new Date(),
          },
        })

        // Create the ticket
        const ticket = await tx.ticket.create({
          data: {
            userId: payment.userId,
            eventId: payment.eventId!,
            ticketTypeId: payment.ticketTypeId!,
            ticketNumber: `TKT-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
            qrCodeData: `EVENT-${payment.eventId}-${payment.userId}-${Date.now()}`,
            amountPaid: payment.amount,
            paymentMethod: "razorpay",
            ticketStatus: "ACTIVE",
            quantity: 1, // Assuming 1 ticket per payment for now
          },
        })

        // Link ticket to payment
        await tx.payment.update({
          where: { id: payment.id },
          data: { ticketId: ticket.id },
        })

        // Update ticket type sold count
        if (payment.ticketTypeId) {
          await tx.ticketType.update({
            where: { id: payment.ticketTypeId },
            data: { soldCount: { increment: 1 } },
          })
        }
      })

      console.log(`Successfully processed payment and created ticket for Order ID: ${orderId}`)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error processing Razorpay webhook:", error)
    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    return NextResponse.json({ error: `Webhook Error: ${errorMessage}` }, { status: 400 })
  }
}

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
          paymentItems: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        },
      })

      if (!payment) {
        console.log(`Payment with Razorpay Order ID ${orderId} not found or already processed.`)
        // Return a 200 OK to acknowledge receipt, even if we don't process it
        return NextResponse.json({ success: true })
      }

      // 3. Create tickets and update payment status in a transaction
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

        // Calculate total amount paid (including platform fee)
        const totalAmountPaid = Number(payment.amount);
        const platformFee = Number(payment.transactionFee || 0);
        const subtotalAmount = Number(payment.netAmount || totalAmountPaid - platformFee);

        // Create tickets for each payment item
        for (const item of payment.paymentItems) {
          // Calculate the amount per ticket for this ticket type
          const itemSubtotal = Number(item.totalPrice);
          const itemPlatformFee = Math.round((itemSubtotal / subtotalAmount) * platformFee);
          const itemTotalAmount = itemSubtotal + itemPlatformFee;
          const amountPerTicket = itemTotalAmount / item.quantity;

          // Generate unique ticket data for each ticket in the quantity
          for (let i = 0; i < item.quantity; i++) {
            const ticketNumber = `TKT-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}-${i}`;
            const qrCodeData = `EVENT-${payment.eventId}-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

            const ticket = await tx.ticket.create({
              data: {
                userId: payment.userId,
                eventId: payment.eventId!,
                ticketTypeId: item.ticketTypeId,
                paymentId: payment.id,
                ticketNumber: ticketNumber,
                qrCodeData: qrCodeData,
                amountPaid: amountPerTicket, // Amount per ticket including platform fee
                paymentMethod: payment.paymentMethod,
                ticketStatus: "ACTIVE",
                quantity: 1,
                attendeeName: payment.user.name || null,
                attendeeEmail: payment.user.email || null
              },
            })
          }

          // Update ticket type sold count
          await tx.ticketType.update({
            where: { id: item.ticketTypeId },
            data: { soldCount: { increment: item.quantity } },
          })
        }
      })

      console.log(`Successfully processed payment and created tickets for Order ID: ${orderId}`)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error processing Razorpay webhook:", error)
    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    return NextResponse.json({ error: `Webhook Error: ${errorMessage}` }, { status: 400 })
  }
}
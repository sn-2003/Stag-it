import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"

export async function POST(request: NextRequest) {
  try {
    const { razorpay_payment_id, razorpay_order_id, razorpay_signature, orderId, ticketTypeId, quantity = 1 } = await request.json()

    // Verify user authentication
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // In a real implementation, you would verify the signature with Razorpay
    // For demo purposes, we'll simulate successful verification
    const isValidSignature = true // This would be actual signature verification

    if (!isValidSignature) {
      return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 })
    }

    // Get the payment record
    const payment = await prisma.payment.findFirst({
      where: {
        razorpayOrderId: orderId,
        userId: session.user.id
      },
      include: {
        event: {
          include: {
            ticketTypes: true
          }
        }
      }
    })

    if (!payment) {
      return NextResponse.json({ error: "Payment record not found" }, { status: 404 })
    }

    // Get ticket type if specified
    let ticketType = null
    if (ticketTypeId) {
      ticketType = payment.event?.ticketTypes.find(tt => tt.id === ticketTypeId)
      if (!ticketType) {
        return NextResponse.json({ error: "Invalid ticket type" }, { status: 400 })
      }
    }
    // Update payment and create ticket in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Update payment status
      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          paymentStatus: "COMPLETED",
          razorpayPaymentId: razorpay_payment_id,
          razorpayOrderId: razorpay_order_id,
          razorpaySignature: razorpay_signature,
        }
      })

      // Generate ticket number and QR code data
      const ticketNumber = `TKT-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`
      const qrCodeData = `${payment.id}-${payment.eventId}-${payment.userId}-${Date.now()}`

      // Create ticket record
      const ticket = await tx.ticket.create({
        data: {
          userId: session.user.id,
          eventId: payment.eventId!,
          ticketTypeId: ticketTypeId || (ticketType?.id || payment.event?.ticketTypes[0]?.id),
          ticketNumber,
          qrCodeData,
          amountPaid: payment.amount,
          paymentMethod: "razorpay",
          ticketStatus: "ACTIVE",
          quantity,
        }
      })

      // Update ticket type sold count if applicable
      if (ticketType) {
        await tx.ticketType.update({
          where: { id: ticketType.id },
          data: {
            soldCount: {
              increment: quantity
            }
          }
        })
      }
      // Update payment with ticket ID
      await tx.payment.update({
        where: { id: payment.id },
        data: { ticketId: ticket.id }
      })

      return { ticket, payment: updatedPayment }
    })

    return NextResponse.json({
      success: true,
      ticket: result.ticket,
      payment: result.payment,
    })
  } catch (error) {
    console.error("Error verifying payment:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import crypto from "crypto"

export async function POST(request: NextRequest) {
  try {
    const { amount, currency, eventId, userId } = await request.json()

    // Verify user authentication
    const session = await getServerSession(authOptions)

    if (!session?.user || session.user.id !== userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get event details
    const event = await prisma.event.findUnique({
      where: { id: eventId }
    })

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    // Check if user already has a ticket
    const existingTicket = await prisma.ticket.findFirst({
      where: {
        userId,
        eventId
      }
    })

    if (existingTicket) {
      return NextResponse.json({ error: "You already have a ticket for this event" }, { status: 400 })
    }

    // Create order ID
    const orderId = `order_${Date.now()}_${crypto.randomBytes(8).toString("hex")}`

    // In a real implementation, you would create a Razorpay order here
    // For demo purposes, we'll simulate the order creation
    const orderData = {
      id: orderId,
      amount,
      currency,
      status: "created",
      eventId,
      userId,
    }

    // Store order in database
    await prisma.payment.create({
      data: {
        userId,
        eventId,
        amount: amount / 100, // Convert back to rupees
        currency,
        paymentStatus: "PENDING",
        stripePaymentIntentId: orderId, // Using this field for order ID
        paymentMethod: "razorpay",
      }
    })


    return NextResponse.json(orderData)
  } catch (error) {
    console.error("Error creating order:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

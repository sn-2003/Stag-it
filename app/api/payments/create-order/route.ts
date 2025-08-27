import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import crypto from "crypto"

export async function POST(request: NextRequest) {
  try {
    const { amount, currency, eventId, userId, ticketTypeId, quantity = 1 } = await request.json()

    console.log('Request body:', { amount, currency, eventId, userId, ticketTypeId, quantity })
    
    // Verify user authentication
    const session = await getServerSession(authOptions)
    console.log('Session data:', session)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized - No session" }, { status: 401 })
    }

    // Use the session user ID if userId is not provided
    const effectiveUserId = userId || session.user.id
    const userEmail = session.user.email
    
    console.log('Effective user ID:', effectiveUserId, 'User email:', userEmail)
    
    if (!effectiveUserId && !userEmail) {
      return NextResponse.json({ 
        error: "No user identification available", 
        details: { 
          hasUserId: !!effectiveUserId,
          hasEmail: !!userEmail,
          sessionUser: session.user 
        } 
      }, { status: 400 })
    }
    
    if (userId && session.user.id !== userId) {
      return NextResponse.json({ error: "Unauthorized - User ID mismatch" }, { status: 403 })
    }

    // Get event details
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        ticketTypes: true
      }
    })

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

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

    // In a real implementation, you would create a Razorpay order here
    // For demo purposes, we'll simulate the order creation
    const orderData = {
      id: orderId,
      amount,
      currency,
      status: "created",
      eventId,
      userId,
      ticketTypeId,
      quantity,
    }

    // Store order in database
    await prisma.payment.create({
      data: {
        amount: amount / 100, // Convert back to rupees
        currency,
        paymentStatus: "PENDING",
        razorpayOrderId: orderId,
        paymentMethod: "razorpay",
        user: {
          connect: effectiveUserId ? { id: effectiveUserId } : { email: userEmail! }
        },
        event: eventId ? {
          connect: { id: eventId }
        } : undefined,
        ticket: ticketTypeId ? {
          create: {
            userId: effectiveUserId,
            eventId: eventId!,
            ticketTypeId: ticketTypeId,
            ticketNumber: `TKT-${Date.now()}-${Math.random().toString(36).substr(2, 8).toUpperCase()}`,
            qrCodeData: `EVENT-${eventId}-${Date.now()}`,
            amountPaid: amount / 100,
            paymentMethod: "razorpay",
            quantity: quantity || 1
          }
        } : undefined
      }
    })


    return NextResponse.json(orderData)
  } catch (error) {
    console.error("Error creating order:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

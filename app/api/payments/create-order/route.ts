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

    // Store order in database
    await prisma.payment.create({
      data: {
        amount: amount,
        currency: 'INR',
        paymentStatus: 'PENDING',
        razorpayOrderId: order.id,
        paymentMethod: 'razorpay',
        user: {
          connect: effectiveUserId ? { id: effectiveUserId } : { email: userEmail! }
        },
        event: {
          connect: { id: eventId }
        },
        ...(ticketTypeId && {
          ticket: {
            create: {
              userId: effectiveUserId || undefined,
              eventId: eventId,
              ticketTypeId: ticketTypeId,
              ticketNumber: `TKT-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
              qrCodeData: `EVENT-${eventId}-${Date.now()}`,
              amountPaid: amount,
              paymentMethod: 'razorpay',
              quantity: quantity || 1
            }
          }
        })
      }
    })

    const orderData: OrderData = {
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      status: order.status
    }


    return NextResponse.json(orderData)
  } catch (error) {
    console.error("Error creating order:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import crypto from "crypto"

export async function POST(request: NextRequest) {
  try {
    const { amount, currency, eventId, userId } = await request.json()

    const supabase = createClient()

    // Verify user authentication
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user || user.id !== userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get event details
    const { data: event } = await supabase.from("events").select("*").eq("id", eventId).single()

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    // Check if user already has a ticket
    const { data: existingTicket } = await supabase
      .from("tickets")
      .select("*")
      .eq("user_id", userId)
      .eq("event_id", eventId)
      .single()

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
    const { error: orderError } = await supabase.from("payments").insert([
      {
        user_id: userId,
        amount: amount / 100, // Convert back to rupees
        currency,
        payment_status: "pending",
        stripe_payment_intent_id: orderId, // Using this field for order ID
      },
    ])

    if (orderError) {
      console.error("Error creating payment record:", orderError)
      return NextResponse.json({ error: "Failed to create payment record" }, { status: 500 })
    }

    return NextResponse.json(orderData)
  } catch (error) {
    console.error("Error creating order:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

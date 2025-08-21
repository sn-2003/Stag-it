import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const { razorpay_payment_id, razorpay_order_id, razorpay_signature, orderId } = await request.json()

    const supabase = createClient()

    // Verify user authentication
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // In a real implementation, you would verify the signature with Razorpay
    // For demo purposes, we'll simulate successful verification
    const isValidSignature = true // This would be actual signature verification

    if (!isValidSignature) {
      return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 })
    }

    // Get the payment record
    const { data: payment } = await supabase
      .from("payments")
      .select("*")
      .eq("stripe_payment_intent_id", orderId)
      .eq("user_id", user.id)
      .single()

    if (!payment) {
      return NextResponse.json({ error: "Payment record not found" }, { status: 404 })
    }

    // Update payment status
    const { error: paymentError } = await supabase
      .from("payments")
      .update({
        payment_status: "completed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", payment.id)

    if (paymentError) {
      console.error("Error updating payment:", paymentError)
      return NextResponse.json({ error: "Failed to update payment" }, { status: 500 })
    }

    // Create ticket record
    const { data: ticket, error: ticketError } = await supabase
      .from("tickets")
      .insert([
        {
          user_id: user.id,
          event_id: payment.event_id || null, // This should be properly linked
          amount_paid: payment.amount,
          payment_method: "razorpay",
          ticket_status: "active",
        },
      ])
      .select()
      .single()

    if (ticketError) {
      console.error("Error creating ticket:", ticketError)
      return NextResponse.json({ error: "Failed to create ticket" }, { status: 500 })
    }

    // Update payment with ticket ID
    await supabase.from("payments").update({ ticket_id: ticket.id }).eq("id", payment.id)

    return NextResponse.json({
      success: true,
      ticket,
      payment: {
        ...payment,
        payment_status: "completed",
      },
    })
  } catch (error) {
    console.error("Error verifying payment:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

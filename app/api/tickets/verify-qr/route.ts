import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@/lib/supabase/server"
import { parseQRData, verifyQRSignature } from "@/lib/qr-code"

export async function POST(request: NextRequest) {
  try {
    const { qrData, clubId } = await request.json()

    if (!qrData || !clubId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Parse QR code data
    const parsedData = parseQRData(qrData)
    if (!parsedData) {
      return NextResponse.json({ error: "Invalid QR code format" }, { status: 400 })
    }

    // Verify QR signature
    if (!verifyQRSignature(parsedData)) {
      return NextResponse.json({ error: "Invalid QR code signature" }, { status: 400 })
    }

    const supabase = createServerClient()

    // Verify the ticket exists and belongs to the event
    const { data: ticket, error: ticketError } = await supabase
      .from("tickets")
      .select(`
        *,
        event:events(
          id,
          title,
          club_id,
          date,
          time
        ),
        user:user_profiles(
          full_name,
          phone
        )
      `)
      .eq("id", parsedData.ticketId)
      .eq("user_id", parsedData.userId)
      .single()

    if (ticketError || !ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 })
    }

    // Verify the club owns this event
    if (ticket.event.club_id !== clubId) {
      return NextResponse.json({ error: "Unauthorized: Ticket not for this club" }, { status: 403 })
    }

    // Check if ticket is valid
    if (ticket.status !== "confirmed") {
      return NextResponse.json(
        {
          error: "Invalid ticket status",
          status: ticket.status,
        },
        { status: 400 },
      )
    }

    // Check if already used
    if (ticket.used_at) {
      return NextResponse.json(
        {
          error: "Ticket already used",
          usedAt: ticket.used_at,
          ticket: {
            id: ticket.id,
            eventTitle: ticket.event.title,
            userName: ticket.user.full_name,
            usedAt: ticket.used_at,
          },
        },
        { status: 409 },
      )
    }

    // Check if event date is today (optional validation)
    const eventDate = new Date(ticket.event.date)
    const today = new Date()
    const isToday = eventDate.toDateString() === today.toDateString()

    if (!isToday) {
      return NextResponse.json(
        {
          error: "Event is not today",
          eventDate: ticket.event.date,
        },
        { status: 400 },
      )
    }

    // Mark ticket as used
    const { error: updateError } = await supabase
      .from("tickets")
      .update({
        used_at: new Date().toISOString(),
        status: "used",
      })
      .eq("id", ticket.id)

    if (updateError) {
      return NextResponse.json({ error: "Failed to update ticket" }, { status: 500 })
    }

    // Return success with ticket details
    return NextResponse.json({
      success: true,
      ticket: {
        id: ticket.id,
        eventTitle: ticket.event.title,
        eventDate: ticket.event.date,
        eventTime: ticket.event.time,
        userName: ticket.user.full_name,
        userPhone: ticket.user.phone,
        verifiedAt: new Date().toISOString(),
      },
    })
  } catch (error) {
    console.error("QR verification error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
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

    // Verify the ticket exists and belongs to the event
    const ticket = await prisma.ticket.findFirst({
      where: {
        id: parsedData.ticketId,
        userId: parsedData.userId
      },
      include: {
        event: {
          include: {
            club: true
          }
        },
        user: true
      }
    })

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 })
    }

    // Verify the club owns this event
    if (ticket.event.club.id !== clubId) {
      return NextResponse.json({ error: "Unauthorized: Ticket not for this club" }, { status: 403 })
    }

    // Check if ticket is valid
    if (ticket.ticketStatus !== "ACTIVE") {
      return NextResponse.json(
        {
          error: "Invalid ticket status",
          status: ticket.ticketStatus,
        },
        { status: 400 },
      )
    }

    // Check if already used
    if (ticket.usedAt) {
      return NextResponse.json(
        {
          error: "Ticket already used",
          usedAt: ticket.usedAt,
          ticket: {
            id: ticket.id,
            eventTitle: ticket.event.title,
            userName: ticket.user.fullName,
            usedAt: ticket.usedAt,
          },
        },
        { status: 409 },
      )
    }

    // Check if event date is today (optional validation)
    const eventDate = new Date(ticket.event.eventDate)
    const today = new Date()
    const isToday = eventDate.toDateString() === today.toDateString()

    if (!isToday) {
      return NextResponse.json(
        {
          error: "Event is not today",
          eventDate: ticket.event.eventDate,
        },
        { status: 400 },
      )
    }

    // Mark ticket as used
    await prisma.ticket.update({
      where: { id: ticket.id },
      data: {
        usedAt: new Date(),
        ticketStatus: "USED",
        entryTime: new Date(),
      }
    })


    // Return success with ticket details
    return NextResponse.json({
      success: true,
      ticket: {
        id: ticket.id,
        eventTitle: ticket.event.title,
        eventDate: ticket.event.eventDate,
        eventTime: ticket.event.startTime,
        userName: ticket.user.fullName,
        userPhone: ticket.user.phone,
        verifiedAt: new Date().toISOString(),
      },
    })
  } catch (error) {
    console.error("QR verification error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

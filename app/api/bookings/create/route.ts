import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { getCurrentUser } from "@/lib/auth-helper"

// Validation schema for booking creation
const bookingSchema = z.object({
  eventId: z.string().min(1, "Event ID is required"),
  tickets: z
    .array(
      z.object({
        ticketTypeId: z.string(),
        quantity: z.number().min(1),
      }),
    )
    .min(1, "At least one ticket must be selected"),
  attendeeInfo: z.object({
    fullName: z.string().min(2, "Full name is required"),
    email: z.string().email("Valid email is required"),
    phone: z.string().min(10, "Valid phone number is required"),
  }),
  guests: z
    .array(
      z.object({
        fullName: z.string().min(2),
        email: z.string().email(),
        phone: z.string().min(10),
      }),
    )
    .optional(),
})

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)

    if (!user) {
      return NextResponse.json({ error: "You must be logged in to book tickets" }, { status: 401 })
    }

    const body = await request.json()
    const validationResult = bookingSchema.safeParse(body)

    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Invalid booking data", details: validationResult.error.format() },
        { status: 400 },
      )
    }

    const { eventId, tickets, attendeeInfo, guests = [] } = validationResult.data

    // Verify event exists and get ticket types
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        ticketTypes: {
          where: {
            id: { in: tickets.map((t) => t.ticketTypeId) },
          },
        },
      },
    })

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    // Check if user already has a ticket for this event
    const existingTicket = await prisma.ticket.findFirst({
      where: {
        userId: user.id,
        eventId,
      },
    })

    if (existingTicket) {
      return NextResponse.json({ error: "You already have a ticket for this event" }, { status: 400 })
    }

    // Validate ticket availability
    for (const ticket of tickets) {
      const ticketType = event.ticketTypes.find((t) => t.id === ticket.ticketTypeId)
      if (!ticketType) {
        return NextResponse.json({ error: `Ticket type ${ticket.ticketTypeId} not found` }, { status: 400 })
      }

      if (ticketType.maxQuantity && ticketType.soldCount + ticket.quantity > ticketType.maxQuantity) {
        return NextResponse.json({ error: `Not enough ${ticketType.name} tickets available` }, { status: 400 })
      }
    }

    // Calculate total amount
    let totalAmount = 0
    for (const ticket of tickets) {
      const ticketType = event.ticketTypes.find((t) => t.id === ticket.ticketTypeId)
      if (ticketType) {
        const price = typeof ticketType.price === "number" ? ticketType.price : Number(ticketType.price)
        totalAmount += price * ticket.quantity
      }
    }

    // Calculate platform fee (3%)
    const platformFee = Math.round(totalAmount * 0.03)
    const finalAmount = totalAmount + platformFee

    // Create booking record
    const booking = await prisma.booking.create({
      data: {
        userId: user.id,
        eventId,
        attendeeFullName: attendeeInfo.fullName,
        attendeeEmail: attendeeInfo.email,
        attendeePhone: attendeeInfo.phone,
        guestCount: guests.length,
        totalAmount: finalAmount,
        subtotalAmount: totalAmount,
        platformFee,
        bookingStatus: "PENDING",
        bookingItems: {
          createMany: {
            data: tickets.map((ticket) => ({
              ticketTypeId: ticket.ticketTypeId,
              quantity: ticket.quantity,
            })),
          },
        },
      },
      include: {
        bookingItems: true,
      },
    })

    return NextResponse.json({
      success: true,
      booking: {
        id: booking.id,
        totalAmount: booking.totalAmount,
        subtotalAmount: booking.subtotalAmount,
        platformFee: booking.platformFee,
        bookingStatus: booking.bookingStatus,
      },
      message: "Booking created successfully. Proceed to payment.",
    })
  } catch (error) {
    console.error("Error creating booking:", error)
    return NextResponse.json({ error: "Failed to create booking. Please try again." }, { status: 500 })
  }
}

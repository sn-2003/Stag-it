import { type NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)

    if (!user) {
      return NextResponse.json({ error: "You must be logged in to view your tickets" }, { status: 401 })
    }

    // Fetch all tickets for the user with related event and club information
    const tickets = await prisma.ticket.findMany({
      where: {
        userId: user.id,
      },
      include: {
        event: {
          select: {
            id: true,
            title: true,
            eventDate: true,
            startTime: true,
            endTime: true,
            imageUrl: true,
            location: true,
            club: {
              select: {
                id: true,
                name: true,
                location: true,
                logoUrl: true,
              },
            },
          },
        },
        ticketType: {
          select: {
            id: true,
            name: true,
            price: true,
            description: true,
          },
        },
        payment: {
          select: {
            id: true,
            paymentStatus: true,
            createdAt: true,
          },
        },
      },
      orderBy: {
        purchaseDate: "desc",
      },
    })

    // Format tickets for frontend consumption
    const formattedTickets = tickets.map((ticket) => ({
      id: ticket.id,
      eventId: ticket.eventId,
      ticketNumber: ticket.ticketNumber,
      qrCodeData: ticket.qrCodeData,
      ticketStatus: ticket.ticketStatus,
      purchaseDate: ticket.purchaseDate,
      amountPaid: ticket.amountPaid,
      paymentMethod: ticket.paymentMethod,
      quantity: ticket.quantity,
      event: {
        id: ticket.event.id,
        title: ticket.event.title,
        eventDate: ticket.event.eventDate,
        startTime: ticket.event.startTime,
        endTime: ticket.event.endTime,
        imageUrl: ticket.event.imageUrl,
        location: ticket.event.location,
        club: {
          id: ticket.event.club.id,
          name: ticket.event.club.name,
          location: ticket.event.club.location,
          logoUrl: ticket.event.club.logoUrl,
        },
      },
      ticketType: {
        id: ticket.ticketType.id,
        name: ticket.ticketType.name,
        price: ticket.ticketType.price,
        description: ticket.ticketType.description,
      },
      payment: ticket.payment
        ? {
            id: ticket.payment.id,
            paymentStatus: ticket.payment.paymentStatus,
            createdAt: ticket.payment.createdAt,
          }
        : null,
    }))

    return NextResponse.json({
      success: true,
      tickets: formattedTickets,
      count: formattedTickets.length,
    })
  } catch (error) {
    console.error("Error fetching user tickets:", error)
    return NextResponse.json({ error: "Failed to fetch your tickets. Please try again." }, { status: 500 })
  }
}

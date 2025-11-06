import { type NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { prisma } from "@/lib/prisma"
import type { Prisma, Ticket, Event, Club, TicketType, Payment } from "@prisma/client"

// Define the type for the ticket with relations
type TicketWithRelations = Ticket & {
  event: (Event & {
    club: Club | null;
    location?: string | null; // Assuming location is a string field on Event
  }) | null;
  ticketType: TicketType | null;
  payment: Payment | null;
};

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
          include: {
            club: true,
            // Removed venue as it's not in the schema
          },
        },
        ticketType: true,
        payment: true,
      },
      orderBy: {
        purchaseDate: 'desc',
      },
    }) as unknown as TicketWithRelations[];

    // Format tickets for frontend consumption
    const formattedTickets = tickets.map((ticket) => {
      const event = ticket.event;
      const ticketType = ticket.ticketType;
      const payment = ticket.payment;
      
      return {
        id: ticket.id,
        eventId: ticket.eventId,
        ticketNumber: ticket.ticketNumber,
        qrCodeData: ticket.qrCodeData,
        ticketStatus: ticket.ticketStatus,
        purchaseDate: ticket.purchaseDate,
        amountPaid: ticket.amountPaid,
        paymentMethod: ticket.paymentMethod,
        quantity: ticket.quantity,
        event: event ? {
          id: event.id,
          title: event.title ?? '',
          eventDate: event.eventDate,
          startTime: event.startTime ?? null,
          endTime: event.endTime ?? null,
          imageUrl: event.imageUrl ?? null,
          location: event.location ?? event.club?.location ?? null,
          club: event.club ? {
            id: event.club.id,
            name: event.club.name,
            location: event.club.location ?? null,
            logoUrl: event.club.logoUrl ?? null,
          } : null,
        } : null,
        ticketType: ticketType ? {
          id: ticketType.id,
          name: ticketType.name,
          price: ticketType.price,
          description: ticketType.description ?? '',
        } : null,
        payment: payment ? {
          id: payment.id,
          paymentStatus: payment.paymentStatus,
          createdAt: payment.createdAt,
        } : null,
      };
    });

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

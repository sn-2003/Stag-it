import { type NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest, { params }: { params: { ticketId: string } }) {
  try {
    const user = await getCurrentUser(request)

    if (!user) {
      return NextResponse.json({ error: "You must be logged in to view this ticket" }, { status: 401 })
    }

    const { ticketId } = params

    const ticket = await prisma.ticket.findFirst({
      where: {
        id: ticketId,
        userId: user.id,
      },
      include: {
        event: {
          include: {
            club: true,
          },
        },
        ticketType: true,
        payment: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        }
      },
    })

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 })
    }

    const serialized = {
      id: ticket.id,
      eventId: ticket.eventId,
      ticketNumber: ticket.ticketNumber,
      qrCodeData: ticket.qrCodeData,
      ticketStatus: ticket.ticketStatus,
      purchaseDate: ticket.purchaseDate,
      amountPaid: ticket.amountPaid,
      paymentMethod: ticket.paymentMethod,
      quantity: ticket.quantity,
      event: ticket.event
        ? {
            id: ticket.event.id,
            title: ticket.event.title ?? '',
            eventDate: ticket.event.eventDate,
            startTime: ticket.event.startTime ?? null,
            endTime: ticket.event.endTime ?? null,
            imageUrl: ticket.event.imageUrl ?? null,
            // use safe casts to avoid mismatched generated types in some TS setups
            location: (ticket.event as any)?.location ?? (ticket.event?.club as any)?.location ?? null,
            club: ticket.event.club
              ? {
                  id: ticket.event.club.id,
                  name: ticket.event.club.name,
                  location: ticket.event.club.location ?? null,
                  logoUrl: ticket.event.club.logoUrl ?? null,
                }
              : null,
          }
        : null,
      ticketType: ticket.ticketType
        ? {
            id: ticket.ticketType.id,
            name: ticket.ticketType.name,
            price: ticket.ticketType.price,
            description: ticket.ticketType.description ?? '',
          }
        : null,
      payment: ticket.payment
        ? {
            id: ticket.payment.id,
            paymentStatus: ticket.payment.paymentStatus,
            createdAt: ticket.payment.createdAt,
          }
        : null,
      // Provide sensible defaults: if explicit attendee fields are not set on the
      // ticket, fall back to the purchasing user's name/email so clients (mobile)
      // always receive attendee info consistent with the website UI.
      attendeeName: ticket.attendeeName || ticket.user?.name || null,
      attendeeEmail: ticket.attendeeEmail || ticket.user?.email || null,
      user: ticket.user
        ? {
            id: ticket.user.id,
            name: ticket.user.name || null,
            email: ticket.user.email || null,
          }
        : null,
      // Guests: other tickets created under the same payment (if any)
      guests: [] as Array<{ id: string; fullName?: string | null; email?: string | null; phone?: string | null }>,
    }

    // If this ticket is linked to a payment, try to fetch other tickets from the same payment
    if (ticket.paymentId) {
      try {
        const siblingTickets = await prisma.ticket.findMany({
          where: {
            paymentId: ticket.paymentId,
            // include tickets for the same payment (could be the purchaser's own or guests)
          },
          select: {
            id: true,
            attendeeName: true,
            attendeeEmail: true,
            // Note: schema doesn't include attendeePhone field; use user.phone when available
            userId: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                phone: true,
              }
            }
          },
        })

        // Map sibling tickets to guest objects, excluding the current ticket if present
        const mapped = (siblingTickets as any[])
          .filter((t: any) => t.id !== ticket.id)
          .map((t: any) => ({
            id: t.id,
            fullName: t.attendeeName || t.user?.name || null,
            email: t.attendeeEmail || t.user?.email || null,
            phone: t.user?.phone || null,
          }))

        serialized.guests = mapped
      } catch (err) {
        console.error('Failed to load sibling tickets for guests:', err)
      }
    }

    return NextResponse.json({ success: true, ticket: serialized })
  } catch (error) {
    console.error('Error fetching ticket detail:', error)
    return NextResponse.json({ error: 'Failed to fetch ticket. Please try again.' }, { status: 500 })
  }
}

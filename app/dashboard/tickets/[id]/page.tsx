import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { notFound } from "next/navigation"
import TicketDetailClient from "./client-page"

export default async function TicketDetailPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect("/auth/login")
  }

  // Get the specific ticket with all related details
  const ticket = await prisma.ticket.findFirst({
    where: {
      id: params.id,
      userId: session.user.id // Ensure user can only view their own tickets
    },
    include: {
      event: {
        include: {
          club: true
        }
      },
      ticketType: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true
        }
      }
    }
  })

  if (!ticket) {
    notFound()
  }

  // Convert Decimal to number for client-side compatibility
  const serializedTicket = {
    id: ticket.id,
    eventId: ticket.eventId,
    userId: ticket.userId,
    ticketStatus: ticket.ticketStatus,
    ticketNumber: ticket.ticketNumber,
    qrCodeData: ticket.qrCodeData,
    purchaseDate: ticket.purchaseDate.toISOString(),
    amountPaid: ticket.amountPaid.toNumber(),
    paymentMethod: ticket.paymentMethod || '',
    quantity: ticket.quantity,
    usedAt: ticket.usedAt?.toISOString(),
    attendeeName: ticket.attendeeName || null,
    attendeeEmail: ticket.attendeeEmail || null,
    createdAt: ticket.createdAt.toISOString(),
    updatedAt: ticket.updatedAt.toISOString(),
    event: {
      id: ticket.event.id,
      title: ticket.event.title,
      eventDate: ticket.event.eventDate.toISOString(),
      startTime: ticket.event.startTime,
      imageUrl: ticket.event.imageUrl || undefined,
      club: {
        id: ticket.event.club.id,
        name: ticket.event.club.name,
        address: ticket.event.club.address,
        location: ticket.event.club.location,
        logoUrl: ticket.event.club.logoUrl || undefined
      }
    },
    ticketType: ticket.ticketType ? {
      id: ticket.ticketType.id,
      name: ticket.ticketType.name,
      description: ticket.ticketType.description || undefined,
      price: ticket.ticketType.price.toNumber()
    } : null,
    user: {
      id: ticket.user.id,
      name: ticket.user.name || '',
      email: ticket.user.email
    }
  }

  return <TicketDetailClient ticket={serializedTicket} />
}

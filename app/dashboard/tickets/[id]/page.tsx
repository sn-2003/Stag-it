import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { notFound } from "next/navigation"
import { unstable_cache } from 'next/cache'
import TicketDetailClient from "./client-page"

// Cached ticket query function with 5-minute revalidation
const getCachedTicket = unstable_cache(
  async (ticketId: string, userId: string) => {
    return await prisma.ticket.findFirst({
      where: {
        id: ticketId,
        userId: userId // Ensure user can only view their own tickets
      },
      select: {
        id: true,
        eventId: true,
        userId: true,
        ticketStatus: true,
        ticketNumber: true,
        qrCodeData: true,
        purchaseDate: true,
        amountPaid: true,
        paymentMethod: true,
        quantity: true,
        usedAt: true,
        attendeeName: true,
        attendeeEmail: true,
        createdAt: true,
        updatedAt: true,
        event: {
          select: {
            id: true,
            title: true,
            eventDate: true,
            startTime: true,
            imageUrl: true,
            club: {
              select: {
                id: true,
                name: true,
                address: true,
                location: true,
                logoUrl: true
              }
            }
          }
        },
        ticketType: {
          select: {
            id: true,
            name: true,
            description: true,
            price: true
          }
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    })
  },
  ['ticket-detail'], // Cache key prefix
  {
    revalidate: 300, // 5 minutes
    tags: ['ticket-detail'] // Cache tags for invalidation
  }
)

export default async function TicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect("/auth/login")
  }

  // Get the specific ticket using cached query for better performance
  const ticket = await getCachedTicket(id, session.user.id)

  if (!ticket) {
    notFound()
  }

  // Convert Decimal to number and dates to ISO strings for client-side compatibility
  const serializedTicket = {
    id: ticket.id,
    eventId: ticket.eventId,
    userId: ticket.userId,
    ticketStatus: ticket.ticketStatus,
    ticketNumber: ticket.ticketNumber,
    qrCodeData: ticket.qrCodeData,
    purchaseDate: new Date(ticket.purchaseDate).toISOString(),
    amountPaid: typeof ticket.amountPaid === 'object' && ticket.amountPaid !== null ? ticket.amountPaid.toNumber() : Number(ticket.amountPaid),
    paymentMethod: ticket.paymentMethod || '',
    quantity: ticket.quantity,
    usedAt: ticket.usedAt ? new Date(ticket.usedAt).toISOString() : undefined,
    attendeeName: ticket.attendeeName || null,
    attendeeEmail: ticket.attendeeEmail || null,
    createdAt: new Date(ticket.createdAt).toISOString(),
    updatedAt: new Date(ticket.updatedAt).toISOString(),
    event: {
      id: ticket.event.id,
      title: ticket.event.title,
      eventDate: new Date(ticket.event.eventDate).toISOString(),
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
      price: typeof ticket.ticketType.price === 'object' && ticket.ticketType.price !== null ? ticket.ticketType.price.toNumber() : Number(ticket.ticketType.price)
    } : null,
    user: {
      id: ticket.user.id,
      name: ticket.user.name || '',
      email: ticket.user.email
    }
  }

  return <TicketDetailClient ticket={serializedTicket} />
}

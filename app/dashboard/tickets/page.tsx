import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import TicketsView from "@/components/dashboard/tickets-view"

export default async function TicketsPage() {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect("/auth/login")
  }

  // Get user tickets with event, club, and ticket type details
  const tickets = await prisma.ticket.findMany({
    where: {
      userId: session.user.id
    },
    include: {
      event: {
        include: {
          club: true
        }
      },
      ticketType: true
    },
    orderBy: {
      createdAt: 'desc'
    }
  })

  // Convert Decimal to number for client-side compatibility and ensure all required fields are present
  const serializedTickets = tickets.map(ticket => ({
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
    createdAt: new Date(ticket.createdAt).toISOString(),
    updatedAt: new Date(ticket.updatedAt).toISOString(),
    event: {
      id: ticket.event.id,
      title: ticket.event.title,
      eventDate: new Date(ticket.event.eventDate).toISOString(),
      startTime: ticket.event.startTime,
      imageUrl: ticket.event.imageUrl || undefined,
      ticketPrice: typeof ticket.ticketType.price === 'object' && ticket.ticketType.price !== null ? ticket.ticketType.price.toNumber() : Number(ticket.ticketType.price),
      club: {
        id: ticket.event.club.id,
        name: ticket.event.club.name,
        address: ticket.event.club.address,
        location: ticket.event.club.location
      }
    },
    ticketType: {
      id: ticket.ticketType.id,
      name: ticket.ticketType.name,
      description: ticket.ticketType.description || '',
      price: typeof ticket.ticketType.price === 'object' && ticket.ticketType.price !== null ? ticket.ticketType.price.toNumber() : Number(ticket.ticketType.price)
    }
  }))

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Background effects */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-black to-pink-900/20" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl animate-pulse" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <TicketsView tickets={serializedTickets} />
      </div>
    </div>
  )
}

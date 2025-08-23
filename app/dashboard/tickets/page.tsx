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

  // Get user tickets with event and club details
  const tickets = await prisma.ticket.findMany({
    where: {
      userId: session.user.id
    },
    include: {
      event: {
        include: {
          club: true
        }
      }
    },
    orderBy: {
      createdAt: 'desc'
    }
  })

  // Convert Decimal to number for client-side compatibility
  const serializedTickets = tickets.map(ticket => ({
    ...ticket,
    amountPaid: ticket.amountPaid?.toNumber() || 0,
    ticketType: ticket.ticketType ? {
      ...ticket.ticketType,
      price: ticket.ticketType.price.toNumber()
    } : undefined,
    // Convert other Decimal fields if they exist
    event: {
      ...ticket.event,
      club: ticket.event.club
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

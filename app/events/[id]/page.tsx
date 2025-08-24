import { notFound } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import EventDetails from '@/components/events/event-details-new'

export default async function EventPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  
  // Get the event with club and ticket types
  const event = await prisma.event.findUnique({
    where: { id: params.id },
    include: {
      club: true,
      ticketTypes: true,
      _count: {
        select: {
          tickets: true
        }
      }
    }
  })

  if (!event) {
    notFound()
  }

  // Transform the event data to match our component's expected format
  const formattedEvent: any = {
    ...event,
    currentRegistrations: event._count.tickets,
    // Ensure we have all required fields with proper types
    ticketPrice: event.ticketTypes?.[0]?.price ? 
      (typeof event.ticketTypes[0].price === 'number' ? event.ticketTypes[0].price : event.ticketTypes[0].price.toNumber()) : 0,
    ticketTypes: event.ticketTypes.map(ticketType => ({
      ...ticketType,
      price: typeof ticketType.price === 'number' ? ticketType.price : ticketType.price.toNumber(),
      soldCount: 'sold' in ticketType ? ticketType.sold as number : 0,
      maxQuantity: 'quantity' in ticketType ? ticketType.quantity : null
    })),
    // Ensure club.logoUrl is a string or undefined, not null
    club: {
      ...event.club,
      logoUrl: event.club.logoUrl || undefined
    }
  }

  // Check if the current user already has a ticket
  let existingTicket = null
  if (session?.user) {
    const ticket = await prisma.ticket.findFirst({
      where: {
        eventId: event.id,
        userId: session.user.id
      },
      select: {
        id: true,
        ticketStatus: true,
        createdAt: true,
        amountPaid: true,
        ticketNumber: true,
        qrCodeData: true,
        purchaseDate: true,
        eventId: true,
        ticketTypeId: true,
        userId: true,
        updatedAt: true,
        entryTime: true,
        usedAt: true,
        paymentMethod: true,
        attendeeName: true,
        attendeeEmail: true
      }
    })
    
    if (ticket) {
      existingTicket = {
        ...ticket,
        amountPaid: typeof ticket.amountPaid === 'number' ? ticket.amountPaid : ticket.amountPaid.toNumber()
      }
    }
  }

  // Get user profile if logged in
  let userProfile = null
  if (session?.user) {
    userProfile = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true
      }
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-black">
      <EventDetails 
        event={formattedEvent} 
        existingTicket={existingTicket}
        userProfile={userProfile}
      />
    </div>
  )
}

import { notFound } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import EventDetails from '@/components/events/event-details-new'

interface UserProfile {
  id: string
  name?: string | null
  email?: string | null
  phone?: string | null
  dateOfBirth?: string | null
}

export default async function EventPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  
  // Get the event with club, ticket types, and categories
  const event = await prisma.event.findUnique({
    where: { id: params.id },
    include: {
      club: true,
      ticketTypes: true,
      categories: {
        include: {
          category: true
        }
      },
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
    ticketTypes: event.ticketTypes.map((ticketType: { price: number | { toNumber: () => number }, sold?: number, quantity?: number | null }) => ({
      ...ticketType,
      price: typeof ticketType.price === 'number' ? ticketType.price : ticketType.price.toNumber(),
      soldCount: 'sold' in ticketType ? ticketType.sold as number : 0,
      maxQuantity: 'quantity' in ticketType ? ticketType.quantity : null
    })),
    // Ensure club.logoUrl is a string or undefined, not null
    club: {
      ...event.club,
      logoUrl: event.club.logoUrl || undefined
    },
    // Include categories
    categories: event.categories.map((cat: { category: { id: string, name: string } }) => ({
      category: {
        id: cat.category.id,
        name: cat.category.name
      }
    }))
  }

  // Check if the current user already has a ticket
  let existingTicket: {
    id: string;
    userId: string;
    eventId: string;
    ticketTypeId: string;
    ticketNumber: string;
    qrCodeData: string;
    purchaseDate: Date;
    ticketStatus: string;
    entryTime: Date | null;
    amountPaid: number;
    paymentMethod: string; // Now strictly string, not null
    quantity: number;
    usedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    attendeeName?: string | null;
    attendeeEmail?: string | null;
    ticketType?: {
      id: string;
      name: string;
      price: number | { toNumber: () => number };
      description?: string | null;
    };
  } | null = null
  if (session?.user) {
    const ticket = await prisma.ticket.findFirst({
      where: {
        eventId: event.id,
        userId: session.user.id
      },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        },
        ticketType: true
      }
    })
    
    if (ticket) {
      existingTicket = {
        id: ticket.id,
        userId: ticket.userId,
        eventId: ticket.eventId,
        ticketTypeId: ticket.ticketTypeId,
        ticketNumber: ticket.ticketNumber,
        qrCodeData: ticket.qrCodeData,
        purchaseDate: ticket.purchaseDate,
        ticketStatus: ticket.ticketStatus,
        entryTime: ticket.entryTime,
        amountPaid: typeof ticket.amountPaid === 'number' ? ticket.amountPaid : ticket.amountPaid.toNumber(),
        paymentMethod: ticket.paymentMethod || 'unknown', // Ensure paymentMethod is always a string
        quantity: 1, // Default to 1 if quantity is not available
        usedAt: ticket.usedAt,
        createdAt: ticket.createdAt,
        updatedAt: ticket.updatedAt,
        attendeeName: ticket.user?.name || null,
        attendeeEmail: ticket.user?.email || null,
        ticketType: ticket.ticketType ? {
          id: ticket.ticketType.id,
          name: ticket.ticketType.name,
          price: ticket.ticketType.price,
          description: ticket.ticketType.description || null
        } : undefined
      }
    }
  }

  // Get user profile if logged in
  let userProfile = null
  if (session?.user) {
    const rawProfile = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        dateOfBirth: true
      }
    })
    
    // Convert Date object to string for client-side serialization
    if (rawProfile) {
      userProfile = {
        ...rawProfile,
        dateOfBirth: rawProfile.dateOfBirth ? rawProfile.dateOfBirth.toISOString() : null
      }
    }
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

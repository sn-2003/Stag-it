import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect, notFound } from "next/navigation"
import EventDetails from "@/components/events/event-details"

interface TicketType {
  id: string
  name: string
  description: string | null
  price: number | string | any // Using any for Prisma.Decimal
  maxQuantity: number | null
  isActive: boolean
  eventId: string
  createdAt: Date
  updatedAt: Date
  [key: string]: any // For any additional properties
}

export default async function EventDetailsPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect("/auth/login")
  }

  // Get event details with club information
  const event = await prisma.event.findUnique({
    where: { id: params.id },
    include: {
      ticketTypes: {
        orderBy: {
          price: 'asc'
        }
      },
      club: {
        select: {
          id: true,
          name: true,
          logoUrl: true,
          location: true,
          phone: true,
          description: true,
          email: true,
          isVerified: true,
          musicGenres: true,
          ownerId: true
        }
      }
    }
  })

  if (!event) {
    notFound()
  }

  // Convert Decimal values to numbers and ensure proper types
  const safeEvent = {
    ...event,
    ticketPrice: event.ticketTypes && event.ticketTypes.length > 0
      ? Math.min(...event.ticketTypes.map((tt: TicketType) => Number(tt.price)))
      : 0,
    ticketTypes: event.ticketTypes?.map((tt: TicketType) => ({
      ...tt,
      price: Number(tt.price),
      soldCount: 0 // Initialize soldCount to 0, you might want to fetch the actual count from the database
    })) || [],
    club: {
      ...event.club,
      ownerId: event.club.ownerId || '', // Add default empty string if ownerId is not available
      logoUrl: event.club.logoUrl || undefined,
      musicGenres: event.club.musicGenres || [],
      phone: event.club.phone || undefined,
      email: event.club.email || undefined,
      description: event.club.description || undefined
    }
  }

  // Check if user already has a ticket for this event
  const existingTicket = await prisma.ticket.findFirst({
    where: {
      userId: session.user.id,
      eventId: event.id
    }
  })
  
  // Convert Decimal values in ticket if it exists and ensure proper types
  const safeTicket = existingTicket ? {
    ...existingTicket,
    amountPaid: existingTicket.amountPaid ? Number(existingTicket.amountPaid) : 0,
    paymentMethod: existingTicket.paymentMethod || 'UNKNOWN',
    // Ensure all required fields are present
    qrCodeData: existingTicket.qrCodeData || '',
    ticketNumber: existingTicket.ticketNumber || '',
    ticketStatus: existingTicket.ticketStatus || 'PENDING'
  } : null

  // Get user profile for registration form if user is logged in
  let profile = null
  if (session?.user?.id) {
    profile = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        fullName: true,
        phone: true
      }
    })
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Background effects */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-black to-pink-900/20" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl animate-pulse" />
      </div>

      <div className="relative z-10">
        <EventDetails event={safeEvent} existingTicket={safeTicket} userProfile={profile} />
      </div>
    </div>
  )
}

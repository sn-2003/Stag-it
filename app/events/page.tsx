import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import EventsListing from "@/components/events/events-listing"
import type { Event } from "@/components/events/events-listing"

interface PrismaEvent {
  id: string
  title: string
  description: string | null
  eventDate: Date
  startTime: string
  endTime: string | null
  ticketPrice: any // Decimal from Prisma
  maxCapacity: number | null
  currentRegistrations: number
  eventType: string
  musicGenre: string | null
  dressCode: string | null
  ageRestriction: number
  imageUrl: string | null
  status: string
  clubId: string
  createdAt: Date
  updatedAt: Date
  club: {
    id: string
    name: string
    logoUrl: string | null
    location: string
    musicGenres?: string[]
    isVerified: boolean
  }
  ticketTypes: Array<{
    id: string
    name: string
    description: string | null
    price: any // Decimal from Prisma
    maxQuantity: number | null
    soldCount: number
    isActive: boolean
    eventId: string
    createdAt: Date
    updatedAt: Date
  }>
}

export default async function EventsPage() {
  const session = await getServerSession(authOptions)

  const events = await prisma.event.findMany({
    where: {
      status: 'PUBLISHED',
    },
    include: {
      club: true,
      ticketTypes: true,
    },
    orderBy: {
      eventDate: 'asc',
    },
  })

  // Convert Decimal values to numbers for client-side serialization
  const serializedEvents: Event[] = (events as unknown as PrismaEvent[]).map(event => ({
    ...event,
    ticketPrice: event.ticketPrice ? Number(event.ticketPrice) : 0,
    club: {
      ...event.club,
      logoUrl: event.club.logoUrl || undefined,
      musicGenres: event.club.musicGenres || []
    },
    ticketTypes: event.ticketTypes?.map(ticketType => ({
      ...ticketType,
      price: ticketType.price ? Number(ticketType.price) : 0,
    })) || [],
  }))

  return <EventsListing events={serializedEvents} user={session?.user || null} />
}

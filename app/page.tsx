import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import DashboardHome, { Event, Club } from "@/components/dashboard/dashboard-home"

export default async function HomePage() {
  const session = await getServerSession(authOptions)

  let profile = null
  if (session?.user) {
    profile = await prisma.user.findUnique({
      where: { id: session.user.id }
    })
  }

  // Fetch events with related data
  const eventData = await prisma.event.findMany({
    where: {
      status: "PUBLISHED",
      eventDate: {
        gte: new Date()
      }
    },
    include: {
      ticketTypes: {
        orderBy: {
          price: 'asc'
        }
      },
      club: true
    },
    orderBy: {
      eventDate: 'asc'
    },
    take: 6
  })

  // Transform events to match the expected type
  const events: Event[] = eventData.map(event => ({
    ...event,
    // Map event fields
    club: {
      id: event.club.id,
      name: event.club.name,
      description: event.club.description,
      location: event.club.location,
      logoUrl: event.club.logoUrl,
      coverImageUrl: event.club.coverImageUrl,
      musicGenres: event.club.musicGenres || [],
      isVerified: event.club.isVerified,
      address: event.club.address,
      phone: event.club.phone,
      email: event.club.email,
      websiteUrl: event.club.websiteUrl,
      instagramHandle: event.club.instagramHandle,
      // Initialize social media fields that don't exist in the schema as null
      facebook: null,
      twitter: null,
      licenseNumber: event.club.licenseNumber || null,
      ownerId: event.club.ownerId,
      verificationStatus: event.club.verificationStatus || 'PENDING',
      createdAt: event.club.createdAt,
      updatedAt: event.club.updatedAt
    },
    // Map ticket types
    ticketTypes: event.ticketTypes.map(ticketType => ({
      id: ticketType.id,
      name: ticketType.name,
      description: ticketType.description || null,
      price: typeof ticketType.price === 'number' ? ticketType.price : ticketType.price.toNumber(),
      maxQuantity: ticketType.quantity, // Map quantity to maxQuantity
      soldCount: ticketType.sold || 0, // Map sold to soldCount
      isActive: ticketType.isActive,
      eventId: event.id,
      createdAt: new Date(),
      updatedAt: new Date()
    }))
  }))

  // Fetch all clubs with all required fields
  const clubData = await prisma.club.findMany({
    orderBy: {
      name: 'asc'
    },
    take: 12
  })

  // Transform clubs to match the expected type
  const clubs: Club[] = clubData.map(club => ({
    ...club,
    // Ensure all fields match the expected type
    coverImageUrl: club.coverImageUrl || null,
    musicGenres: club.musicGenres || [],
    address: club.address || '',
    phone: club.phone || null,
    email: club.email || null,
    websiteUrl: club.websiteUrl || null,
    instagramHandle: club.instagramHandle || null,
    // Initialize required fields
    licenseNumber: club.licenseNumber || null,
    ownerId: club.ownerId,
    verificationStatus: club.verificationStatus || 'PENDING',
    // Initialize social media fields that don't exist in the schema as null
    facebook: null,
    twitter: null
  }))

  return <DashboardHome user={session?.user} profile={profile} events={events} clubs={clubs} />
}

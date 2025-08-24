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

  // Fetch events with related data using raw SQL for consistent filtering
  const eventData = await prisma.$queryRaw<Array<{
    id: string
    title: string
    description: string | null
    eventDate: Date
    startTime: string
    endTime: string | null
    status: string
    eventType: string
    maxCapacity: number | null
    currentRegistrations: number
    ageRestriction: number
    dressCode: string | null
    musicGenre: string | null
    imageUrl: string | null
    createdAt: Date
    updatedAt: Date
    clubId: string
    club: any
    ticketTypes: Array<{
      id: string
      name: string
      description: string | null
      price: number | { toNumber: () => number }
      maxQuantity: number | null
      soldCount: number
      isActive: boolean
      eventId: string
      createdAt: Date
      updatedAt: Date
    }>
  }>>`
    SELECT 
      e.*,
      COALESCE(
        (
          SELECT json_agg(
            json_build_object(
              'id', tt.id,
              'name', tt.name,
              'description', tt.description,
              'price', tt.price,
              'maxQuantity', tt."maxQuantity",
              'soldCount', tt."soldCount",
              'isActive', tt."isActive",
              'eventId', tt."eventId",
              'createdAt', tt."createdAt",
              'updatedAt', tt."updatedAt"
            ) ORDER BY tt.price ASC
          )
          FROM "ticket_types" tt 
          WHERE tt."eventId" = e.id
        ),
        '[]'::json
      ) as "ticketTypes",
      json_build_object(
        'id', c.id,
        'name', c.name,
        'description', c.description,
        'location', c.location,
        'address', c.address,
        'phone', c.phone,
        'email', c.email,
        'websiteUrl', c."websiteUrl",
        'instagramHandle', c."instagramHandle",
        'logoUrl', c."logoUrl",
        'coverImageUrl', c."coverImageUrl",
        'musicGenres', c."musicGenres",
        'isVerified', c."isVerified",
        'licenseNumber', c."licenseNumber",
        'ownerId', c."ownerId",
        'verificationStatus', c."verificationStatus",
        'createdAt', c."createdAt",
        'updatedAt', c."updatedAt"
      ) as club
    FROM "events" e
    JOIN "clubs" c ON e."clubId" = c.id
    WHERE e.status = 'PUBLISHED' 
    AND (e."eventDate" > CURRENT_DATE OR 
         (e."eventDate" = CURRENT_DATE AND 
          (e."startTime" IS NULL OR e."startTime" >= TO_CHAR(CURRENT_TIMESTAMP, 'HH24:MI:SS'))))
    GROUP BY e.id, c.id
    ORDER BY e."eventDate" ASC, e."startTime" ASC
    LIMIT 6
  `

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
      maxQuantity: ticketType.maxQuantity,
      soldCount: ticketType.soldCount,
      isActive: ticketType.isActive,
      eventId: ticketType.eventId,
      createdAt: new Date(ticketType.createdAt),
      updatedAt: new Date(ticketType.updatedAt)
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

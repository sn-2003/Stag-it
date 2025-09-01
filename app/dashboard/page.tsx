import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import DashboardHome, { Event } from "@/components/dashboard/dashboard-home"

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: { location?: string }
}) {
  const session = await getServerSession(authOptions) as any
  let profile = null
  
  // Only fetch profile if user is authenticated
  if (session?.user) {
    profile = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        isClubOwner: true,
        createdAt: true,
        updatedAt: true
      }
    })
  }

  // Get location filter from search params
  const locationFilter = searchParams.location

  // Get upcoming events with all required fields
  let whereClause = `
    WHERE e.status = 'PUBLISHED' 
    AND (e."eventDate" > CURRENT_DATE OR 
         (e."eventDate" = CURRENT_DATE AND 
          (e."startTime" IS NULL OR e."startTime" >= TO_CHAR(CURRENT_TIMESTAMP, 'HH24:MI:SS'))))
  `
  
  if (locationFilter) {
    whereClause += ` AND LOWER(c.location) LIKE LOWER('%${locationFilter}%')`
  }

  const rawEvents = await prisma.$queryRaw<Array<{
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
    club: {
      id: string
      name: string
      description: string | null
      location: string
      address: string
      phone: string | null
      email: string | null
      websiteUrl: string | null
      instagramHandle: string | null
      logoUrl: string | null
      coverImageUrl: string | null
      musicGenres: string[]
      isVerified: boolean
      licenseNumber: string | null
      ownerId: string
      verificationStatus: string
      createdAt: Date
      updatedAt: Date
    }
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
      COALESCE(
        (
          SELECT json_agg(
            json_build_object(
              'id', c.id,
              'name', c.name,
              'description', c.description
            )
          )
          FROM "event_categories" ec
          JOIN "categories" c ON ec."categoryId" = c.id
          WHERE ec."eventId" = e.id
        ),
        '[]'::json
      ) as "categories",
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
    ${whereClause}
    GROUP BY e.id, c.id
    ORDER BY e."eventDate" ASC, e."startTime" ASC
    LIMIT 6
  `

  // Transform the raw query result to match the Event[] type
  const events = rawEvents.map((event: any) => {
    const transformed: Event = {
      id: event.id,
      title: event.title,
      description: event.description,
      eventDate: new Date(event.eventDate),
      startTime: event.startTime,
      endTime: event.endTime,
      status: event.status,
      eventType: event.eventType,
      maxCapacity: event.maxCapacity,
      currentRegistrations: event.currentRegistrations,
      ageRestriction: event.ageRestriction,
      dressCode: event.dressCode,
      musicGenre: event.musicGenre,
      imageUrl: event.imageUrl,
      createdAt: new Date(event.createdAt),
      updatedAt: new Date(event.updatedAt),
      clubId: event.clubId,
      club: {
        ...event.club,
        createdAt: new Date(event.club.createdAt),
        updatedAt: new Date(event.club.updatedAt)
      },
      categories: (event.categories || []).map((category: any) => ({
        id: category.id,
        name: category.name,
        description: category.description
      })),
      ticketTypes: (event.ticketTypes || []).map((ticketType: any) => ({
        id: ticketType.id,
        name: ticketType.name,
        description: ticketType.description,
        price: typeof ticketType.price === 'number' ? ticketType.price : ticketType.price.toNumber(),
        maxQuantity: ticketType.maxQuantity,
        soldCount: ticketType.soldCount,
        isActive: ticketType.isActive,
        eventId: ticketType.eventId,
        createdAt: new Date(ticketType.createdAt),
        updatedAt: new Date(ticketType.updatedAt)
      }))
    };
    return transformed;
  });

  // Get all clubs with error handling
  let clubs: Array<{
    id: string;
    name: string;
    description: string | null;
    location: string;
    logoUrl: string | null;
    coverImageUrl: string | null;
    musicGenres: string[];
    isVerified: boolean;
    address: string;
    phone: string | null;
    email: string | null;
    websiteUrl: string | null;
    instagramHandle: string | null;
    licenseNumber: string | null;
    ownerId: string;
    verificationStatus: string;
    createdAt: Date;
    updatedAt: Date;
  }> = [];
  try {
    const clubsWhere: any = {}
    if (locationFilter) {
      clubsWhere.location = {
        contains: locationFilter,
        mode: 'insensitive'
      }
    }

    const clubsData = await prisma.club.findMany({
      where: clubsWhere,
      take: 50,
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        description: true,
        location: true,
        address: true,
        phone: true,
        email: true,
        websiteUrl: true,
        instagramHandle: true,
        logoUrl: true,
        coverImageUrl: true,
        musicGenres: true,
        isVerified: true,
        verificationStatus: true,
        licenseNumber: true,
        ownerId: true,
        createdAt: true,
        updatedAt: true
      }
    });
    
    // Transform the data to match the expected Club type
    clubs = clubsData.map((club: any) => ({
      id: club.id,
      name: club.name,
      description: club.description,
      location: club.location,
      logoUrl: club.logoUrl,
      coverImageUrl: club.coverImageUrl,
      musicGenres: Array.isArray(club.musicGenres) ? club.musicGenres : [],
      isVerified: club.isVerified,
      address: club.address || '',
      phone: club.phone,
      email: club.email,
      websiteUrl: club.websiteUrl,
      instagramHandle: club.instagramHandle,
      licenseNumber: club.licenseNumber,
      ownerId: club.ownerId,
      verificationStatus: club.verificationStatus || 'PENDING',
      createdAt: new Date(club.createdAt),
      updatedAt: new Date(club.updatedAt)
    }));
    
  } catch (error) {
    console.error('Error fetching clubs:', error);
    // Return empty array in case of error to prevent page crash
    clubs = [];
  }

  // Ensure we have valid data before rendering
  if (!events || !clubs) {
    return <div>Loading...</div>
  }

  return (
    <DashboardHome 
      user={session?.user || null} 
      profile={profile} 
      events={events} 
      clubs={clubs} 
    />
  )
}

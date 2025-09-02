import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import DashboardHome, { Event } from "@/components/dashboard/dashboard-home"

import type { Metadata } from 'next';

interface PageProps {
  searchParams: { [key: string]: string | string[] | undefined }
  params: { slug: string }
}

export default async function DashboardPage({ searchParams }: PageProps) {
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
  let query = `
    SELECT 
      e.*,
      COALESCE((
        SELECT COUNT(*)::int 
        FROM "tickets" r 
        WHERE r."eventId" = e.id
      ), 0) as "currentRegistrations",
      (
        SELECT COALESCE(json_agg(
          json_build_object(
            'id', tt.id,
            'name', tt.name,
            'description', tt.description,
            'price', tt.price,
            'maxQuantity', tt."maxQuantity",
            'soldCount', (SELECT COUNT(*) FROM "tickets" t WHERE t."ticketTypeId" = tt.id)::int,
            'isActive', tt."isActive",
            'eventId', tt."eventId",
            'createdAt', tt."createdAt",
            'updatedAt', tt."updatedAt"
          )
        ), '[]'::json)
        FROM "ticket_types" tt
        WHERE tt."eventId" = e.id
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
  `
  
  const queryParams: any[] = []
  
  if (locationFilter) {
    if (typeof locationFilter === 'string' && locationFilter.includes('&')) {
      // Handle combined locations like 'Raipur & Bhilai'
      const locations = locationFilter.split('&').map(loc => loc.trim())
      query += ` AND (` + locations.map((_, i) => 
        `LOWER(c.location) LIKE LOWER($${queryParams.length + i + 1})`
      ).join(' OR ') + `)`
      locations.forEach(loc => queryParams.push(`%${loc}%`))
    } else {
      // Handle single location
      query += ` AND LOWER(c.location) LIKE LOWER($${queryParams.length + 1})`
      queryParams.push(`%${locationFilter}%`)
    }
  }

  query += ` ORDER BY e."eventDate" ASC, e."startTime" ASC LIMIT 6`

  // Execute the query with parameters
  const rawEvents = await prisma.$queryRawUnsafe<Array<{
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
  }>>(query, ...queryParams)

  // Transform the raw query result to match the Event[] type
  const events: Event[] = rawEvents.map((event: any) => ({
    ...event,
    eventDate: new Date(event.eventDate),
    createdAt: new Date(event.createdAt),
    updatedAt: new Date(event.updatedAt),
    club: {
      ...event.club,
      createdAt: new Date(event.club.createdAt),
      updatedAt: new Date(event.club.updatedAt)
    },
    ticketTypes: (event.ticketTypes || []).map((ticketType: any) => ({
      ...ticketType,
      price: typeof ticketType.price === 'object' && ticketType.price !== null && 'toNumber' in ticketType.price
        ? ticketType.price.toNumber()
        : ticketType.price,
      createdAt: new Date(ticketType.createdAt),
      updatedAt: new Date(ticketType.updatedAt)
    }))
  }))

  // Build clubs query with location filter
  let clubsQuery: any = {
    select: {
      id: true,
      name: true,
      description: true,
      location: true,
      logoUrl: true,
      coverImageUrl: true,
      musicGenres: true,
      isVerified: true,
      address: true,
      phone: true,
      email: true,
      websiteUrl: true,
      instagramHandle: true,
      licenseNumber: true,
      _count: {
        select: {
          events: {
            where: {
              status: 'PUBLISHED',
              eventDate: {
                gte: new Date()
              }
            }
          }
        }
      }
    },
    take: 6,
    orderBy: {
      createdAt: 'desc'
    }
  }

  // Apply location filter to clubs query
  if (locationFilter) {
    if (typeof locationFilter === 'string' && locationFilter.includes('&')) {
      // Handle combined locations like 'Raipur & Bhilai'
      const locations = locationFilter.split('&').map(loc => loc.trim())
      clubsQuery.where = {
        OR: locations.map(loc => ({
          location: {
            contains: loc,
            mode: 'insensitive'
          }
        }))
      }
    } else {
      // Handle single location
      clubsQuery.where = {
        location: {
          contains: locationFilter as string,
          mode: 'insensitive'
        }
      }
    }
  }

  // Execute the clubs query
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
    _count: { events: number };
  }> = [];
  try {
    const clubsData = await prisma.club.findMany(clubsQuery);
    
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
      updatedAt: new Date(club.updatedAt),
      _count: club._count || { events: 0 }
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

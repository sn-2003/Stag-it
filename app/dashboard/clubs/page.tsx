import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import { redirect } from "next/navigation"
import ClubsListing from "@/components/clubs/clubs-listing"

import type { Metadata } from 'next';

interface PageProps {
  searchParams: { [key: string]: string | string[] | undefined }
  params: { slug: string }
}

export default async function ClubsPage({
  searchParams,
}: PageProps) {
  // Ensure searchParams is an object
  const params = await searchParams || {};
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect("/auth/login")
  }

  // Build query based on search params
  const whereClause: any = {}

  // Apply location filter with more flexible matching
  const location = Array.isArray(params.location) 
    ? params.location[0] 
    : params.location || '';

  if (location) {
    if (location.includes('&')) {
      // Handle combined locations like 'Raipur & Bhilai'
      const locations = location.split('&').map(loc => loc.trim());
      whereClause.OR = locations.flatMap(loc => [
        { location: { contains: loc, mode: 'insensitive' } },
        { location: { contains: loc.split(' ')[0], mode: 'insensitive' } }
      ]);
    } else {
      // Handle single location
      whereClause.OR = [
        { location: { contains: location, mode: 'insensitive' } },
        { location: { contains: location.split(' ')[0], mode: 'insensitive' } }
      ];
    }
  }

  // Apply search filter
  const search = Array.isArray(params.search) 
    ? params.search[0] 
    : params.search;

  if (search) {
    whereClause.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { location: { contains: search, mode: 'insensitive' } }
    ];
  }

  // Apply genre filter
  const genre = Array.isArray(params.genre) 
    ? params.genre[0] 
    : params.genre;

  if (genre) {
    whereClause.musicGenres = {
      has: genre
    };
  }

  let clubs;
  if (location) {
    const locationQuery = `%${location}%`;
    const rawClubs = await prisma.$queryRaw<Array<any>>`
      SELECT c.*, 
        (SELECT COUNT(*)::int FROM "events" e 
         WHERE e."clubId" = c.id 
         AND e.status = 'PUBLISHED'
         AND (e."eventDate" > CURRENT_DATE OR 
              (e."eventDate" = CURRENT_DATE AND 
               (e."startTime" IS NULL OR e."startTime" >= TO_CHAR(CURRENT_TIMESTAMP, 'HH24:MI:SS')))
             )
        ) as "upcomingEventsCount"
      FROM "clubs" c
      WHERE LOWER(c."location") LIKE LOWER(${locationQuery})
      ORDER BY c."name" ASC
      LIMIT 50
    `;
    
    // Map the raw results to match the expected Club type
    clubs = rawClubs.map((club) => ({
      ...club,
      _count: {
        events: 0 // This will be updated in the UI if needed
      }
    }));
    
  } else {
    // If no location filter, use the normal Prisma query
    clubs = await prisma.club.findMany({
      where: whereClause,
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
        capacity: true,
        createdAt: true,
        _count: {
          select: {
            events: {
              where: {
                eventDate: {
                  gte: new Date()
                },
                status: 'PUBLISHED'
              }
            }
          }
        }
      },
      orderBy: [
        { isVerified: 'desc' },
        { name: 'asc' }
      ],
      take: 50
    });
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
        <ClubsListing 
          clubs={clubs} 
          user={session.user}
          searchParams={{
            search: search,
            location: location,
            genre: genre
          }}
        />
      </div>
    </div>
  )
}

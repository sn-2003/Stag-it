import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import DashboardHomeClient from "@/components/dashboard/dashboard-home-client"
import DashboardSkeleton from "@/components/dashboard/dashboard-skeleton"

import type { Metadata } from 'next';
import { headers } from 'next/headers';

interface PageProps {
  searchParams: { [key: string]: string | string[] | undefined }
}

// Optimize metadata for better SEO and caching
export const metadata: Metadata = {
  title: 'Dashboard - Stag-it',
  description: 'Your personalized dashboard for events and clubs',
  robots: {
    index: false,
    follow: false,
  },
}

// Dashboard page component with optimized loading
async function DashboardContent({ searchParams }: PageProps) {
  // Await searchParams to fix Next.js dynamic API warning
  const awaitedSearchParams = await searchParams
  const session = await getServerSession(authOptions) as any
  
  // Get location filter from awaited search params
  const locationFilter = awaitedSearchParams.location

  // Parallel data fetching for better performance
  const [profile, eventsData] = await Promise.all([
    // Only fetch profile if user is authenticated
    session?.user ? prisma.user.findUnique({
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
    }) : Promise.resolve(null),
    
    // Fetch events in parallel
    prisma.event.findMany({
      where: {
        status: 'PUBLISHED',
        OR: [
          {
            eventDate: {
              gt: new Date()
            }
          },
          {
            eventDate: {
              equals: new Date()
            },
            startTime: {
              gte: new Date().toTimeString().split(' ')[0]
            }
          }
        ],
        club: locationFilter && typeof locationFilter === 'string' ? {
          location: {
            contains: locationFilter.includes('&') 
              ? locationFilter.split('&')[0].trim() 
              : locationFilter,
            mode: 'insensitive'
          }
        } : undefined
      },
      include: {
        club: {
          select: {
            id: true,
            name: true,
            location: true,
            logoUrl: true,
            isVerified: true
          }
        },
        _count: {
          select: {
            tickets: true
          }
        }
      },
      orderBy: [
        { eventDate: 'asc' },
        { startTime: 'asc' }
      ],
      take: 50
    })
  ])

  // Transform events to match expected format
  const transformedEvents = eventsData.map(event => ({
    ...event,
    currentRegistrations: event._count.tickets,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
    club: {
      ...event.club,
      createdAt: new Date(),
      updatedAt: new Date()
    }
  }))

  // Simplified clubs query - only fetch minimal data needed
  let clubs: Array<{
    id: string
    name: string
    location: string
    logoUrl: string | null
  }> = []
  if (locationFilter && typeof locationFilter === 'string') {
    clubs = await prisma.club.findMany({
      where: {
        verificationStatus: 'APPROVED',
        isVerified: true
      },
      select: {
        id: true,
        name: true,
        location: true,
        logoUrl: true
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 10 // Reduced limit for better performance
    })
  }

  // Apply location filter to clubs query
  if (locationFilter) {
    if (typeof locationFilter === 'string' && locationFilter.includes('&')) {
      // Handle combined locations like 'Raipur & Bhilai'
      const locations = locationFilter.split('&').map(loc => loc.trim())
      const filteredClubs = clubs.filter(club => locations.some(loc => club.location.includes(loc)))
      return (
        <DashboardHomeClient 
          user={session?.user}
          profile={profile}
          events={transformedEvents}
          clubs={filteredClubs}
        />
      )
    } else {
      // Single location
      const filteredClubs = clubs.filter(club => club.location.includes(locationFilter as string))
      return (
        <DashboardHomeClient 
          user={session?.user}
          profile={profile}
          events={transformedEvents}
          clubs={filteredClubs}
        />
      )
    }
  }

  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardHomeClient 
        user={session?.user}
        profile={profile}
        events={transformedEvents}
        clubs={clubs}
      />
    </Suspense>
  )
}

// Main page component with Suspense boundary and caching
export default async function DashboardPage({ searchParams }: PageProps) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  )
}

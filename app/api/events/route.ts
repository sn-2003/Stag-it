import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { unstable_cache } from 'next/cache'

const getCachedEvents = unstable_cache(
  async (location?: string) => {
    // Fetch all active events that are published and upcoming
    const whereClause = {
      isActive: true,
      status: 'PUBLISHED' as const,
      eventDate: {
        gte: new Date() // Only upcoming events
      },
      ...(location && {
        club: {
          location: {
            contains: location,
            mode: 'insensitive' as const
          }
        }
      })
    }

    const events = await prisma.event.findMany({
      where: whereClause,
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
        ticketTypes: {
          where: {
            isActive: true
          },
          orderBy: {
            price: 'asc'
          }
        }
      },
      orderBy: {
        eventDate: 'asc'
      }
    })

    return events
  },
  ['events'],
  {
    revalidate: 300, // 5 minutes
    tags: ['events']
  }
)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const location = searchParams.get('location')

    const events = await getCachedEvents(location || undefined)

    return NextResponse.json(events)
  } catch (error) {
    console.error('Error fetching events:', error)
    return NextResponse.json(
      { error: 'Failed to fetch events' },
      { status: 500 }
    )
  }
}

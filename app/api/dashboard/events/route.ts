import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { unstable_cache } from 'next/cache'

// Cached function to fetch dashboard events with optimized performance
const getCachedDashboardEvents = unstable_cache(
  async (location: string | null, category: string | null, search: string | null) => {
    // Build where clause
    const whereClause: any = {
      isActive: true,
      status: 'PUBLISHED',
      eventDate: {
        gte: new Date()
      }
    }

    // Apply location filter
    if (location) {
      whereClause.club = {
        location: {
          contains: location,
          mode: 'insensitive'
        }
      }
    }

    // Apply search filter
    if (search) {
      whereClause.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ]
    }

    // Apply category filter
    if (category && category !== "all") {
      const categoryFilter = {
        categories: {
          some: {
            category: {
              name: {
                equals: category,
                mode: 'insensitive'
              }
            }
          }
        }
      }

      if (whereClause.club) {
        whereClause.AND = [
          { club: whereClause.club },
          categoryFilter
        ]
        delete whereClause.club
      } else {
        Object.assign(whereClause, categoryFilter)
      }
    }

    const events = await prisma.event.findMany({
      where: whereClause,
      include: {
        club: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
            location: true,
            musicGenres: true,
            isVerified: true
          }
        },
        ticketTypes: {
          select: {
            id: true,
            name: true,
            price: true,
            maxQuantity: true,
            soldCount: true
          },
          orderBy: {
            price: 'asc'
          }
        },
        categories: {
          select: {
            category: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      },
      orderBy: [
        { eventDate: 'asc' },
        { createdAt: 'desc' }
      ],
      take: 50 // Limit results for better performance
    })

    return events
  },
  ['dashboard-events'],
  {
    revalidate: 300, // Cache for 5 minutes
    tags: ['events', 'dashboard']
  }
)

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const location = searchParams.get('location')
    const category = searchParams.get('category')
    const search = searchParams.get('search')

    // Get cached events data
    const events = await getCachedDashboardEvents(location, category, search)

    return NextResponse.json(events)
  } catch (error) {
    console.error("Error fetching dashboard events:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
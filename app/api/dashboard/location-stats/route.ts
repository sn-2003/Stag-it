import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const location = searchParams.get('location')

    if (!location) {
      return NextResponse.json({ error: "Location parameter required" }, { status: 400 })
    }

    // Get clubs in the location
    const clubs = await prisma.club.findMany({
      where: {
        location: {
          contains: location,
          mode: 'insensitive'
        },
        isVerified: true
      },
      select: {
        id: true,
        name: true,
        musicGenres: true,
        isVerified: true,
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
      }
    })

    // Get events in the location
    const events = await prisma.event.findMany({
      where: {
        club: {
          location: {
            contains: location,
            mode: 'insensitive'
          }
        },
        eventDate: {
          gte: new Date()
        },
        status: 'PUBLISHED'
      },
      include: {
        ticketTypes: {
          select: {
            price: true
          }
        }
      }
    })

    // Calculate stats
    const totalClubs = clubs.length
    const totalEvents = events.length

    // Get popular genres
    const genreCount = new Map<string, number>()
    clubs.forEach(club => {
      club.musicGenres.forEach(genre => {
        genreCount.set(genre, (genreCount.get(genre) || 0) + 1)
      })
    })

    const popularGenres = Array.from(genreCount.entries())
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([genre]) => genre)

    // Calculate average ticket price
    const allPrices = events.flatMap(event => 
      event.ticketTypes.map(tt => Number(tt.price))
    )
    const avgTicketPrice = allPrices.length > 0 
      ? Math.round(allPrices.reduce((sum, price) => sum + price, 0) / allPrices.length)
      : 0

    // Get top clubs by event count
    const topClubs = clubs
      .sort((a, b) => b._count.events - a._count.events)
      .slice(0, 5)
      .map(club => ({
        id: club.id,
        name: club.name,
        eventsCount: club._count.events,
        isVerified: club.isVerified
      }))

    return NextResponse.json({
      totalClubs,
      totalEvents,
      popularGenres,
      avgTicketPrice,
      topClubs
    })
  } catch (error) {
    console.error("Error fetching location stats:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
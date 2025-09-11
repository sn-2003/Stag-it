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
    const genre = searchParams.get('genre')
    const search = searchParams.get('search')

    // Build where clause
    const whereClause: any = {
      isVerified: true
    }

    // Apply location filter
    if (location) {
      whereClause.location = {
        contains: location,
        mode: 'insensitive'
      }
    }

    // Apply search filter
    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { location: { contains: search, mode: 'insensitive' } }
      ]
    }

    // Apply genre filter
    if (genre) {
      whereClause.musicGenres = {
        has: genre
      }
    }

    const clubs = await prisma.club.findMany({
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
    })

    return NextResponse.json(clubs)
  } catch (error) {
    console.error("Error fetching clubs:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
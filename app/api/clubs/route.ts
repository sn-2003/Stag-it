import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { unstable_cache } from "next/cache"

const getCachedClubs = unstable_cache(
  async (location?: string) => {
    const whereClause = location ? {
      location: {
        contains: location,
        mode: 'insensitive' as const
      }
    } : {}

    const clubs = await prisma.club.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        location: true,
        description: true,
        logoUrl: true,
        coverImageUrl: true,
        musicGenres: true,
        isVerified: true
      },
      orderBy: {
        name: 'asc'
      }
    })

    return clubs
  },
  ['clubs'],
  {
    revalidate: 300, // 5 minutes
    tags: ['clubs']
  }
)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const location = searchParams.get('location')

    const clubs = await getCachedClubs(location || undefined)

    return NextResponse.json(clubs)
  } catch (error) {
    console.error("Error fetching clubs:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

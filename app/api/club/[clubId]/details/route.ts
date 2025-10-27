import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { unstable_cache } from "next/cache"

const getCachedClubDetails = unstable_cache(
  async (clubId: string) => {
    const club = await prisma.club.findUnique({
      where: { id: clubId },
      include: {
        events: {
          where: {
            eventDate: {
              gte: new Date(),
            },
            status: "PUBLISHED",
          },
          orderBy: {
            eventDate: "asc",
          },
          take: 6,
          include: {
            club: {
              select: {
                id: true,
                name: true,
                location: true,
              },
            },
            ticketTypes: {
              where: {
                isActive: true,
              },
              orderBy: {
                price: "asc",
              },
            },
          },
        },
        _count: {
          select: {
            events: true,
          },
        },
      },
    })

    return club
  },
  ["club-details"],
  {
    revalidate: 300, // 5 minutes
    tags: ["club-details"],
  },
)

export async function GET(request: NextRequest, { params }: { params: { clubId: string } }) {
  try {
    const club = await getCachedClubDetails(params.clubId)

    if (!club) {
      return NextResponse.json({ error: "Club not found" }, { status: 404 })
    }

    return NextResponse.json(club)
  } catch (error) {
    console.error("Error fetching club details:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { unstable_cache } from "next/cache"

const getCachedEventDetails = unstable_cache(
  async (eventId: string) => {
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        club: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
            location: true,
            phone: true,
            websiteUrl: true,
            musicGenres: true,
            isVerified: true,
          },
        },
        ticketTypes: {
          where: {
            isActive: true,
          },
          select: {
            id: true,
            name: true,
            description: true,
            price: true,
            maxQuantity: true,
            soldCount: true,
          },
          orderBy: {
            price: "asc",
          },
        },
        categories: {
          select: {
            category: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    })

    if (!event) {
      return null
    }

    // Only return published and active events
    if (event.status !== "PUBLISHED" || !event.isActive) {
      return null
    }

    return event
  },
  ["event-details"],
  {
    revalidate: 300, // 5 minutes
    tags: ["event-details"],
  },
)

export async function GET(request: Request, { params }: { params: { eventId: string } }) {
  try {
    const { eventId } = params

    if (!eventId) {
      return NextResponse.json({ error: "Event ID is required" }, { status: 400 })
    }

    const event = await getCachedEventDetails(eventId)

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }

    return NextResponse.json(event)
  } catch (error) {
    console.error("Error fetching event details:", error)
    return NextResponse.json({ error: "Failed to fetch event details" }, { status: 500 })
  }
}

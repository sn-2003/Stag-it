import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(
  request: NextRequest,
  { params }: { params: { clubId: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Verify club ownership
    const club = await prisma.club.findFirst({
      where: {
        id: params.clubId,
        ownerId: session.user.id
      }
    })

    if (!club) {
      return NextResponse.json({ error: "Club not found or unauthorized" }, { status: 404 })
    }

    const events = await prisma.event.findMany({
      where: { clubId: params.clubId },
      include: {
        ticketTypes: true,
        _count: {
          select: {
            tickets: true
          }
        }
      },
      orderBy: { eventDate: 'desc' }
    })

    return NextResponse.json(events)
  } catch (error) {
    console.error("Error fetching events:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { clubId: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Verify club ownership
    const club = await prisma.club.findFirst({
      where: {
        id: params.clubId,
        ownerId: session.user.id
      }
    })

    if (!club) {
      return NextResponse.json({ error: "Club not found or unauthorized" }, { status: 404 })
    }

    const { title, description, eventDate, startTime, ticketPrice, maxCapacity, eventType, imageUrl } = await request.json()
    const { title, description, eventDate, startTime, maxCapacity, eventType, imageUrl, ticketTypes } = await request.json()

    // Validate ticket types
    if (!ticketTypes || ticketTypes.length === 0) {
      return NextResponse.json({ error: "At least one ticket type is required" }, { status: 400 })
    }

    // Create event with ticket types in a transaction
    const event = await prisma.$transaction(async (tx) => {
      const newEvent = await tx.event.create({
        data: {
          clubId: params.clubId,
          title,
          description,
          eventDate: new Date(eventDate),
          startTime,
          maxCapacity,
          eventType: eventType.toUpperCase(),
          imageUrl,
          status: "PUBLISHED"
        }
      })

      // Create ticket types
      await tx.ticketType.createMany({
        data: ticketTypes.map((tt: any) => ({
          eventId: newEvent.id,
          name: tt.name,
          description: tt.description,
          price: tt.price,
          maxQuantity: tt.maxQuantity,
        }))
      })

      return newEvent
    })

    return NextResponse.json(event)
  } catch (error) {
    console.error("Error creating event:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
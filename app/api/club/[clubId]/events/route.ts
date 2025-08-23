import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"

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

    const { title, description, eventDate, startTime, maxCapacity, eventType, imageUrl, ticketTypes } = await request.json()

    // Validate required fields
    if (!title || !eventDate || !startTime) {
      return NextResponse.json({ error: "Title, event date, and start time are required" }, { status: 400 })
    }

    // Validate ticket types
    if (!ticketTypes || ticketTypes.length === 0) {
      return NextResponse.json({ error: "At least one ticket type is required" }, { status: 400 })
    }

    // Map form category to Prisma EventType enum
    type EventType = 'REGULAR' | 'SPECIAL' | 'PRIVATE'
    
    const categoryToEventType: Record<string, EventType> = {
      'party': 'SPECIAL',
      'live music': 'SPECIAL',
      'theme night': 'SPECIAL',
      'college fest': 'SPECIAL',
      'dj night': 'REGULAR',
      'karaoke': 'REGULAR',
      'stand-up comedy': 'SPECIAL',
      'dance night': 'REGULAR'
    }
    
    const normalizedCategory = eventType?.toLowerCase().trim()
    const eventTypeValue: EventType = categoryToEventType[normalizedCategory] || 'REGULAR'

    // Calculate end time (3 hours after start time by default)
    const startDateTime = new Date(eventDate);
    const [hours, minutes] = startTime.split(':').map(Number);
    startDateTime.setHours(hours, minutes, 0, 0);
    
    const endDateTime = new Date(startDateTime);
    endDateTime.setHours(endDateTime.getHours() + 3);
    const endTime = endDateTime.toTimeString().slice(0, 5);

    // Create event with ticket types in a transaction
    const event = await prisma.$transaction(async (tx) => {
      const newEvent = await tx.event.create({
        data: {
          clubId: params.clubId,
          title,
          description,
          eventDate: new Date(eventDate),
          startTime,
          endTime,
          maxCapacity: Number(maxCapacity) || 100, // Default to 100 if not provided
          eventType: eventTypeValue,
          imageUrl,
          status: "PUBLISHED"
        }
      })

      // Create ticket types
      await tx.ticketType.createMany({
        data: ticketTypes.map((tt: any) => ({
          eventId: newEvent.id,
          name: tt.name,
          description: tt.description || '',
          price: new Prisma.Decimal(tt.price ? tt.price.toString() : '0'),
          maxQuantity: tt.maxQuantity ? Number(tt.maxQuantity) : null,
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
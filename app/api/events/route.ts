import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    // Fetch all active events that are published and upcoming
    const events = await prisma.event.findMany({
      where: {
        isActive: true,
        status: 'PUBLISHED',
        eventDate: {
          gte: new Date() // Only upcoming events
        }
      },
      include: {
        club: {
          select: {
            id: true,
            name: true,
            location: true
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

    return NextResponse.json(events)
  } catch (error) {
    console.error('Error fetching events:', error)
    return NextResponse.json(
      { error: 'Failed to fetch events' },
      { status: 500 }
    )
  }
}

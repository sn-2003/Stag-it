import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Prisma, PrismaClient } from "@prisma/client"
import { Decimal } from "@prisma/client/runtime/library"
import { createEventCreatedNotification, sendEventCreationNotificationToAllUsers } from "@/lib/notifications"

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

    const { 
      title, 
      description, 
      eventDate, 
      startTime, 
      maxCapacity, 
      eventType, 
      imageUrl, 
      ticketTypes, 
      categories = [],
      paymentMethod = 'PHONEPE',
      whatsappNumber = null
    } = await request.json()
    
    // Validate payment method
    if (!['PHONEPE', 'WHATSAPP'].includes(paymentMethod)) {
      return NextResponse.json(
        { error: "Invalid payment method. Must be 'PHONEPE' or 'WHATSAPP'" }, 
        { status: 400 }
      );
    }
    
    // Validate WhatsApp number if payment method is WhatsApp
    if (paymentMethod === 'WHATSAPP' && !whatsappNumber) {
      return NextResponse.json(
        { error: "WhatsApp number is required when payment method is WhatsApp" }, 
        { status: 400 }
      );
    }

    // Validate required fields
    if (!title || !eventDate || !startTime) {
      return NextResponse.json({ error: "Title, event date, and start time are required" }, { status: 400 })
    }

    // Validate ticket types
    if (!ticketTypes || ticketTypes.length === 0) {
      return NextResponse.json({ error: "At least one ticket type is required" }, { status: 400 })
    }

    // Validate categories
    if (!Array.isArray(categories) || categories.length === 0) {
      return NextResponse.json({ error: "At least one category is required" }, { status: 400 })
    }
    
    // Validate category names
    const invalidCategories = categories.filter(
      (category: string) => !category || typeof category !== 'string' || category.trim().length === 0 || category.length > 50
    )
    
    if (invalidCategories.length > 0) {
      return NextResponse.json({ error: "Invalid category names provided" }, { status: 400 })
    }
    
    // Normalize category names (trim and capitalize first letter)
    const normalizedCategories = categories.map((category: string) => {
      const trimmed = category.trim()
      return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase()
    })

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

    // Create event with ticket types and categories in a transaction with increased timeout
    const event = await prisma.$transaction(async (prisma) => {
      // First, find all categories that already exist
      const existingCategories = await prisma.category.findMany({
        where: {
          name: { in: normalizedCategories }
        }
      });

      // Find categories that need to be created
      const existingCategoryNames = new Set(existingCategories.map(c => c.name));
      const categoriesToCreate = normalizedCategories
        .filter(name => !existingCategoryNames.has(name))
        .map(name => ({
          name,
          description: name // Using name as description for now
        }));

      // Create any missing categories in a single operation
      if (categoriesToCreate.length > 0) {
        await prisma.category.createMany({
          data: categoriesToCreate,
          skipDuplicates: true
        });
      }

      // Get all categories (existing + newly created)
      const allCategories = await prisma.category.findMany({
        where: {
          name: { in: normalizedCategories }
        }
      });

      // Create category connections
      const categoryConnections = allCategories
        .filter(category => normalizedCategories.includes(category.name))
        .map(category => ({
          categoryId: category.id
        }));

      // Create the event with categories and ticket types in a single transaction
      const newEvent = await prisma.event.create({
        data: {
          clubId: params.clubId,
          title,
          description,
          eventDate: new Date(eventDate),
          startTime,
          endTime,
          maxCapacity: Number(maxCapacity) || 100, // Default to 100 if not provided
          eventType: eventTypeValue,
          imageUrl: imageUrl || null,
          status: "PUBLISHED",
          paymentMethod,
          whatsappNumber: paymentMethod === 'WHATSAPP' ? whatsappNumber : null,
          categories: {
            create: categoryConnections.map(conn => ({
              assignedAt: new Date(),
              category: {
                connect: { id: conn.categoryId }
              }
            }))
          },
          // Create ticket types
          ticketTypes: {
            create: ticketTypes.map((ticket: { name: string; description?: string; price: string | number; maxQuantity?: string | number }) => ({
              name: ticket.name,
              description: ticket.description || '',
              price: new Decimal(ticket.price || 0),
              maxQuantity: ticket.maxQuantity ? Number(ticket.maxQuantity) : null,
              isActive: true
            }))
          }
        },
        include: {
          categories: {
            include: {
              category: true
            }
          },
          ticketTypes: true
        }
      });

      return newEvent;
    }, {
      timeout: 10000, // 10 seconds
    });

    // Create notifications for event creation
    try {
      // Send notification to club owner
      await createEventCreatedNotification(session.user.id, club.name, event.title, event.id)
      
      // Send notification to all users
      const eventDateFormatted = event.eventDate.toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })
      
      await sendEventCreationNotificationToAllUsers(
        event.title,
        club.name,
        eventDateFormatted,
        event.id,
        club.location || 'Online'
      )
      
      console.log(`Event creation notifications sent successfully`)
    } catch (notificationError) {
      console.error("Failed to create event creation notifications:", notificationError)
      // Don't fail the event creation if notification fails
    }

    return NextResponse.json(event);
  } catch (error: any) {
    console.error("Error creating event:", error);
    
    if (error.code === 'P2028') {
      return NextResponse.json(
        { error: "Operation timed out. Please try again with fewer categories or ticket types." },
        { status: 408 } // 408 Request Timeout
      );
    }
    
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: error.code ? 400 : 500 }
    )
  }
}
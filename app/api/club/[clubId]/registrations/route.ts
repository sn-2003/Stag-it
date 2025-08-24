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

    // Get all registrations for this club's events
    const registrations = await prisma.ticket.findMany({
      where: {
        event: {
          clubId: params.clubId
        }
      },
      select: {
        id: true,
        ticketNumber: true,
        ticketStatus: true,
        purchaseDate: true,
        usedAt: true,
        amountPaid: true,
        paymentMethod: true,
        qrCodeData: true,
        entryTime: true,
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true
          }
        },
        event: {
          select: {
            id: true,
            title: true,
            eventDate: true,
            // ticketPrice is not a field in the Event model, using ticketTypes instead
            ticketTypes: {
              select: {
                price: true
              },
              take: 1
            }
          }
        },
        ticketType: {
          select: {
            id: true,
            name: true,
            price: true,
            description: true
          }
        },
        payments: {
          select: {
            id: true,
            amount: true,
            paymentStatus: true,
            paymentMethod: true
          },
          take: 1,
          orderBy: {
            createdAt: 'desc'
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    // Transform the data to match the expected format
    const formattedRegistrations = registrations.map(ticket => {
      // Get the first ticket type price as the event price
      const eventPrice = ticket.event.ticketTypes[0]?.price || 0;
      
      return {
        id: ticket.id,
        user: ticket.user,
        event: {
          ...ticket.event,
          ticketPrice: eventPrice
        },
        ticketType: ticket.ticketType,
        ticket: {
          id: ticket.id,
          ticketNumber: ticket.ticketNumber,
          ticketStatus: ticket.ticketStatus,
          purchaseDate: ticket.purchaseDate,
          usedAt: ticket.usedAt,
          amountPaid: ticket.amountPaid,
          paymentMethod: ticket.paymentMethod,
          qrCodeData: ticket.qrCodeData,
          entryTime: ticket.entryTime
        },
        payment: ticket.payments[0] || {
          id: '',
          amount: ticket.amountPaid,
          paymentStatus: 'COMPLETED',
          paymentMethod: ticket.paymentMethod || 'unknown'
        }
      };
    });

    return NextResponse.json(formattedRegistrations);
  } catch (error) {
    console.error("Error fetching registrations:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
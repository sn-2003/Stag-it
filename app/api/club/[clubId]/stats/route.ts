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

    // Get stats
    const totalEvents = await prisma.event.count({
      where: { clubId: params.clubId }
    })

    const activeEvents = await prisma.event.count({
      where: {
        clubId: params.clubId,
        eventDate: { gte: new Date() }
      }
    })

    const payments = await prisma.payment.findMany({
      where: {
        paymentStatus: "COMPLETED",
        event: {
          clubId: params.clubId
        }
      },
      select: { amount: true }
    })

    const totalRevenue = payments.reduce((sum, payment) => sum + Number(payment.amount), 0)

    const totalAttendees = await prisma.ticket.count({
      where: {
        ticketStatus: "USED",
        event: {
          clubId: params.clubId
        }
      }
    })

    return NextResponse.json({
      totalEvents,
      activeEvents,
      totalRevenue,
      totalAttendees,
    })
  } catch (error) {
    console.error("Error fetching club stats:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
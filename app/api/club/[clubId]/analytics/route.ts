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

    // Get events with tickets and payments
    const events = await prisma.event.findMany({
      where: { clubId: params.clubId },
      include: {
        tickets: {
          where: { ticketStatus: "USED" }
        },
        payments: {
          where: { paymentStatus: "COMPLETED" }
        }
      }
    })

    // Process analytics data
    const eventPerformance = events.map(event => ({
      event: event.title,
      ticketsSold: event.tickets.length,
      revenue: event.payments.reduce((sum, payment) => sum + Number(payment.amount), 0)
    }))

    // Calculate category stats
    const categoryMap = new Map()
    events.forEach(event => {
      const existing = categoryMap.get(event.eventType) || { count: 0, revenue: 0 }
      const revenue = event.payments.reduce((sum, payment) => sum + Number(payment.amount), 0)
      categoryMap.set(event.eventType, {
        count: existing.count + 1,
        revenue: existing.revenue + revenue
      })
    })

    const categoryStats = Array.from(categoryMap.entries()).map(([category, stats]) => ({
      category,
      ...stats
    }))

    return NextResponse.json({
      eventPerformance,
      categoryStats
    })
  } catch (error) {
    console.error("Error fetching analytics:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
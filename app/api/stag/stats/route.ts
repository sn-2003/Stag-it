import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { gender: true }
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    if (user.gender === 'MALE') {
      // Stats for boys
      const totalRequests = await prisma.stagRequest.count({
        where: { userId: session.user.id }
      })

      const activeRequests = await prisma.stagRequest.count({
        where: {
          userId: session.user.id,
          isActive: true,
          expiresAt: { gt: new Date() }
        }
      })

      const totalMatches = await prisma.stagMatch.count({
        where: {
          boyUserId: session.user.id,
          status: 'MATCHED'
        }
      })

      const successRate = totalRequests > 0 ? Math.round((totalMatches / totalRequests) * 100) : 0

      return NextResponse.json({
        success: true,
        stats: {
          totalRequests,
          activeRequests,
          totalMatches,
          successRate
        }
      })
    } else {
      // Stats for girls
      const totalRequestsViewed = await prisma.stagMatch.count({
        where: { girlUserId: session.user.id }
      })

      const totalMatches = await prisma.stagMatch.count({
        where: {
          girlUserId: session.user.id,
          status: 'MATCHED'
        }
      })

      const activeMatches = await prisma.stagMatch.count({
        where: {
          girlUserId: session.user.id,
          status: 'MATCHED'
        }
      })

      return NextResponse.json({
        success: true,
        stats: {
          totalRequestsViewed,
          totalMatches,
          activeMatches
        }
      })
    }
  } catch (error) {
    console.error("Error fetching stag stats:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
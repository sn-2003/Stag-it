import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (user.gender === 'MALE') {
      // Stats for boys
      const totalRequests = await prisma.stagRequest.count({
        where: { userId: user.id }
      })

      const activeRequests = await prisma.stagRequest.count({
        where: {
          userId: user.id,
          isActive: true,
          expiresAt: { gt: new Date() }
        }
      })

      const totalMatches = await prisma.stagMatch.count({
        where: {
          boyUserId: user.id,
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
        where: { girlUserId: user.id }
      })

      const totalMatches = await prisma.stagMatch.count({
        where: {
          girlUserId: user.id,
          status: 'MATCHED'
        }
      })

      const activeMatches = await prisma.stagMatch.count({
        where: {
          girlUserId: user.id,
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

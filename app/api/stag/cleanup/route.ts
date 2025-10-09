import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// This endpoint should be called by a cron job to clean up expired requests
export async function POST() {
  try {
    // Delete expired requests
    const expiredRequests = await prisma.stagRequest.updateMany({
      where: {
        expiresAt: { lt: new Date() },
        isActive: true
      },
      data: {
        isActive: false
      }
    })

    // Clean up old request limits (older than 7 days)
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    await prisma.stagRequestLimit.deleteMany({
      where: {
        date: { lt: sevenDaysAgo }
      }
    })

    return NextResponse.json({ 
      success: true, 
      expiredRequests: expiredRequests.count 
    })
  } catch (error) {
    console.error("Error cleaning up stag data:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
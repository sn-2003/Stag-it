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

    // Get user's requests with match information
    const requests = await prisma.stagRequest.findMany({
      where: { userId: session.user.id },
      include: {
        user: {
          select: {
            preferences: {
              select: {
                preferredMusicGenres: true,
                preferredEventTypes: true
              }
            }
          }
        },
        preferredClub: {
          select: {
            id: true,
            name: true,
            location: true
          }
        },
        matches: {
          where: { status: 'MATCHED' },
          include: {
            girl: {
              select: {
                id: true,
                name: true,
                image: true
              }
            }
          }
        },
        _count: {
          select: {
            matches: {
              where: { status: 'PENDING' }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    // Get today's request count
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    const todayLimit = await prisma.stagRequestLimit.findUnique({
      where: {
        userId_date: {
          userId: session.user.id,
          date: today
        }
      }
    })

    // Transform requests to include preferences data
    const transformedRequests = requests.map(request => ({
      ...request,
      preferences: request.user?.preferences || null
    }))

    return NextResponse.json({ 
      success: true, 
      requests: transformedRequests,
      todayRequestCount: todayLimit?.requestCount || 0,
      maxDailyRequests: 5
    })
  } catch (error) {
    console.error("Error fetching user requests:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
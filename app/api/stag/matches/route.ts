import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { prisma } from "@/lib/prisma"
import { calculateDistance } from "@/lib/utils"

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user's matches
    const matches = await prisma.stagMatch.findMany({
      where: {
        OR: [
          { girlUserId: user.id },
          { boyUserId: user.id }
        ],
        status: 'MATCHED'
      },
      include: {
        girl: {
          select: {
            id: true,
            name: true,
            image: true,
            dateOfBirth: true,
            bio: true,
            location: true,
            latitude: true,
            longitude: true,
            characteristics: true,
            prompts: true,
            preferences: true,
            photos: {
              orderBy: { order: 'asc' },
              select: {
                id: true,
                url: true,
                order: true
              }
            },
            stagSettings: {
              select: {
                hideFullName: true,
                hideContact: true
              }
            }
          }
        },
        boy: {
          select: {
            id: true,
            name: true,
            image: true,
            dateOfBirth: true,
            bio: true,
            location: true,
            latitude: true,
            longitude: true,
            characteristics: true,
            prompts: true,
            preferences: true,
            photos: {
              orderBy: { order: 'asc' },
              select: {
                id: true,
                url: true,
                order: true
              }
            },
            stagSettings: {
              select: {
                hideFullName: true,
                hideContact: true
              }
            }
          }
        },
        request: {
          include: {
            preferredClub: {
              select: {
                id: true,
                name: true,
                location: true
              }
            }
          }
        },
        chats: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            message: true,
            createdAt: true,
            senderId: true
          }
        }
      },
      orderBy: { matchedAt: 'desc' }
    })

    // Apply privacy settings and calculate distance
    const sanitizedMatches = matches.map(match => {
      const isCurrentUserGirl = match.girlUserId === user.id
      const otherUser = isCurrentUserGirl ? match.boy : match.girl
      const otherUserSettings = otherUser.stagSettings

      // Calculate distance if both users have coordinates
      let distance = undefined
      const currentUserCoords = isCurrentUserGirl ? match.girl : match.boy
      if (
        currentUserCoords.latitude && currentUserCoords.longitude &&
        otherUser.latitude && otherUser.longitude
      ) {
        distance = calculateDistance(
          currentUserCoords.latitude,
          currentUserCoords.longitude,
          otherUser.latitude,
          otherUser.longitude
        )
      }

      return {
        ...match,
        distance,
        girl: {
          ...match.girl,
          name: match.girl.stagSettings?.hideFullName ? 
            match.girl.name?.split(' ')[0] || 'Anonymous' : 
            match.girl.name
        },
        boy: {
          ...match.boy,
          name: match.boy.stagSettings?.hideFullName ? 
            match.boy.name?.split(' ')[0] || 'Anonymous' : 
            match.boy.name
        }
      }
    })

    return NextResponse.json({ success: true, matches: sanitizedMatches })
  } catch (error) {
    console.error("Error fetching matches:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

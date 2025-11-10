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
    const matches = await prisma.datingMatch.findMany({
      where: {
        OR: [
          { user1Id: user.id },
          { user2Id: user.id }
        ],
        status: 'MATCHED'
      },
      include: {
        user1: {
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
            interests: true,
            preferences: {
              select: {
                preferredMusicGenres: true,
                preferredEventTypes: true
              }
            },
            photos: {
              orderBy: { order: 'asc' },
              select: {
                id: true,
                url: true,
                order: true
              }
            }
          }
        },
        user2: {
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
            interests: true,
            preferences: {
              select: {
                preferredMusicGenres: true,
                preferredEventTypes: true
              }
            },
            photos: {
              orderBy: { order: 'asc' },
              select: {
                id: true,
                url: true,
                order: true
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

    // Get current user's coordinates for distance calculation
    const currentUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        latitude: true,
        longitude: true
      }
    })

    // Map matches to include the other user and calculate distance
    const sanitizedMatches = matches.map(match => {
      const otherUser = match.user1Id === user.id ? match.user2 : match.user1
      const currentUserCoords = match.user1Id === user.id ? match.user1 : match.user2

      // Calculate distance if both users have coordinates
      let distance = undefined
      if (
        currentUser?.latitude && currentUser?.longitude &&
        otherUser.latitude && otherUser.longitude
      ) {
        distance = calculateDistance(
          currentUser.latitude,
          currentUser.longitude,
          otherUser.latitude,
          otherUser.longitude
        )
      }

      return {
        id: match.id,
        user: otherUser,
        matchedAt: match.matchedAt,
        createdAt: match.createdAt,
        distance,
        lastMessage: match.chats && match.chats.length > 0 ? match.chats[0] : null,
      }
    })

    return NextResponse.json({ success: true, matches: sanitizedMatches })
  } catch (error) {
    console.error("Error fetching dating matches:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}


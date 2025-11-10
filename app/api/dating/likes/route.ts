import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get blocked users
    const blockedUsers = await prisma.datingBlock.findMany({
      where: {
        OR: [
          { blockerId: user.id },
          { blockedId: user.id }
        ]
      },
      select: {
        blockerId: true,
        blockedId: true,
      }
    })

    const blockedUserIds = new Set(
      blockedUsers.flatMap(b => [b.blockerId, b.blockedId])
        .filter(id => id !== user.id)
    )

    // Find all users who have liked the current user (but current user hasn't liked them back yet)
    const likes = await prisma.datingLike.findMany({
      where: {
        likedUserId: user.id,
        isLike: true,
        isMatch: false, // Not already matched
        userId: {
          notIn: Array.from(blockedUserIds)
        }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
            dateOfBirth: true,
            bio: true,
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
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return NextResponse.json({ success: true, likes })
  } catch (error) {
    console.error("Error fetching likes:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}


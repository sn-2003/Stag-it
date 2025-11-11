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

    // Determine which likers are active STAG_PRO subscribers so we can
    // boost their likes to the top of the Likes You feed.
    try {
      const likerIds = likes.map(l => l.user?.id).filter(Boolean) as string[]
      let proLikerIds = new Set<string>()
      if (likerIds.length > 0) {
        const now = new Date()
        const subs = await prisma.subscriptaion.findMany({
          where: {
            userId: { in: likerIds },
            plan: 'STAG_PRO',
            status: 'ACTIVE',
            OR: [ { expiresAt: null }, { expiresAt: { gt: now } } ]
          },
          select: { userId: true }
        })
        for (const s of subs) proLikerIds.add(s.userId)
      }

      // Load any compliments tied to these likes and attach them to the like
      const likeIds = likes.map(l => l.id).filter(Boolean)
      if (likeIds.length > 0) {
        const compliments = await prisma.compliment.findMany({
          where: { likeId: { in: likeIds } },
          orderBy: { createdAt: 'desc' }
        })

        const byLikeId = new Map<string, any>()
        for (const c of compliments) byLikeId.set(c.likeId as string, c)

        for (const l of likes) {
          ;(l as any).compliment = byLikeId.get(l.id) || null
        }
      }

      // Partition likes into STAG_PRO likes and normal likes, preserving
      // descending time order within each partition.
      // Annotate likes so clients can detect boosted likes
      for (const l of likes) {
        ;(l as any).isProLike = Boolean(l.user && proLikerIds.has(l.user.id))
      }

      const proLikes = likes.filter(l => l.user && proLikerIds.has(l.user.id)).sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      const normalLikes = likes.filter(l => !l.user || !proLikerIds.has(l.user.id)).sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

      const sorted = [...proLikes, ...normalLikes]

      return NextResponse.json({ success: true, likes: sorted })
    } catch (e) {
      console.warn('Failed to attach compliments to likes or compute boosts:', e)
      return NextResponse.json({ success: true, likes })
    }
  } catch (error) {
    console.error("Error fetching likes:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}


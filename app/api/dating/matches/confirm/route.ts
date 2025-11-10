import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { prisma } from "@/lib/prisma"

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { likeId } = body

    if (!likeId) {
      return NextResponse.json({ error: "likeId is required" }, { status: 400 })
    }

    // Find the like record
    const like = await prisma.datingLike.findFirst({
      where: { id: likeId },
      include: {
        user: true
      }
    })

    if (!like) {
      return NextResponse.json({ error: "Like not found" }, { status: 404 })
    }

    if (like.likedUserId !== user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    if (like.isMatch) {
      return NextResponse.json({ error: "Already matched" }, { status: 400 })
    }

    // Create a like back from the current user
    const currentUserLike = await prisma.datingLike.create({
      data: {
        userId: user.id,
        likedUserId: like.userId,
        isLike: true,
      }
    })

    // Create match
    const user1Id = user.id < like.userId ? user.id : like.userId
    const user2Id = user.id < like.userId ? like.userId : user.id

    const match = await prisma.datingMatch.create({
      data: {
        user1Id,
        user2Id,
        status: 'MATCHED',
        matchedAt: new Date(),
      }
    })

    // Update both like records
    await Promise.all([
      prisma.datingLike.update({
        where: { id: like.id },
        data: { isMatch: true, matchId: match.id }
      }),
      prisma.datingLike.update({
        where: { id: currentUserLike.id },
        data: { isMatch: true, matchId: match.id }
      })
    ])

    return NextResponse.json({ 
      success: true, 
      match: {
        id: match.id,
        matchedAt: match.matchedAt
      }
    })
  } catch (error: any) {
    console.error("Error confirming match:", error)
    if (error.code === 'P2002') {
      return NextResponse.json({ 
        error: "Match already exists" 
      }, { status: 409 })
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}


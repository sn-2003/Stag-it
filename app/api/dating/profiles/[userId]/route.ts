import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { prisma } from "@/lib/prisma"

export async function PATCH(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const currentUser = await getCurrentUser(request)
    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { action } = body // "like", "pass" or "undo-pass"

    if (action !== "like" && action !== "pass" && action !== "undo-pass") {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 })
    }

    const likedUserId = params.userId

    if (currentUser.id === likedUserId) {
      return NextResponse.json({ error: "Cannot like yourself" }, { status: 400 })
    }

    // Check if user exists
    const likedUser = await prisma.user.findUnique({
      where: { id: likedUserId }
    })

    if (!likedUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // For undo-pass we will remove an existing pass record (isLike = false)
    if (action === "undo-pass") {
      const existingPass = await prisma.datingLike.findFirst({
        where: {
          userId: currentUser.id,
          likedUserId: likedUserId,
          isLike: false,
        }
      })

      if (!existingPass) {
        return NextResponse.json({ success: true, undone: false })
      }

      await prisma.datingLike.delete({ where: { id: existingPass.id } })

      return NextResponse.json({ success: true, undone: true })
    }

    // Check if already liked/passed
    const existingLike = await prisma.datingLike.findFirst({
      where: {
        userId: currentUser.id,
        likedUserId: likedUserId
      }
    })

    if (existingLike) {
      return NextResponse.json({ 
        success: true, 
        message: "Already processed this user",
        match: existingLike.isMatch
      })
    }

    if (action === "like") {
      // Create like record
      const like = await prisma.datingLike.create({
        data: {
          userId: currentUser.id,
          likedUserId: likedUserId,
          isLike: true,
        }
      })

      // Check if the other user has also liked this user (mutual like = match)
      // Use findFirst since we need to check if a like exists
      const mutualLike = await prisma.datingLike.findFirst({
        where: {
          userId: likedUserId,
          likedUserId: currentUser.id,
          isLike: true
        }
      })

      if (mutualLike && mutualLike.isLike) {
        // Create match
        const match = await prisma.datingMatch.create({
          data: {
            user1Id: currentUser.id < likedUserId ? currentUser.id : likedUserId,
            user2Id: currentUser.id < likedUserId ? likedUserId : currentUser.id,
            status: 'MATCHED',
            matchedAt: new Date(),
          }
        })

        // Update both like records to mark them as matches
        await Promise.all([
          prisma.datingLike.update({
            where: { id: like.id },
            data: { isMatch: true, matchId: match.id }
          }),
          prisma.datingLike.update({
            where: { id: mutualLike.id },
            data: { isMatch: true, matchId: match.id }
          })
        ])

        return NextResponse.json({ 
          success: true, 
          match: true,
          matchId: match.id
        })
      }

      return NextResponse.json({ 
        success: true, 
        match: false
      })
    } else if (action === "pass") {
      // Create pass record (like with isLike = false)
      await prisma.datingLike.create({
        data: {
          userId: currentUser.id,
          likedUserId: likedUserId,
          isLike: false,
        }
      })

      return NextResponse.json({ 
        success: true,
        match: false
      })
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  } catch (error: any) {
    console.error("Error processing like/pass:", error)
    if (error.code === 'P2002') {
      return NextResponse.json({ 
        error: "Already processed this user" 
      }, { status: 409 })
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}


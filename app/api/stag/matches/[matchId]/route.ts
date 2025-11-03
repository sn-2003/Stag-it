import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { prisma } from "@/lib/prisma"

export async function DELETE(
  request: NextRequest,
  { params }: { params: { matchId: string } }
) {
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { reason } = await request.json()

    // Verify user is part of this match
    const match = await prisma.stagMatch.findFirst({
      where: {
        id: params.matchId,
        OR: [
          { girlUserId: user.id },
          { boyUserId: user.id }
        ],
        status: 'MATCHED'
      }
    })

    if (!match) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 })
    }

    // End the match
    await prisma.stagMatch.update({
      where: { id: params.matchId },
      data: {
        status: 'ENDED',
        endedAt: new Date(),
        endedBy: user.id,
        endReason: reason || 'User ended match'
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error ending match:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { matchId: string } }
) {
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { action, userId } = await request.json()

    if (action === "block") {
      // Verify user is part of this match
      const match = await prisma.stagMatch.findFirst({
        where: {
          id: params.matchId,
          OR: [
            { girlUserId: user.id },
            { boyUserId: user.id }
          ]
        }
      })

      if (!match) {
        return NextResponse.json({ error: "Match not found" }, { status: 404 })
      }

      // Block the other user
      const otherUserId = match.girlUserId === user.id ? match.boyUserId : match.girlUserId

      await prisma.stagUserSettings.upsert({
        where: { userId: user.id },
        update: {
          blockedUserIds: {
            push: otherUserId
          }
        },
        create: {
          userId: user.id,
          blockedUserIds: [otherUserId]
        }
      })

      // End the match
      await prisma.stagMatch.update({
        where: { id: params.matchId },
        data: {
          status: 'BLOCKED',
          endedAt: new Date(),
          endedBy: user.id,
          endReason: 'User blocked'
        }
      })

      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  } catch (error) {
    console.error("Error processing match action:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

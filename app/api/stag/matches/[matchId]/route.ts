import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function DELETE(
  request: NextRequest,
  { params }: { params: { matchId: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { reason } = await request.json()

    // Verify user is part of this match
    const match = await prisma.stagMatch.findFirst({
      where: {
        id: params.matchId,
        OR: [
          { girlUserId: session.user.id },
          { boyUserId: session.user.id }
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
        endedBy: session.user.id,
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
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { action, userId } = await request.json()

    if (action === "block") {
      // Verify user is part of this match
      const match = await prisma.stagMatch.findFirst({
        where: {
          id: params.matchId,
          OR: [
            { girlUserId: session.user.id },
            { boyUserId: session.user.id }
          ]
        }
      })

      if (!match) {
        return NextResponse.json({ error: "Match not found" }, { status: 404 })
      }

      // Block the other user
      const otherUserId = match.girlUserId === session.user.id ? match.boyUserId : match.girlUserId

      await prisma.stagUserSettings.upsert({
        where: { userId: session.user.id },
        update: {
          blockedUserIds: {
            push: otherUserId
          }
        },
        create: {
          userId: session.user.id,
          blockedUserIds: [otherUserId]
        }
      })

      // End the match
      await prisma.stagMatch.update({
        where: { id: params.matchId },
        data: {
          status: 'BLOCKED',
          endedAt: new Date(),
          endedBy: session.user.id,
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
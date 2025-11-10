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

    const body = await request.json().catch(() => ({}))
    const { reason } = body

    // Verify user is part of this match
    const match = await prisma.datingMatch.findFirst({
      where: {
        id: params.matchId,
        OR: [
          { user1Id: user.id },
          { user2Id: user.id }
        ],
        status: 'MATCHED'
      }
    })

    if (!match) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 })
    }

    // End the match
    await prisma.datingMatch.update({
      where: { id: params.matchId },
      data: {
        status: 'ENDED',
        endedAt: new Date(),
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error ending dating match:", error)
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

    const body = await request.json()
    const { action } = body

    if (action === "block") {
      // Verify user is part of this match
      const match = await prisma.datingMatch.findFirst({
        where: {
          id: params.matchId,
          OR: [
            { user1Id: user.id },
            { user2Id: user.id }
          ]
        }
      })

      if (!match) {
        return NextResponse.json({ error: "Match not found" }, { status: 404 })
      }

      // Block the other user
      const otherUserId = match.user1Id === user.id ? match.user2Id : match.user1Id

      // Create or update block record
      await prisma.datingBlock.upsert({
        where: {
          blockerId_blockedId: {
            blockerId: user.id,
            blockedId: otherUserId
          }
        },
        update: {},
        create: {
          blockerId: user.id,
          blockedId: otherUserId
        }
      })

      // End the match with BLOCKED status
      await prisma.datingMatch.update({
        where: { id: params.matchId },
        data: {
          status: 'BLOCKED',
          endedAt: new Date(),
        }
      })

      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  } catch (error) {
    console.error("Error processing dating match action:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}


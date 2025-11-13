import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { prisma } from "@/lib/prisma"

// DELETE /api/user/blocked/[blockedId] - remove a block (unblock)
export async function DELETE(
  request: NextRequest,
  { params }: { params: { blockedId: string } }
) {
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { blockedId } = params
    if (!blockedId) {
      return NextResponse.json({ error: "Missing blockedId" }, { status: 400 })
    }

    // Delete the DatingBlock record if it exists
    const deleted = await prisma.datingBlock.deleteMany({
      where: {
        blockerId: user.id,
        blockedId,
      }
    })

    // deleted.count === 0 means no record was found
    if (deleted.count === 0) {
      return NextResponse.json({ error: "Block not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error unblocking user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

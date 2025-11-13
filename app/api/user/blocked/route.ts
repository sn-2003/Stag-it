import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { prisma } from "@/lib/prisma"

// GET /api/user/blocked - list users the current user has blocked
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const blocks = await prisma.datingBlock.findMany({
      where: { blockerId: user.id },
      include: {
        blocked: {
          select: {
            id: true,
            name: true,
            fullName: true,
            image: true,
            profileImageUrl: true,
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    const result = blocks.map(b => ({
      id: b.blocked.id,
      blockedAt: b.createdAt,
      name: b.blocked.fullName || b.blocked.name || null,
      image: b.blocked.image || b.blocked.profileImageUrl || null,
    }))

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching blocked users:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

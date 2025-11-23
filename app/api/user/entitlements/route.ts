import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { getUserEntitlements } from "@/lib/entitlements"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const ent = await getUserEntitlements(user.id)

    // Also include the user's compliment usage so clients can show remaining counts
    const usage = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        complimentsFreeUsed: true,
        complimentsWeeklyUsed: true,
        complimentsWeekStart: true,
      },
    })

    // Additionally return the active subscription row (if any) so clients can show remaining time
    const sub = await prisma.subscription.findFirst({
      where: {
        userId: user.id,
        status: 'ACTIVE',
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }]
      },
      orderBy: { createdAt: 'desc' }
    })

    const subscription = sub
      ? {
          plan: sub.plan,
          status: sub.status,
          startedAt: sub.startedAt ? sub.startedAt.toISOString() : null,
          expiresAt: sub.expiresAt ? sub.expiresAt.toISOString() : null,
        }
      : null

    return NextResponse.json({ success: true, entitlements: ent, usage: usage || null, subscription })
  } catch (e) {
    console.error("Failed to fetch entitlements", e)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}



import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { prisma } from "@/lib/prisma"

type Duration =
  | "WEEK"
  | "MONTH"
  | "THREE_MONTHS"
  | "SIX_MONTHS"
  | "LIFETIME"

const addDuration = (start: Date, duration: Duration): Date | null => {
  const d = new Date(start)
  switch (duration) {
    case "WEEK":
      d.setDate(d.getDate() + 7)
      return d
    case "MONTH":
      d.setMonth(d.getMonth() + 1)
      return d
    case "THREE_MONTHS":
      d.setMonth(d.getMonth() + 3)
      return d
    case "SIX_MONTHS":
      d.setMonth(d.getMonth() + 6)
      return d
    case "LIFETIME":
      return null
    default:
      return null
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const plan = String(body.plan || "").toUpperCase()
    const duration = String(body.duration || "").toUpperCase() as Duration

    if (!["STAG_BOOST", "STAG_PRO"].includes(plan)) {
      return NextResponse.json({ error: "Invalid plan" }, { status: 400 })
    }
    if (!["WEEK", "MONTH", "THREE_MONTHS", "SIX_MONTHS", "LIFETIME"].includes(duration)) {
      return NextResponse.json({ error: "Invalid duration" }, { status: 400 })
    }

    const now = new Date()
    const expiresAt = addDuration(now, duration)

    // Cancel existing active subs of either plan
    await prisma.subscription.updateMany({
      where: {
        userId: user.id,
        status: "ACTIVE",
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }]
      },
      data: { status: "CANCELLED" }
    })

    const sub = await prisma.subscription.create({
      data: {
        userId: user.id,
        plan,
        status: "ACTIVE",
        startedAt: now,
        expiresAt,
      }
    })

    return NextResponse.json({ success: true, subscription: sub })
  } catch (e) {
    console.error("Failed to subscribe:", e)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}



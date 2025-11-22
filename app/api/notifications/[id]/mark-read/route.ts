import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { prisma } from "@/lib/prisma"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser(request)
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const notification = await prisma.notification.findFirst({
      where: { id: params.id, userId: user.id }
    })

    if (!notification) return NextResponse.json({ error: "Notification not found" }, { status: 404 })

    const updated = await prisma.notification.update({ where: { id: params.id }, data: { isRead: true } })
    return NextResponse.json(updated)
  } catch (error) {
    console.error("Error marking notification read (POST):", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

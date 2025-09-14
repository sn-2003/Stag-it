import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { unstable_cache } from "next/cache"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Cache the unread count for 30 seconds
    const getCachedUnreadCount = unstable_cache(
      async (userId: string) => {
        return await prisma.notification.count({
          where: {
            userId,
            isRead: false
          }
        })
      },
      ["notification-unread-count"],
      {
        revalidate: 30,
        tags: [`notifications-${session.user.id}`]
      }
    )

    const unreadCount = await getCachedUnreadCount(session.user.id)

    return NextResponse.json({ unreadCount })
  } catch (error) {
    console.error("Error fetching unread notification count:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

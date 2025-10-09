import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { getIO } from "@/lib/socket.js";

const sendMessageSchema = z.object({
  message: z.string().min(1).max(500),
  messageType: z.enum(['TEXT', 'SYSTEM', 'LOCATION']).default('TEXT')
})

export async function GET(
  request: NextRequest,
  context: { params: { matchId: string } }
) {
  const { params } = context;
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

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
      return NextResponse.json({ error: "Match not found or access denied" }, { status: 404 })
    }

    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    // Get chat messages
    const messages = await prisma.stagChat.findMany({
      where: { matchId: params.matchId },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            image: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset
    })

    // Mark messages as read
    await prisma.stagChat.updateMany({
      where: {
        matchId: params.matchId,
        senderId: { not: session.user.id },
        isRead: false
      },
      data: {
        isRead: true,
        readAt: new Date()
      }
    })

    return NextResponse.json({ 
      success: true, 
      messages: messages.reverse() // Reverse to show oldest first
    })
  } catch (error) {
    console.error("Error fetching chat messages:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  context: { params: { matchId: string } }
) {
  const { params } = context;
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const validation = sendMessageSchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json({ 
        error: "Invalid data", 
        details: validation.error.format() 
      }, { status: 400 })
    }

    const { message, messageType } = validation.data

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
      return NextResponse.json({ error: "Match not found or access denied" }, { status: 404 })
    }

    // Create chat message
    const chatMessage = await prisma.stagChat.create({
      data: {
        matchId: params.matchId,
        senderId: session.user.id,
        message,
        messageType
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            image: true
          }
        }
      }
    })

    const io = getIO();
    io.to(params.matchId).emit("newMessage", chatMessage);

    return NextResponse.json({ success: true, message: chatMessage })
  } catch (error) {
    console.error("Error sending chat message:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user's matches
    const matches = await prisma.stagMatch.findMany({
      where: {
        OR: [
          { girlUserId: session.user.id },
          { boyUserId: session.user.id }
        ],
        status: 'MATCHED'
      },
      include: {
        girl: {
          select: {
            id: true,
            name: true,
            image: true,
            dateOfBirth: true,
            bio: true,
            characteristics: true,
            prompts: true,
            preferences: true,
            photos: {
              orderBy: { order: 'asc' },
              select: {
                id: true,
                url: true,
                order: true
              }
            },
            stagSettings: {
              select: {
                hideFullName: true,
                hideContact: true
              }
            }
          }
        },
        boy: {
          select: {
            id: true,
            name: true,
            image: true,
            dateOfBirth: true,
            bio: true,
            characteristics: true,
            prompts: true,
            preferences: true,
            photos: {
              orderBy: { order: 'asc' },
              select: {
                id: true,
                url: true,
                order: true
              }
            },
            stagSettings: {
              select: {
                hideFullName: true,
                hideContact: true
              }
            }
          }
        },
        request: {
          include: {
            preferredClub: {
              select: {
                id: true,
                name: true,
                location: true
              }
            }
          }
        },
        chats: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            message: true,
            createdAt: true,
            senderId: true
          }
        }
      },
      orderBy: { matchedAt: 'desc' }
    })

    // Apply privacy settings
    const sanitizedMatches = matches.map(match => {
      const isCurrentUserGirl = match.girlUserId === session.user.id
      const otherUser = isCurrentUserGirl ? match.boy : match.girl
      const otherUserSettings = otherUser.stagSettings

      return {
        ...match,
        girl: {
          ...match.girl,
          name: match.girl.stagSettings?.hideFullName ? 
            match.girl.name?.split(' ')[0] || 'Anonymous' : 
            match.girl.name
        },
        boy: {
          ...match.boy,
          name: match.boy.stagSettings?.hideFullName ? 
            match.boy.name?.split(' ')[0] || 'Anonymous' : 
            match.boy.name
        }
      }
    })

    return NextResponse.json({ success: true, matches: sanitizedMatches })
  } catch (error) {
    console.error("Error fetching matches:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
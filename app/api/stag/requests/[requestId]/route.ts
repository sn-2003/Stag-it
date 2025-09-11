import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function DELETE(
  request: NextRequest,
  { params }: { params: { requestId: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Verify ownership
    const stagRequest = await prisma.stagRequest.findFirst({
      where: {
        id: params.requestId,
        userId: session.user.id
      }
    })

    if (!stagRequest) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 })
    }

    // Delete the request
    await prisma.stagRequest.update({
      where: { id: params.requestId },
      data: { isActive: false }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting stag request:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { requestId: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { action } = await request.json()

    if (action === "accept") {
      // Get the current user and request details
      const [currentUser, stagRequest] = await Promise.all([
        prisma.user.findUnique({
          where: { id: session.user.id },
          select: { id: true, gender: true }
        }),
        prisma.stagRequest.findUnique({
          where: { id: params.requestId },
          include: {
            user: {
              select: { id: true, gender: true }
            }
          }
        })
      ])

      if (!currentUser || !stagRequest || !stagRequest.isActive || stagRequest.expiresAt < new Date()) {
        return NextResponse.json({ error: "Request not found or expired" }, { status: 404 })
      }

      // Prevent accepting own request
      if (stagRequest.userId === session.user.id) {
        return NextResponse.json({ error: "Cannot accept your own request" }, { status: 400 })
      }

      // Determine match roles based on genders
      const isRequesterMale = stagRequest.user.gender === 'MALE'
      const isCurrentUserMale = currentUser.gender === 'MALE'
      
      let girlUserId: string, boyUserId: string
      
      if (isRequesterMale && !isCurrentUserMale) {
        // Traditional case: male requester, female accepter
        girlUserId = session.user.id
        boyUserId = stagRequest.userId
      } else if (!isRequesterMale && isCurrentUserMale) {
        // Reverse case: female requester, male accepter
        girlUserId = stagRequest.userId
        boyUserId = session.user.id
      } else {
        // Same gender matching not supported
        return NextResponse.json({ error: "Invalid match configuration" }, { status: 400 })
      }

      // Check if already matched
      const existingMatch = await prisma.stagMatch.findFirst({
        where: {
          requestId: params.requestId,
          OR: [
            { girlUserId: session.user.id },
            { boyUserId: session.user.id }
          ]
        }
      })

      if (existingMatch) {
        return NextResponse.json({ error: "Already matched with this request" }, { status: 400 })
      }

      // Create match
      const match = await prisma.stagMatch.create({
        data: {
          requestId: params.requestId,
          girlUserId,
          boyUserId,
          status: 'MATCHED'
        },
        include: {
          girl: {
            select: {
              id: true,
              name: true,
              image: true
            }
          },
          boy: {
            select: {
              id: true,
              name: true,
              image: true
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
          }
        }
      })

      // Deactivate the request since it's been matched
      await prisma.stagRequest.update({
        where: { id: params.requestId },
        data: { isActive: false }
      })

      return NextResponse.json({ success: true, match })
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  } catch (error) {
    console.error("Error processing stag request action:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
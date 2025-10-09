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

      // Check for mutual like: does a pending match from the other user already exist?
      const mutualLikeMatch = await prisma.stagMatch.findFirst({
        where: {
          girlUserId,
          boyUserId,
          status: 'PENDING',
          // Ensure it's not a like on the same request we're currently processing
          requestId: { not: params.requestId },
          // Check that the request for this other match belongs to the current user
          request: {
            userId: session.user.id
          }
        }
      });

      if (mutualLikeMatch) {
        // Instant Match!
        const [confirmedMatch] = await prisma.$transaction([
          prisma.stagMatch.update({
            where: { id: mutualLikeMatch.id },
            data: { 
              status: 'MATCHED',
              matchedAt: new Date()
            },
          }),
          // Deactivate both users' requests
          prisma.stagRequest.updateMany({
            where: {
              OR: [
                { id: params.requestId }, // The request the user just liked
                { id: mutualLikeMatch.requestId } // The request the other user liked
              ]
            },
            data: { isActive: false },
          }),
        ]);

        return NextResponse.json({ success: true, match: true, confirmedMatch });
      } else {
        // No mutual like, so just create a new pending match (a "like")
        // Check for existing match to prevent unique constraint violation
        const existingLike = await prisma.stagMatch.findFirst({
          where: {
            OR: [
              // Check if user already liked this request as girl
              {
                requestId: params.requestId,
                girlUserId: session.user.id
              },
              // Check if user already liked this request as boy
              {
                requestId: params.requestId,
                boyUserId: session.user.id
              }
            ]
          }
        });

        if (existingLike) {
          return NextResponse.json({ error: "You have already liked this request" }, { status: 400 });
        }

        const pendingMatch = await prisma.stagMatch.create({
          data: {
            requestId: params.requestId,
            girlUserId,
            boyUserId,
            status: 'PENDING'
          }
        });

        return NextResponse.json({ success: true, match: false, message: "Like sent successfully." });
      }
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  } catch (error) {
    console.error("Error processing stag request action:", error)
    
    // Handle specific Prisma unique constraint violation
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      console.warn("Unique constraint violation - duplicate match attempt")
      return NextResponse.json({ 
        error: "You have already liked this request" 
      }, { status: 400 })
    }
    
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
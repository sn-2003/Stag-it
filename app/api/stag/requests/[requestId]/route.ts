import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { prisma } from "@/lib/prisma"

export async function DELETE(
  request: NextRequest,
  { params }: { params: { requestId: string } }
) {
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Verify ownership
    const stagRequest = await prisma.stagRequest.findFirst({
      where: {
        id: params.requestId,
        userId: user.id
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

    // Return updated list of user's requests so clients can re-sync immediately
    const requests = await prisma.stagRequest.findMany({
      where: { userId: user.id },
      include: {
        user: {
          select: {
            preferences: {
              select: {
                preferredMusicGenres: true,
                preferredEventTypes: true
              }
            }
          }
        },
        preferredClub: {
          select: {
            id: true,
            name: true,
            location: true
          }
        },
        matches: {
          where: { status: 'MATCHED' },
          include: {
            girl: {
              select: {
                id: true,
                name: true,
                image: true
              }
            }
          }
        },
        _count: {
          select: {
            matches: {
              where: { status: 'PENDING' }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    const transformedRequests = requests.map((request) => ({
      ...request,
      preferences: request.user?.preferences || null
    }))

    return NextResponse.json({ success: true, requests: transformedRequests })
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
    const currentUser = await getCurrentUser(request)
    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { action } = await request.json()

    if (action === "accept") {
      // Get the request details
      const stagRequest = await prisma.stagRequest.findUnique({
        where: { id: params.requestId },
        include: {
          user: {
            select: { id: true, gender: true }
          }
        }
      })

      if (!currentUser || !stagRequest || !stagRequest.isActive || stagRequest.expiresAt < new Date()) {
        return NextResponse.json({ error: "Request not found or expired" }, { status: 404 })
      }

      // Prevent accepting own request
      if (stagRequest.userId === currentUser.id) {
        return NextResponse.json({ error: "Cannot accept your own request" }, { status: 400 })
      }

      // Determine match roles based on genders
      const isRequesterMale = stagRequest.user.gender === 'MALE'
      const isCurrentUserMale = currentUser.gender === 'MALE'
      
      let girlUserId: string, boyUserId: string
      
      if (isRequesterMale && !isCurrentUserMale) {
        // Traditional case: male requester, female accepter
        girlUserId = currentUser.id
        boyUserId = stagRequest.userId
      } else if (!isRequesterMale && isCurrentUserMale) {
        // Reverse case: female requester, male accepter
        girlUserId = stagRequest.userId
        boyUserId = currentUser.id
      } else {
        // Same gender matching not supported
        return NextResponse.json({ error: "Invalid match configuration" }, { status: 400 })
      }

      // Check for mutual like: does a pending match from the other user already exist?
      // Look for an existing pending like where the other user (the
      // requester) previously liked a request that belongs to the
      // current user. We also require that the referenced request is
      // still active and not expired to avoid matching on stale likes.
      const mutualLikeMatch = await prisma.stagMatch.findFirst({
        where: {
          girlUserId,
          boyUserId,
          status: 'PENDING',
          // Ensure it's not a like on the same request we're currently processing
          requestId: { not: params.requestId },
          // The other pending like must target a request owned by the
          // current user and that request must still be active.
          request: {
            userId: currentUser.id,
            isActive: true,
            expiresAt: { gt: new Date() }
          }
        }
      });

      if (mutualLikeMatch) {
        // Instant Match!
        // Update the pending match to MATCHED. We intentionally DO NOT deactivate
        // the related stag requests here — requests should remain active after a match.
        const confirmedMatch = await prisma.stagMatch.update({
          where: { id: mutualLikeMatch.id },
          data: {
            status: 'MATCHED',
            matchedAt: new Date(),
          },
        });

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
                girlUserId: currentUser.id
              },
              // Check if user already liked this request as boy
              {
                requestId: params.requestId,
                boyUserId: currentUser.id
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

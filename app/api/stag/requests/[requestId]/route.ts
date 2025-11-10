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

    if (action === "pass") {
      // Record a pass (reject) by the current user on this stag request
      // Prevent passing your own request
      const stagRequest = await prisma.stagRequest.findUnique({ where: { id: params.requestId } })
      if (!stagRequest) {
        return NextResponse.json({ error: "Request not found" }, { status: 404 })
      }
      if (stagRequest.userId === currentUser.id) {
        return NextResponse.json({ error: "Cannot pass your own request" }, { status: 400 })
      }

      // Create pass if not exists
      const existingPass = await prisma.stagPass.findFirst({
        where: { userId: currentUser.id, requestId: params.requestId }
      })
      if (!existingPass) {
        await prisma.stagPass.create({ data: { userId: currentUser.id, requestId: params.requestId } })
      }

      return NextResponse.json({ success: true })
    }

    if (action === "undo-pass") {
      // Remove a previously-recorded pass
      const existingPass = await prisma.stagPass.findFirst({
        where: { userId: currentUser.id, requestId: params.requestId }
      })
      if (!existingPass) {
        return NextResponse.json({ success: true, undone: false })
      }
      await prisma.stagPass.delete({ where: { id: existingPass.id } })
      return NextResponse.json({ success: true, undone: true })
    }

  if (action === "accept" || action === "compliment") {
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

  // Perform mutual-like detection and update/create atomically to
      // avoid race conditions where two users like each other simultaneously.
  const body = await request.json()
  const txResult = await prisma.$transaction(async (tx: any) => {
        // Find the current user's active request inside the transaction
        const currentUserActiveRequest = await tx.stagRequest.findFirst({
          where: {
            userId: currentUser.id,
            isActive: true,
            expiresAt: { gt: new Date() }
          }
        })

        if (currentUserActiveRequest) {
          // Look for a pending match by the other user that references the
          // current user's active request only.
          const mutualLikeMatch = await tx.stagMatch.findFirst({
            where: {
              girlUserId,
              boyUserId,
              status: 'PENDING',
              requestId: currentUserActiveRequest.id,
              request: {
                userId: currentUser.id,
                isActive: true,
                expiresAt: { gt: new Date() }
              }
            }
          })

          if (mutualLikeMatch) {
            const confirmedMatch = await tx.stagMatch.update({
              where: { id: mutualLikeMatch.id },
              data: { status: 'MATCHED', matchedAt: new Date() }
            })
            return { type: 'matched', confirmedMatch }
          }
        }

        // No mutual match found — create a pending like atomically, but
        // first check for an existing like to avoid unique constraint errors.
        const existingLike = await tx.stagMatch.findFirst({
          where: {
            OR: [
              { requestId: params.requestId, girlUserId: currentUser.id },
              { requestId: params.requestId, boyUserId: currentUser.id }
            ]
          }
        })

        if (existingLike) {
          return { type: 'duplicate' }
        }

        const pendingMatch = await tx.stagMatch.create({
          data: {
            requestId: params.requestId,
            girlUserId,
            boyUserId,
            status: 'PENDING'
          }
        })

        return { type: 'pending', pendingMatch }
      })

        // If this was a compliment action, persist the compliment and
        // create a system chat message if an immediate match was formed.
        if (action === 'compliment') {
          const label = body.label || ''
          try {
            if (txResult.type === 'matched') {
              // Persist compliment linked to the confirmed match
              await prisma.compliment.create({
                data: {
                  fromUserId: currentUser.id,
                  toUserId: stagRequest.userId,
                  likeId: txResult.confirmedMatch.id,
                  label,
                }
              })

              // Create a system chat message using sender initials only
              try {
                const senderName = currentUser.name || ''
                const initials = senderName
                  ? (senderName
                      .split(/\s+/)
                      .filter(Boolean)
                      .map((p: string) => (p && p[0] ? p[0].toUpperCase() : ''))
                      .slice(0, 2)
                      .join(''))
                  : 'Someone'

                const messageText = `${initials} sent a compliment: ${label}`
                await prisma.stagChat.create({
                  data: {
                    matchId: txResult.confirmedMatch.id,
                    senderId: currentUser.id,
                    message: messageText,
                    messageType: 'SYSTEM'
                  }
                })
              } catch (e) {
                console.warn('Failed to create stag compliment chat message:', e)
              }
            } else if (txResult.type === 'pending') {
              // Persist compliment linked to the pending match record
              await prisma.compliment.create({
                data: {
                  fromUserId: currentUser.id,
                  toUserId: stagRequest.userId,
                  likeId: txResult.pendingMatch.id,
                  label,
                }
              })
            }
          } catch (e) {
            console.warn('Failed to create compliment record for stag flow:', e)
          }
        }

        if (txResult.type === 'matched') {
          return NextResponse.json({ success: true, match: true, confirmedMatch: txResult.confirmedMatch })
        }

      if (txResult.type === 'duplicate') {
        return NextResponse.json({ error: "You have already liked this request" }, { status: 400 })
      }

      return NextResponse.json({ success: true, match: false, message: "Like sent successfully." })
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

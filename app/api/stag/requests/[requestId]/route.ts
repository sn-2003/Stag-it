import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { prisma } from "@/lib/prisma"
import { getUserEntitlements } from "@/lib/entitlements"

export async function DELETE(
  request: NextRequest,
  { params }: { params: { requestId: string } }
) {
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Normalize param name (some environments return different casing)
    const requestId = (params as any)?.requestId || (params as any)?.requestid || (params as any)?.requestID || (params as any)?.id

    // Log params to help debug HTML 404 vs API JSON responses
    console.debug('[api/stag/requests/[requestid]] params:', params, 'resolved requestId:', requestId)

    if (!requestId) {
      return NextResponse.json({ error: "Missing request id" }, { status: 400 })
    }

    // Verify ownership
    const stagRequest = await prisma.stagRequest.findFirst({
      where: {
        id: requestId,
        userId: user.id
      }
    })

    if (!stagRequest) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 })
    }

    // Delete the request
    await prisma.stagRequest.update({
      where: { id: requestId },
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

  const body = await request.json()
  const { action } = body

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
      // Remove a previously-recorded pass with backtrack quota enforcement
      try {
        const ent = await getUserEntitlements(currentUser.id)
        const txResult = await prisma.$transaction(async (tx: any) => {
          const me = await tx.user.findUnique({ where: { id: currentUser.id }, select: { backtracksUsed: true, backtracksPeriodStart: true } })
          const now = new Date()
          const MONTH_MS = 30 * 24 * 60 * 60 * 1000

          if (!me?.backtracksPeriodStart || (me.backtracksPeriodStart.getTime() + MONTH_MS) <= now.getTime()) {
            await tx.user.update({ where: { id: currentUser.id }, data: { backtracksUsed: 0, backtracksPeriodStart: now } })
            // @ts-ignore
            me.backtracksUsed = 0
            // @ts-ignore
            me.backtracksPeriodStart = now
          }

          if (!ent.unlimitedBacktracks && (me?.backtracksUsed || 0) >= 2) {
            throw new Error('BACKTRACK_COOLDOWN')
          }

          const existingPass = await tx.stagPass.findFirst({ where: { userId: currentUser.id, requestId: params.requestId } })
          if (!existingPass) {
            return { undone: false }
          }

          await tx.stagPass.delete({ where: { id: existingPass.id } })

          if (!ent.unlimitedBacktracks) {
            const newCount = (me?.backtracksUsed || 0) + 1
            await tx.user.update({ where: { id: currentUser.id }, data: { backtracksUsed: newCount } })
          }

          return { undone: true }
        })

        return NextResponse.json({ success: true, undone: !!txResult.undone })
      } catch (e: any) {
        if (e && e.message === 'BACKTRACK_COOLDOWN') {
          const me = await prisma.user.findUnique({ where: { id: currentUser.id }, select: { backtracksPeriodStart: true } })
          const cooldownUntil = me?.backtracksPeriodStart ? new Date(me.backtracksPeriodStart.getTime() + 30 * 24 * 60 * 60 * 1000) : null
          return NextResponse.json({ success: false, error: 'Backtrack limit reached', message: 'You have used your backtracks for this period. Try again after the cooldown.', cooldownUntil }, { status: 429 })
        }
        throw e
      }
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
  let txResult
  try {
    const ent = await getUserEntitlements(currentUser.id)
    txResult = await prisma.$transaction(async (tx: any) => {
        // Re-check like quota and counts inside the transaction to
        // prevent races that could allow bypassing the 30/24h quota.
        let me = await tx.user.findUnique({ where: { id: currentUser.id }, select: { likesUsed: true, likesCooldownUntil: true, complimentsFreeUsed: true, complimentsWeeklyUsed: true, complimentsWeekStart: true } })
        const now = new Date()
        // If cooldown existed but expired, reset counts and clear cooldown
        if (!ent.unlimitedLikes && me?.likesCooldownUntil && me.likesCooldownUntil <= now) {
          await tx.user.update({ where: { id: currentUser.id }, data: { likesUsed: 0, likesCooldownUntil: null } })
          me = { likesUsed: 0, likesCooldownUntil: null }
        }
        if (!ent.unlimitedLikes && me?.likesCooldownUntil && me.likesCooldownUntil > now) {
          throw new Error('COOLDOWN')
        }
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

            // Consume one like for this user (they just liked back) unless unlimited.
            if (!ent.unlimitedLikes) {
              const prev = me?.likesUsed || 0
              const newCount = prev + 1
              const updateData: any = { likesUsed: newCount }
              if (newCount >= 30) {
                updateData.likesCooldownUntil = new Date(Date.now() + 24 * 60 * 60 * 1000)
              }
              await tx.user.update({ where: { id: currentUser.id }, data: updateData })
            }

            // If this was a compliment, persist the compliment and consume one free compliment
            if (action === 'compliment') {
              const used = me?.complimentsFreeUsed || 0
              if (used >= 4) {
                // Pro weekly bonus
                const WEEK_MS = 7 * 24 * 60 * 60 * 1000
                let weeklyUsed = me?.complimentsWeeklyUsed || 0
                let weekStart = me?.complimentsWeekStart || null
                const nowMs = now.getTime()
                if (!weekStart || (new Date(weekStart).getTime() + WEEK_MS) <= nowMs) {
                  weeklyUsed = 0
                  weekStart = now
                  await tx.user.update({ where: { id: currentUser.id }, data: { complimentsWeeklyUsed: 0, complimentsWeekStart: now } })
                }
                if (!ent.extraWeeklyCompliments || weeklyUsed >= ent.extraWeeklyCompliments) {
                  throw new Error('COMPLIMENT_LIMIT')
                }
                await tx.user.update({ where: { id: currentUser.id }, data: { complimentsWeeklyUsed: weeklyUsed + 1, complimentsWeekStart: weekStart } })
              } else {
                await tx.user.update({ where: { id: currentUser.id }, data: { complimentsFreeUsed: used + 1 } })
              }

              try {
                await tx.compliment.create({
                  data: {
                    fromUserId: currentUser.id,
                    toUserId: stagRequest.userId,
                    likeId: confirmedMatch.id,
                    label: body.label || '',
                  }
                })
              } catch (e) {
                console.warn('Failed to create compliment for matched stag match inside transaction:', e)
              }
            }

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

        // Increment the user's like usage since we created a pending like unless unlimited
        if (!ent.unlimitedLikes) {
          const prev2 = me?.likesUsed || 0
          const newCount2 = prev2 + 1
          const updateData2: any = { likesUsed: newCount2 }
          if (newCount2 >= 30) {
            updateData2.likesCooldownUntil = new Date(Date.now() + 24 * 60 * 60 * 1000)
          }
          await tx.user.update({ where: { id: currentUser.id }, data: updateData2 })
        }

        // If this action is a compliment, ensure the user has free compliments left
        if (action === 'compliment') {
          const used = me?.complimentsFreeUsed || 0
          if (used >= 4) {
            // Pro weekly bonus
            const WEEK_MS = 7 * 24 * 60 * 60 * 1000
            let weeklyUsed = me?.complimentsWeeklyUsed || 0
            let weekStart = me?.complimentsWeekStart || null
            const nowMs = now.getTime()
            if (!weekStart || (new Date(weekStart).getTime() + WEEK_MS) <= nowMs) {
              weeklyUsed = 0
              weekStart = now
              await tx.user.update({ where: { id: currentUser.id }, data: { complimentsWeeklyUsed: 0, complimentsWeekStart: now } })
            }
            if (!ent.extraWeeklyCompliments || weeklyUsed >= ent.extraWeeklyCompliments) {
              throw new Error('COMPLIMENT_LIMIT')
            }
            await tx.user.update({ where: { id: currentUser.id }, data: { complimentsWeeklyUsed: weeklyUsed + 1, complimentsWeekStart: weekStart } })
          } else {
            await tx.user.update({ where: { id: currentUser.id }, data: { complimentsFreeUsed: used + 1 } })
          }

          try {
            await tx.compliment.create({
              data: {
                fromUserId: currentUser.id,
                toUserId: stagRequest.userId,
                likeId: pendingMatch.id,
                label: body.label || '',
              }
            })
          } catch (e) {
            console.warn('Failed to create compliment for pending stag match:', e)
          }
        }

        return { type: 'pending', pendingMatch }
      })
  } catch (e: any) {
    if (e && e.message === 'COOLDOWN') {
      const me = await prisma.user.findUnique({ where: { id: currentUser.id }, select: { likesCooldownUntil: true } })
      return NextResponse.json({ success: false, error: 'Like limit reached', message: 'You have reached your daily like limit. Try again after the cooldown.', cooldownUntil: me?.likesCooldownUntil }, { status: 429 })
    }

    if (e && e.message === 'COMPLIMENT_LIMIT') {
      // Inform client that free compliments are exhausted
      return NextResponse.json({ success: false, error: 'Compliment limit reached', message: 'You have used your 4 free compliments. Upgrade to send more compliments.' }, { status: 402 })
    }

    throw e
  }

        // If this was a compliment action and an immediate match was formed,
        // create only the system chat message here. The compliment record and
        // free-compliment counter were already handled inside the transaction.
        if (action === 'compliment' && txResult.type === 'matched') {
          const label = body.label || ''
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

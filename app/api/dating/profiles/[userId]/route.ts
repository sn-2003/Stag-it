import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { prisma } from "@/lib/prisma"
import { getUserEntitlements } from "@/lib/entitlements"

export async function PATCH(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const currentUser = await getCurrentUser(request)
    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { action } = body // "like", "pass", "undo-pass" or "compliment"

    if (action !== "like" && action !== "pass" && action !== "undo-pass" && action !== "compliment") {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 })
    }

    const likedUserId = params.userId

    if (currentUser.id === likedUserId) {
      return NextResponse.json({ error: "Cannot like yourself" }, { status: 400 })
    }

    // Check if user exists
    const likedUser = await prisma.user.findUnique({
      where: { id: likedUserId }
    })

    if (!likedUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // For undo-pass we will remove an existing pass record (isLike = false)
    if (action === "undo-pass") {
      try {
        const ent = await getUserEntitlements(currentUser.id)
        const txResult = await prisma.$transaction(async (tx: any) => {
          const me = await tx.user.findUnique({ where: { id: currentUser.id }, select: { backtracksUsed: true, backtracksPeriodStart: true } })
          const now = new Date()
          const MONTH_MS = 30 * 24 * 60 * 60 * 1000

          // If no period start or period expired, initialize/reset period
          if (!me?.backtracksPeriodStart || (me.backtracksPeriodStart.getTime() + MONTH_MS) <= now.getTime()) {
            // Reset counter and set new period start
            await tx.user.update({ where: { id: currentUser.id }, data: { backtracksUsed: 0, backtracksPeriodStart: now } })
            // reflect reset in local me
            // @ts-ignore
            me.backtracksUsed = 0
            // @ts-ignore
            me.backtracksPeriodStart = now
          }

          if (!ent.unlimitedBacktracks && (me?.backtracksUsed || 0) >= 2) {
            // signal cooldown
            throw new Error('BACKTRACK_COOLDOWN')
          }

          // Find the existing pass and delete it
          const existingPass = await tx.datingLike.findFirst({
            where: {
              userId: currentUser.id,
              likedUserId: likedUserId,
              isLike: false,
            }
          })

          if (!existingPass) {
            return { undone: false }
          }

          await tx.datingLike.delete({ where: { id: existingPass.id } })

          // Consume one backtrack unless unlimited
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

    // Check if already liked/passed
    const existingLike = await prisma.datingLike.findFirst({
      where: {
        userId: currentUser.id,
        likedUserId: likedUserId
      }
    })

    if (existingLike && action !== "compliment") {
      return NextResponse.json({ 
        success: true, 
        message: "Already processed this user",
        match: existingLike.isMatch
      })
    }

    if (action === "like" || action === "compliment") {
      // Enforce like quota: allow up to 30 likes, and when the 30th like is used
      // start a 24h cooldown during which likes are blocked.
      // keep a reference to the like record for later steps
      let like: any = existingLike
      try {
        const ent = await getUserEntitlements(currentUser.id)
        const txResult = await prisma.$transaction(async (tx: any) => {
          // Re-check cooldown and counts inside the transaction
            let me = await tx.user.findUnique({ where: { id: currentUser.id }, select: { likesUsed: true, likesCooldownUntil: true, complimentsFreeUsed: true, complimentsWeeklyUsed: true, complimentsWeekStart: true } })
            const now = new Date()
            // If a cooldown exists but has expired, reset counts and clear cooldown
            if (!ent.unlimitedLikes && me?.likesCooldownUntil && me.likesCooldownUntil <= now) {
              await tx.user.update({ where: { id: currentUser.id }, data: { likesUsed: 0, likesCooldownUntil: null } })
              me = { likesUsed: 0, likesCooldownUntil: null }
            }
            if (!ent.unlimitedLikes && me?.likesCooldownUntil && me.likesCooldownUntil > now) {
              // Signal cooldown
              throw new Error('COOLDOWN')
            }

          // Re-read existingLike inside transaction to avoid races
          let like = await tx.datingLike.findFirst({ where: { userId: currentUser.id, likedUserId } })
          let incrementLikeCount = false
          if (!like) {
            try {
              like = await tx.datingLike.create({ data: { userId: currentUser.id, likedUserId, isLike: true } })
              incrementLikeCount = true
            } catch (e: any) {
              // Handle race where another transaction created the like between our findFirst and create
              if (e && e.code === 'P2002') {
                // Re-read the like and, if it exists but was a pass, convert to a like
                like = await tx.datingLike.findFirst({ where: { userId: currentUser.id, likedUserId } })
                if (like && !like.isLike) {
                  like = await tx.datingLike.update({ where: { id: like.id }, data: { isLike: true } })
                  incrementLikeCount = true
                }
                // If like exists and is already isLike=true, no increment needed
              } else {
                throw e
              }
            }
          } else if (!like.isLike) {
            like = await tx.datingLike.update({ where: { id: like.id }, data: { isLike: true } })
            incrementLikeCount = true
          }

          if (!ent.unlimitedLikes && incrementLikeCount) {
            const prev = me?.likesUsed || 0
            const newCount = prev + 1
            const updateData: any = { likesUsed: newCount }
            if (newCount >= 30) {
              updateData.likesCooldownUntil = new Date(Date.now() + 24 * 60 * 60 * 1000)
            }
            await tx.user.update({ where: { id: currentUser.id }, data: updateData })
          }

          // If this action is a compliment, ensure the user has free compliments left
          if (action === 'compliment') {
            const used = me?.complimentsFreeUsed || 0
            if (used >= 4) {
              // For Pro: allow extra weekly compliments
              const WEEK_MS = 7 * 24 * 60 * 60 * 1000
              let weeklyUsed = me?.complimentsWeeklyUsed || 0
              let weekStart = me?.complimentsWeekStart || null
              const nowMs = now.getTime()
              if (!weekStart || (new Date(weekStart).getTime() + WEEK_MS) <= nowMs) {
                // reset window
                weeklyUsed = 0
                weekStart = now
                await tx.user.update({ where: { id: currentUser.id }, data: { complimentsWeeklyUsed: 0, complimentsWeekStart: now } })
              }
              const ent = await getUserEntitlements(currentUser.id)
              if (!ent.extraWeeklyCompliments || weeklyUsed >= ent.extraWeeklyCompliments) {
                // signal that free + weekly bonus exhausted
                throw new Error('COMPLIMENT_LIMIT')
              }
              // Consume one weekly Pro compliment
              await tx.user.update({ where: { id: currentUser.id }, data: { complimentsWeeklyUsed: weeklyUsed + 1, complimentsWeekStart: weekStart } })
            } else {
              // Consume one free compliment
              await tx.user.update({ where: { id: currentUser.id }, data: { complimentsFreeUsed: used + 1 } })
            }

            // Re-read like to ensure we have the id to attach
            const finalLike = like
            try {
              await tx.compliment.create({
                data: {
                  fromUserId: currentUser.id,
                  toUserId: likedUserId,
                  likeId: finalLike.id,
                  label: body.label || "",
                }
              })
            } catch (e) {
              // If compliment write fails for any reason, continue without blocking the like
              console.warn('Failed to create compliment in transaction:', e)
            }
          }

          return { like }
        })

        like = txResult.like
      } catch (e: any) {
        if (e && e.message === 'COOLDOWN') {
          // Return a 429 Too Many Requests with cooldown info and user-facing message
          const me = await prisma.user.findUnique({ where: { id: currentUser.id }, select: { likesCooldownUntil: true } })
          return NextResponse.json({ success: false, error: 'Like limit reached', message: 'You have reached your daily like limit. Try again after the cooldown.', cooldownUntil: me?.likesCooldownUntil }, { status: 429 })
        }

        if (e && e.message === 'COMPLIMENT_LIMIT') {
          return NextResponse.json({ success: false, error: 'Compliment limit reached', message: 'You have used your 4 free compliments. Upgrade to send more compliments.' }, { status: 402 })
        }

        throw e
      }

      // If this is a compliment action, persist the compliment text
      if (action === "compliment") {
        const { label } = body
        try {
          await prisma.compliment.create({
            data: {
              fromUserId: currentUser.id,
              toUserId: likedUserId,
              likeId: like.id,
              label: label || "",
            }
          })
        } catch (e) {
          console.warn("Failed to create compliment record:", e)
        }
      }

      // Check if the other user has also liked this user (mutual like = match)
      const mutualLike = await prisma.datingLike.findFirst({
        where: {
          userId: likedUserId,
          likedUserId: currentUser.id,
          isLike: true
        }
      })

      if (mutualLike && mutualLike.isLike) {
        // Create match
        const match = await prisma.datingMatch.create({
          data: {
            user1Id: currentUser.id < likedUserId ? currentUser.id : likedUserId,
            user2Id: currentUser.id < likedUserId ? likedUserId : currentUser.id,
            status: 'MATCHED',
            matchedAt: new Date(),
          }
        })

        // Update both like records to mark them as matches
        await Promise.all([
          prisma.datingLike.update({
            where: { id: like.id },
            data: { isMatch: true, matchId: match.id }
          }),
          prisma.datingLike.update({
            where: { id: mutualLike.id },
            data: { isMatch: true, matchId: match.id }
          })
        ])

        // If this was a compliment, add a system chat message describing it
        if (action === "compliment") {
          try {
            // Use sender initials only to preserve privacy in chat system messages
            const senderName = currentUser.name || ''
            const initials = senderName
              ? (senderName
                  .split(/\s+/)
                  .filter(Boolean)
                  .map((p: string) => (p && p[0] ? p[0].toUpperCase() : ''))
                  .slice(0, 2)
                  .join(''))
              : 'Someone'

            const messageText = `${initials} sent a compliment: ${body.label || ''}`
            await prisma.datingChat.create({
              data: {
                matchId: match.id,
                senderId: currentUser.id,
                message: messageText,
                messageType: 'SYSTEM',
              }
            })
          } catch (e) {
            console.warn("Failed to create compliment chat message:", e)
          }
        }

        return NextResponse.json({ 
          success: true, 
          match: true,
          matchId: match.id
        })
      }

      return NextResponse.json({ 
        success: true, 
        match: false
      })
    } else if (action === "pass") {
      // Create pass record (like with isLike = false)
      await prisma.datingLike.create({
        data: {
          userId: currentUser.id,
          likedUserId: likedUserId,
          isLike: false,
        }
      })

      return NextResponse.json({ 
        success: true,
        match: false
      })
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  } catch (error: any) {
    console.error("Error processing like/pass:", error)
    if (error.code === 'P2002') {
      return NextResponse.json({ 
        error: "Already processed this user" 
      }, { status: 409 })
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}


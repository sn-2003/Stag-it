import { prisma } from "@/lib/prisma"

export type Entitlements = {
  plan: "FREE" | "STAG_BOOST" | "STAG_PRO"
  unlimitedLikes: boolean
  unlimitedBacktracks: boolean
  canSeeDatingLikes: boolean
  // Whether the user receives priority placement for their likes (STAG_PRO)
  priorityLikes: boolean
  extraMonthlyStagRequests: number | "unlimited"
  extraWeeklyCompliments: number
  boostProfile: boolean
}

export async function getUserEntitlements(userId: string): Promise<Entitlements> {
  const now = new Date()
  
  // Debug: Check all subscriptions for this user
  const allSubs = await prisma.subscription.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" }
  })
  
  if (allSubs.length > 0) {
    console.log(`[getUserEntitlements] Found ${allSubs.length} subscription(s) for user ${userId}:`, 
      allSubs.map(s => ({
        id: s.id,
        plan: s.plan,
        status: s.status,
        expiresAt: s.expiresAt,
        startedAt: s.startedAt,
        isExpired: s.expiresAt ? s.expiresAt <= now : false
      }))
    )
  }
  
  const sub = await prisma.subscription.findFirst({
    where: {
      userId,
      status: "ACTIVE",
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: now } }
      ]
    },
    orderBy: { createdAt: "desc" }
  })

  if (!sub) {
    console.log(`[getUserEntitlements] No active subscription found for user ${userId}. Returning FREE plan.`)
    return {
      plan: "FREE",
      unlimitedLikes: false,
      unlimitedBacktracks: false,
      canSeeDatingLikes: false,
      priorityLikes: false,
      extraMonthlyStagRequests: 0,
      extraWeeklyCompliments: 0,
      boostProfile: false,
    }
  }
  
  console.log(`[getUserEntitlements] Found active subscription for user ${userId}:`, {
    plan: sub.plan,
    status: sub.status,
    expiresAt: sub.expiresAt,
    startedAt: sub.startedAt
  })

  if (sub.plan === "STAG_BOOST") {
    return {
      plan: "STAG_BOOST",
      unlimitedLikes: true,
      unlimitedBacktracks: true,
      canSeeDatingLikes: true,
      priorityLikes: false,
      extraMonthlyStagRequests: 2,
      extraWeeklyCompliments: 0,
      boostProfile: false,
    }
  }

  // STAG_PRO
  return {
    plan: "STAG_PRO",
    unlimitedLikes: true,
    unlimitedBacktracks: true,
    canSeeDatingLikes: true,
    priorityLikes: true,
    extraMonthlyStagRequests: "unlimited",
    extraWeeklyCompliments: 2,
    boostProfile: true,
  }
}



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
  const sub = await prisma.subscription.findFirst({
    where: {
      userId,
      status: "ACTIVE",
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: new Date() } }
      ]
    },
    orderBy: { createdAt: "desc" }
  })

  if (!sub) {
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



import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-helper";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Find the user's active request
    const activeRequest = await prisma.stagRequest.findFirst({
      where: {
        userId: user.id,
        isActive: true,
      },
    });

    if (!activeRequest) {
      return NextResponse.json({ success: true, likes: [] });
    }

    // Find all pending matches for that request
    const pendingMatches = await prisma.stagMatch.findMany({
      where: {
        requestId: activeRequest.id,
        status: 'PENDING',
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
            photos: { orderBy: { order: 'asc' } },
          },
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
            photos: { orderBy: { order: 'asc' } },
          },
        },
        request: {
          include: {
            preferredClub: true,
            preferredEvent: true,
          },
        },
      },
    });

    // Attach any compliments linked to these pending matches (by likeId)
    try {
      const matchIds = pendingMatches.map((m: any) => m.id).filter(Boolean)
      if (matchIds.length > 0) {
        const compliments = await prisma.compliment.findMany({
          where: { likeId: { in: matchIds } },
          orderBy: { createdAt: 'desc' }
        })

        const byLikeId = new Map<string, any>()
        for (const c of compliments) byLikeId.set(c.likeId as string, c)

        for (const m of pendingMatches) {
          ;(m as any).compliment = byLikeId.get((m as any).id) || null
        }
      }

      // Compute likerId for each pending match (the user who liked the request)
      const likerIds = pendingMatches.map((m: any) => {
        // The liker is the participant who is NOT the owner of the request
        const ownerId = m.request?.userId || null
        const girlId = m.girl?.id
        const boyId = m.boy?.id
        if (ownerId && girlId && girlId !== ownerId) return girlId
        if (ownerId && boyId && boyId !== ownerId) return boyId
        // Fallback: prefer girl then boy
        return girlId || boyId || null
      }).filter(Boolean) as string[]

      // Find which likers are STAG_PRO
      let proLikerIds = new Set<string>()
      if (likerIds.length > 0) {
        const now = new Date()
        const subs = await prisma.subscription.findMany({
          where: {
            userId: { in: likerIds },
            plan: 'STAG_PRO',
            status: 'ACTIVE',
            OR: [ { expiresAt: null }, { expiresAt: { gt: now } } ]
          },
          select: { userId: true }
        })
        for (const s of subs) proLikerIds.add(s.userId)
      }

      // Partition pendingMatches into STAG_PRO likes first (sorted by createdAt desc), then normal likes
      // Annotate matches with isProLike for client-side use
      for (const m of pendingMatches) {
        const ownerId = m.request?.userId || null
        const likerId = (m.girl?.id && m.girl?.id !== ownerId) ? m.girl.id : (m.boy?.id && m.boy?.id !== ownerId) ? m.boy.id : null
        ;(m as any).isProLike = Boolean(likerId && proLikerIds.has(likerId))
      }

      const proMatches = pendingMatches.filter((m: any) => m.isProLike).sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

      const normalMatches = pendingMatches.filter((m: any) => !m.isProLike).sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

      const sorted = [...proMatches, ...normalMatches]

      return NextResponse.json({ success: true, likes: sorted })
    } catch (e) {
      console.warn('Failed to attach compliments to stag pending matches or compute boosts:', e)
      return NextResponse.json({ success: true, likes: pendingMatches });
    }
  } catch (error) {
    console.error("Error fetching likes:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

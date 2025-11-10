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
    } catch (e) {
      console.warn('Failed to attach compliments to stag pending matches:', e)
    }

    return NextResponse.json({ success: true, likes: pendingMatches });
  } catch (error) {
    console.error("Error fetching likes:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

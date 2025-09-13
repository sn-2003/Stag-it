import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Find the user's active request
    const activeRequest = await prisma.stagRequest.findFirst({
      where: {
        userId: session.user.id,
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

    return NextResponse.json({ success: true, likes: pendingMatches });
  } catch (error) {
    console.error("Error fetching likes:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

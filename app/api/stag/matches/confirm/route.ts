import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { matchId } = await request.json();

    if (!matchId) {
      return NextResponse.json({ error: "Match ID is required" }, { status: 400 });
    }

    // Find the pending match
    const pendingMatch = await prisma.stagMatch.findFirst({
      where: {
        id: matchId,
        status: 'PENDING',
      },
      include: {
        request: true,
      },
    });

    if (!pendingMatch) {
      return NextResponse.json({ error: "Pending match not found" }, { status: 404 });
    }

    // Verify that the current user is the original requester
    if (pendingMatch.request.userId !== session.user.id) {
      return NextResponse.json({ error: "You are not authorized to confirm this match" }, { status: 403 });
    }

    // Update the match status to 'MATCHED'
    const confirmedMatch = await prisma.stagMatch.update({
      where: { id: matchId },
      data: { status: 'MATCHED' },
    });

    // Deactivate the original request
    await prisma.stagRequest.update({
      where: { id: pendingMatch.requestId },
      data: { isActive: false },
    });

    return NextResponse.json({ success: true, match: confirmedMatch });
  } catch (error) {
    console.error("Error confirming match:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

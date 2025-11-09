import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-helper";
import { prisma } from "@/lib/prisma";
import { createMatchConfirmedNotification } from "@/lib/notifications";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { matchId } = await request.json();

    if (!matchId) {
      return NextResponse.json({ error: "Match ID is required" }, { status: 400 });
    }

    // Find the pending match with user details
    const pendingMatch = await prisma.stagMatch.findFirst({
      where: {
        id: matchId,
        status: 'PENDING',
      },
      include: {
        request: {
          include: {
            user: true,
            preferredClub: true
          }
        },
        girl: true,
        boy: true
      },
    });

    if (!pendingMatch) {
      return NextResponse.json({ error: "Pending match not found" }, { status: 404 });
    }

    // Verify that the current user is the original requester
    if (pendingMatch.request.userId !== user.id) {
      return NextResponse.json({ error: "You are not authorized to confirm this match" }, { status: 403 });
    }

    // Update the match status to 'MATCHED'
    const confirmedMatch = await prisma.stagMatch.update({
      where: { id: matchId },
      data: { status: 'MATCHED' },
    });

    // NOTE: Do NOT deactivate the original stag request on match
    // confirmation. Requests should remain active until the owner
    // explicitly deletes them or they expire. This preserves the
    // ability for owners to match with multiple users while a
    // request is active.

    // Create match confirmation notifications for both users
    try {
      // Notification for the requester (original user)
      const matchedUserName = pendingMatch.request.userId === pendingMatch.girlUserId 
        ? pendingMatch.boy.name 
        : pendingMatch.girl.name
      
      await createMatchConfirmedNotification(
        pendingMatch.request.userId,
        matchedUserName || 'Match',
        'Stag Matching'
      )
      
      // Notification for the matched user
      const matchedUserId = pendingMatch.request.userId === pendingMatch.girlUserId 
        ? pendingMatch.boyUserId 
        : pendingMatch.girlUserId
      const requesterName = pendingMatch.request.user.name || 'User'
      
      await createMatchConfirmedNotification(
        matchedUserId,
        requesterName,
        'Stag Matching'
      )
    } catch (notificationError) {
      console.error("Failed to create match confirmation notifications:", notificationError)
      // Don't fail the match confirmation if notifications fail
    }

    return NextResponse.json({ success: true, match: confirmedMatch });
  } catch (error) {
    console.error("Error confirming match:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

export async function GET(
  request: Request,
  { params }: { params: { clubId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const clubCheck = await prisma.club.findFirst({
      where: {
        id: params.clubId,
        ownerId: session.user.id,
      },
      select: { id: true },
    });

    if (!clubCheck) {
      return new NextResponse("Club not found or access denied", { status: 404 });
    }

    const paymentSettings = await prisma.club.findUnique({
      where: { id: params.clubId },
      select: {
        razorpayOauthSetupComplete: true,
        isPaymentEnabled: true,
      },
    });

    if (!paymentSettings) {
      return new NextResponse("Payment settings not found", { status: 404 });
    }

    return NextResponse.json({
      isRazorpayConnected: paymentSettings.razorpayOauthSetupComplete,
      isPaymentEnabled: paymentSettings.isPaymentEnabled,
    });
  } catch (error) {
    console.error("Error fetching payment settings:", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { clubId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { isPaymentEnabled } = await request.json();

    const club = await prisma.club.findUnique({
      where: {
        id: params.clubId,
        ownerId: session.user.id,
      },
      select: { id: true },
    });

    if (!club) {
      return new NextResponse("Club not found or you don't have permission", {
        status: 404,
      });
    }

    const updatedClub = await prisma.club.update({
      where: { id: params.clubId },
      data: {
        isPaymentEnabled: isPaymentEnabled,
      },
      select: {
        razorpayOauthSetupComplete: true,
        isPaymentEnabled: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        isRazorpayConnected: updatedClub.razorpayOauthSetupComplete,
        isPaymentEnabled: updatedClub.isPaymentEnabled,
      },
    });
  } catch (error) {
    console.error("Error updating payment integration:", error);
    const errorMessage =
      error instanceof Error ? error.message : "An unknown error occurred";
    return new NextResponse(
      JSON.stringify({
        error: "Failed to update payment integration",
        details: errorMessage,
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}



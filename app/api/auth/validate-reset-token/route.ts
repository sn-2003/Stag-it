import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token');

  if (!token) {
    return NextResponse.json(
      { valid: false, error: 'No token provided' },
      { status: 400 }
    );
  }

  try {
    // Find user with the token and check if it's not expired
    const user = await prisma.user.findFirst({
      where: {
        resetPasswordToken: token,
        resetPasswordExpires: {
          gt: new Date(), // Check if token is not expired
        },
      },
      select: {
        id: true,
      },
    });

    return NextResponse.json({
      valid: !!user,
    });
  } catch (error) {
    console.error('Token validation error:', error);
    return NextResponse.json(
      { valid: false, error: 'Error validating token' },
      { status: 500 }
    );
  }
}

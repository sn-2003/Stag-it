import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth.config';
import { NextResponse } from 'next/server';
import { getUserFromToken, getTokenFromRequest } from '@/lib/jwt-helper';
import { prisma } from '@/lib/prisma';

/**
 * Get the current user session
 * Supports both cookie-based sessions (web) and JWT tokens (mobile)
 */
export async function GET(request: Request) {
  try {
    // First try to get the session from the cookie (web clients)
    const session = await getServerSession(authOptions);
    
    // If we have a valid session, return it
    if (session?.user) {
      return NextResponse.json({
        user: {
          id: session.user.id,
          email: session.user.email,
          name: session.user.name,
          image: session.user.image,
        },
        expires: session.expires,
      });
    }

    // If no session, check for JWT token (mobile clients)
    const token = getTokenFromRequest(request);
    if (token) {
      const user = await getUserFromToken(token);
      if (user) {
        // Get the full user from the database
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: {
            id: true,
            email: true,
            name: true,
            image: true,
          },
        });

        if (dbUser) {
          return NextResponse.json({
            user: dbUser,
            expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
          });
        }
      }
    }

    // No valid session or token found
    return NextResponse.json({ user: null });
    
  } catch (error) {
    console.error('Error getting session:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve session' },
      { status: 500 }
    );
  }
}

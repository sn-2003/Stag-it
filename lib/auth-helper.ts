import { getServerSession } from "next-auth/next";
import { getToken } from "next-auth/jwt";
import { NextRequest } from "next/server";
import { authOptions } from "@/lib/auth.config";
import { getUserFromToken } from "./jwt-helper";

interface AuthUser {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
}

export async function getAuthSessionOrToken(req: NextRequest): Promise<{ user: AuthUser | null }> {
  try {
    // Try to get the session first (cookie-based auth)
    const session = await getServerSession(authOptions);
    if (session?.user) {
      return { 
        user: {
          id: session.user.id,
          email: session.user.email || '',
          name: session.user.name || null,
          image: session.user.image || null,
        }
      };
    }

    // If no session, try to get token from Authorization header
    const authHeader = req.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.substring(7);
      const user = getUserFromToken(token);
      
      if (user) {
        return { user };
      }
    }

    return { user: null };
  } catch (error) {
    console.error('Error in getAuthSessionOrToken:', error);
    return { user: null };
  }
}

export async function requireAuth(req: NextRequest): Promise<{ user: AuthUser }> {
  const { user } = await getAuthSessionOrToken(req);
  if (!user) {
    throw new Error("Not authenticated");
  }
  return { user };
}

export async function getCurrentUser(req: NextRequest): Promise<AuthUser | null> {
  const { user } = await getAuthSessionOrToken(req);
  return user;
}

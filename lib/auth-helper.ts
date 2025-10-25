import { getServerSession } from "next-auth/next";
import { NextRequest } from "next/server";
import { authOptions } from "@/lib/auth.config";
import { getUserFromToken, getTokenFromRequest } from "./jwt-helper";

interface AuthUser {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
}

/**
 * Get authentication from either session cookie or JWT token
 */
export async function getAuthSessionOrToken(req: NextRequest): Promise<{ user: AuthUser | null }> {
  try {
    // Try to get the session first (cookie-based auth for web)
    const session = await getServerSession(authOptions);
    if (session?.user) {
      console.log('Authenticated via session');
      return { 
        user: {
          id: session.user.id,
          email: session.user.email || '',
          name: session.user.name || null,
          image: session.user.image || null,
        }
      };
    }

    // If no session, try to get token from Authorization header (for mobile)
    const token = getTokenFromRequest(new Request(req.url, { headers: req.headers }));
    
    if (token) {
      console.log('Token found in Authorization header');
      const user = getUserFromToken(token);
      
      if (user) {
        console.log('User authenticated via JWT token');
        return { 
          user: {
            id: user.id,
            email: user.email,
            name: user.name || null,
            image: null, // Mobile might not have image in token
          }
        };
      } else {
        console.log('Invalid or expired JWT token');
      }
    } else {
      console.log('No valid token found in Authorization header');
    }

    return { user: null };
  } catch (error) {
    console.error('Error in getAuthSessionOrToken:', error);
    return { user: null };
  }
}

/**
 * Require authentication for protected routes
 * @throws {Error} If user is not authenticated
 */
export async function requireAuth(req: NextRequest): Promise<{ user: AuthUser }> {
  const { user } = await getAuthSessionOrToken(req);
  
  if (!user) {
    console.log('Authentication required but no valid session or token found');
    throw new Error("Not authenticated");
  }
  
  return { user };
}

/**
 * Get current user if authenticated, null otherwise
 */
export async function getCurrentUser(req: NextRequest): Promise<AuthUser | null> {
  try {
    const { user } = await getAuthSessionOrToken(req);
    return user;
  } catch (error) {
    console.error('Error getting current user:', error);
    return null;
  }
}

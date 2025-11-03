import { getServerSession } from "next-auth/next";
import { NextRequest } from "next/server";
import { authOptions } from "@/lib/auth";
import { getUserFromToken, getTokenFromRequest } from "./jwt-helper";

export interface AuthUser {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | null;
  dateOfBirth?: Date | null;
  stagSettings?: {
    id: string;
    // Add other stag settings properties as needed
    [key: string]: any;
  } | null;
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
          gender: (session.user as any).gender || null,
          dateOfBirth: (session.user as any).dateOfBirth ? new Date((session.user as any).dateOfBirth) : null,
          stagSettings: (session.user as any).stagSettings || null
        }
      };
    }

    // If no session, try to get token from Authorization header (for mobile)
    const authHeader = req.headers.get('authorization');
    
    if (authHeader) {
      console.log('Authorization header found:', authHeader.substring(0, 20) + '...');
      
      if (!authHeader.startsWith('Bearer ')) {
        console.log('Authorization header does not start with Bearer');
      } else {
        const token = authHeader.substring(7).trim();
        
        if (token) {
          console.log('Token extracted from header (length:', token.length + ')');
          const user = getUserFromToken(token);
          
          if (user) {
            console.log('User authenticated via JWT token:', user.email);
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
          console.log('No token found after Bearer');
        }
      }
    } else {
      console.log('No Authorization header found');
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

import { sign, verify, VerifyErrors, JwtPayload, SignOptions } from 'jsonwebtoken';
import { User } from '@prisma/client';

const JWT_SECRET = process.env.NEXTAUTH_SECRET || 'your-secret-key';
const JWT_EXPIRES_IN = '30d';

if (!JWT_SECRET || JWT_SECRET === 'your-secret-key') {
  console.warn('Warning: Using default JWT secret. Please set NEXTAUTH_SECRET in your environment variables.');
}

export interface JwtPayloadWithUser extends JwtPayload {
  sub: string;  // User ID
  email: string;
  name?: string;
}

/**
 * Generate a JWT token for a user
 */
export function generateToken(user: Pick<User, 'id' | 'email' | 'name'>): string {
  const payload: Omit<JwtPayloadWithUser, 'iat' | 'exp' | 'iss'> = {
    sub: user.id,
    email: user.email,
    name: user.name,
  };

  const options: SignOptions = {
    expiresIn: JWT_EXPIRES_IN,
    issuer: 'stag-it-api',
  };

  return sign(payload, JWT_SECRET, options);
}

/**
 * Verify a JWT token and return the payload
 */
export function verifyToken(token: string): JwtPayloadWithUser {
  try {
    const decoded = verify(token, JWT_SECRET, {
      issuer: 'stag-it-api',
    }) as JwtPayloadWithUser;
    
    if (!decoded.sub) {
      throw new Error('Invalid token: Missing user ID');
    }
    
    return decoded;
  } catch (error) {
    const err = error as VerifyErrors;
    if (err.name === 'TokenExpiredError') {
      throw new Error('Token has expired');
    }
    throw new Error('Invalid token');
  }
}

/**
 * Get user from JWT token
 */
export function getUserFromToken(token: string): { id: string; email: string; name?: string } | null {
  try {
    if (!token) return null;
    
    const decoded = verifyToken(token);
    return {
      id: decoded.sub,
      email: decoded.email,
      name: decoded.name,
    };
  } catch (error) {
    console.error('Error decoding token:', error);
    return null;
  }
}

/**
 * Extract token from request headers
 */
export function getTokenFromRequest(req: Request): string | null {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.split(' ')[1] || null;
}

/**
 * Middleware to protect API routes with JWT
 */
export async function withJwtAuth(req: Request) {
  const token = getTokenFromRequest(req);
  
  if (!token) {
    throw new Error('No token provided');
  }

  const user = getUserFromToken(token);
  
  if (!user) {
    throw new Error('Invalid or expired token');
  }

  return user;
}

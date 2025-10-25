import { sign, verify, VerifyErrors, JwtPayload, SignOptions, TokenExpiredError } from 'jsonwebtoken';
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
  if (!user.id || !user.email) {
    throw new Error('Missing required user fields for token generation');
  }

  const payload: Omit<JwtPayloadWithUser, 'iat' | 'exp' | 'iss'> = {
    sub: user.id,
    email: user.email,
    name: user.name,
  };

  const options: SignOptions = {
    expiresIn: JWT_EXPIRES_IN,
    issuer: 'stag-it-api',
  };

  try {
    return sign(payload, JWT_SECRET, options);
  } catch (error) {
    console.error('Error generating token:', error);
    throw new Error('Failed to generate token');
  }
}

/**
 * Verify a JWT token and return the payload
 */
export function verifyToken(token: string): JwtPayloadWithUser {
  if (!token) {
    throw new Error('No token provided');
  }

  try {
    const decoded = verify(token, JWT_SECRET, {
      issuer: 'stag-it-api',
    }) as JwtPayloadWithUser;
    
    if (!decoded.sub) {
      throw new Error('Invalid token: Missing user ID');
    }
    
    if (!decoded.email) {
      throw new Error('Invalid token: Missing email');
    }
    
    return decoded;
  } catch (error) {
    console.error('Token verification failed:', error);
    
    if (error instanceof TokenExpiredError) {
      throw new Error('Token has expired');
    }
    
    if (error instanceof Error) {
      throw new Error(`Token verification failed: ${error.message}`);
    }
    
    throw new Error('Invalid token');
  }
}

/**
 * Get user from JWT token
 */
export function getUserFromToken(token: string): { id: string; email: string; name?: string } | null {
  try {
    if (!token) {
      console.log('No token provided to getUserFromToken');
      return null;
    }
    
    const decoded = verifyToken(token);
    
    if (!decoded.sub || !decoded.email) {
      console.error('Invalid token payload:', { sub: decoded.sub, email: decoded.email });
      return null;
    }
    
    return {
      id: decoded.sub,
      email: decoded.email,
      name: decoded.name,
    };
  } catch (error) {
    console.error('Error in getUserFromToken:', error);
    return null;
  }
}

/**
 * Extract token from request headers
 */
export function getTokenFromRequest(req: Request): string | null {
  try {
    const authHeader = req.headers.get('authorization');
    
    if (!authHeader) {
      console.log('No Authorization header found');
      return null;
    }
    
    if (!authHeader.startsWith('Bearer ')) {
      console.log('Authorization header does not start with Bearer');
      return null;
    }
    
    const token = authHeader.split(' ')[1]?.trim();
    
    if (!token) {
      console.log('No token found after Bearer');
      return null;
    }
    
    return token;
  } catch (error) {
    console.error('Error extracting token from request:', error);
    return null;
  }
}

/**
 * Middleware to protect API routes with JWT
 */
export async function withJwtAuth(req: Request) {
  try {
    const token = getTokenFromRequest(req);
    
    if (!token) {
      console.log('No token provided in withJwtAuth');
      throw new Error('Authentication required');
    }

    const user = getUserFromToken(token);
    
    if (!user) {
      console.log('Invalid or expired token in withJwtAuth');
      throw new Error('Invalid or expired token');
    }
    
    return { user };
  } catch (error) {
    console.error('Authentication error in withJwtAuth:', error);
    throw new Error(error instanceof Error ? error.message : 'Authentication failed');
  }
}

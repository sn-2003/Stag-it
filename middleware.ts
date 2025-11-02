import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'

// List of allowed origins (add your mobile app's URL here)
const allowedOrigins = [
  'http://localhost:19006', // Expo web
  'http://localhost:8081/',
  'http://localhost:19000', // Expo web alternative
  'exp://192.168.10.210:8081/', // Expo development clients
  'https://your-app-domain.com', // Your production domain
];

// List of public API routes that don't require authentication
const publicApiRoutes = [
  '/api/auth',
  '/api/health',
  '/api/payments/phonepe/callback',
  '/api/webhooks/phonepe',
  '/api/events',
  '/api/clubs',
];

// List of API routes that use JWT Bearer token authentication (mobile)
const jwtAuthRoutes = [
  '/api/user',
  '/api/stag',
  '/api/bookings',
  '/api/notifications',
];

// Helper to check if a path starts with any of the public API routes
const isPublicApiRoute = (pathname: string) => {
  return publicApiRoutes.some(route => pathname.startsWith(route));
};

// Helper to check if a path uses JWT auth
const isJwtAuthRoute = (pathname: string) => {
  return jwtAuthRoutes.some(route => pathname.startsWith(route));
};

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestHeaders = new Headers(request.headers);
  const response = NextResponse.next();
  
  // Log ALL requests for debugging
  console.log('[Middleware] Request:', request.method, pathname);
  const authHeader = request.headers.get('authorization');
  if (authHeader) {
    console.log('[Middleware] Authorization header present:', authHeader.substring(0, 30) + '...');
  }
  
  // Handle CORS preflight requests
  if (request.method === 'OPTIONS') {
    const origin = request.headers.get('origin');
    
    if (origin && (allowedOrigins.some(o => origin.startsWith(o)) || process.env.NODE_ENV === 'development')) {
      response.headers.set('Access-Control-Allow-Origin', origin);
      response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      response.headers.set('Access-Control-Allow-Credentials', 'true');
      response.headers.set('Access-Control-Expose-Headers', 'Content-Length, X-JWT');
    }
    
    return response;
  }
  
  // Handle CORS for actual requests
  const origin = request.headers.get('origin');
  if (origin && (allowedOrigins.some(o => origin.startsWith(o)) || process.env.NODE_ENV === 'development')) {
    response.headers.set('Access-Control-Allow-Origin', origin);
    response.headers.set('Access-Control-Allow-Credentials', 'true');
    response.headers.set('Access-Control-Expose-Headers', 'Content-Length, X-JWT');
  }

  // Apply caching strategies based on file type and path
  
  // Static assets - long-term caching (1 year)
  if (pathname.match(/\.(?:jpg|jpeg|png|gif|webp|svg|ico|woff|woff2|ttf|eot)$/)) {
    response.headers.set('Cache-Control', 'public, max-age=31536000, immutable')
    response.headers.set('CDN-Cache-Control', 'public, max-age=31536000, immutable')
    return response
  }

  // CSS and JS files - medium-term caching (30 days)
  if (pathname.match(/\.(?:css|js)$/)) {
    response.headers.set('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400')
    response.headers.set('CDN-Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400')
    return response
  }

  // API routes - short-term caching (5 minutes) for GET requests
  if (pathname.startsWith('/api/') && request.method === 'GET') {
    // Don't cache sensitive or frequently changing API routes
    const noCacheRoutes = ['/api/auth/', '/api/payments/', '/api/webhooks/']
    const shouldNotCache = noCacheRoutes.some(route => pathname.startsWith(route))
    
    if (!shouldNotCache) {
      response.headers.set('Cache-Control', 'public, max-age=300, stale-while-revalidate=60')
      response.headers.set('CDN-Cache-Control', 'public, max-age=300, stale-while-revalidate=60')
    } else {
      response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate')
      response.headers.set('Pragma', 'no-cache')
      response.headers.set('Expires', '0')
    }
    return response
  }

  // Page components - short-term caching (2 minutes)
  if (!pathname.startsWith('/api/') && !pathname.startsWith('/_next/')) {
    response.headers.set('Cache-Control', 'public, max-age=120, stale-while-revalidate=30')
    response.headers.set('CDN-Cache-Control', 'public, max-age=120, stale-while-revalidate=30')
  }

  // Skip authentication for public paths and static files
  const publicPaths = [
    '/terms',
    '/privacy',
    '/about',
    '/_next',
    '/auth',
    '.ico',
    '.png',
    '.jpg',
    '.jpeg',
    '.gif',
    '.webp',
    '.svg'
  ];

  // Check if the current path is public
  const isPublicPath = publicPaths.some(publicPath => 
    pathname === publicPath || 
    pathname.startsWith(publicPath) || 
    pathname.endsWith(publicPath)
  );

  // Skip authentication for public paths and API routes that don't require auth
  if (isPublicPath || isPublicApiRoute(pathname)) {
    return response;
  }

  // For API routes, handle JWT token authentication
  if (pathname.startsWith('/api/')) {
    // Get the authorization header
    const authHeader = request.headers.get('authorization');
    
    console.log('[Middleware] API route:', pathname);
    console.log('[Middleware] Auth header:', authHeader ? `Present (${authHeader.substring(0, 20)}...)` : 'Missing');
    
    // Check if this is a JWT auth route
    if (isJwtAuthRoute(pathname)) {
      console.log('[Middleware] JWT auth route detected');
      
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        console.log('[Middleware] No Bearer token for JWT route - returning 401');
        return new NextResponse(
          JSON.stringify({ error: 'Authentication required - Bearer token missing' }), 
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }
      
      // JWT Bearer token found - let the API route handle verification
      console.log('[Middleware] Bearer token found, passing to API route');
      return response;
    }
    
    // For non-JWT routes, try session-based auth
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // Try session-based auth (for web)
      const session = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
      
      if (!session) {
        console.log('[Middleware] No Bearer token and no session - returning 401');
        return new NextResponse(
          JSON.stringify({ error: 'Authentication required' }), 
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }
      
      // Session exists, allow the request to proceed
      console.log('[Middleware] Session-based auth successful');
      return response;
    }

    // JWT Bearer token found for non-JWT route - still pass it through
    console.log('[Middleware] Bearer token found for non-JWT route, passing through');
    return response;
  }

  // For non-API routes, use the existing session-based auth
  const session = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  
  // Redirect to login if no session and trying to access a protected route
  if (
    !session &&
    !pathname.startsWith('/auth') &&
    !pathname.startsWith('/club/login') &&
    !pathname.startsWith('/club/register') &&
    !pathname.startsWith('/dashboard') &&
    !pathname.startsWith('/clubs') &&
    !pathname.startsWith('/club/') &&
    !pathname.startsWith('/events') &&
    pathname !== '/'
  ) {
    const url = new URL('/auth/login', request.url);
    url.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(url);
  }

  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - static files (png, jpg, etc.)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    '/api/:path*',
  ],
}

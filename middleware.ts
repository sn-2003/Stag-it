import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'

// List of allowed origins (add your mobile app's URL here)
const allowedOrigins = [
  'http://localhost:19006', // Expo web
  'http://localhost:8081',
  'http://localhost:19000', // Expo web alternative
  'exp://', // Expo development clients
  'http://192.168.0.121',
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

// List of API routes that use JWT Bearer token authentication (mobile ONLY)
// Note: These routes ONLY accept JWT tokens and are not used from the website.
// Most routes should NOT be here - they should support both JWT (mobile) and session cookies (web).
// The getCurrentUser function in auth-helper.ts handles both auth methods automatically.
const jwtAuthRoutes: string[] = [
  // Currently empty - most routes support both auth methods
  // Only add routes here if they are mobile-only and should reject session-based auth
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
  
  // Handle CORS preflight requests
  if (request.method === 'OPTIONS') {
    const origin = request.headers.get('origin');
    
    if (origin && (allowedOrigins.some(o => origin.startsWith(o)) || process.env.NODE_ENV === 'development')) {
      response.headers.set('Access-Control-Allow-Origin', origin);
      response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      // Allow common request headers from clients (include Cache-Control for RN/web fetch)
      response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, Cache-Control, X-Requested-With');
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

  // Fast-path: if user hits the root `/` and appears authenticated, redirect to dashboard.
  // We first check for a lightweight client-set cookie `stag_is_auth` (value "1") to avoid
  // calling `getToken` on every homepage request. If the cookie is not present, we fall
  // back to verifying session via `getToken`.
  if (pathname === '/') {
    try {
      const cookieAuth = request.cookies.get('stag_is_auth')?.value;
      if (cookieAuth === '1') {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }

      // Fallback: verify session token server-side if cookie not set
      const rootSession = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
      if (rootSession) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    } catch (e) {
      // If any errors occur while checking auth, continue to serve the homepage.
      console.error('[middleware] root redirect auth check failed', e);
    }
  }

  // Admin protection: block any direct access to `/admin` for non-admin sessions early
  // Lightweight admin token check: if token carries `isAdmin:true` allow fast-path.
  // Do NOT import Prisma here (middleware runs on the Edge runtime). The authoritative
  // admin check is performed in the server-side admin layout using `getServerSession`.
  if (pathname.startsWith('/admin')) {
    try {
      const adminSession = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
      // @ts-ignore
      if (adminSession && adminSession.isAdmin) {
        // token indicates admin - allow through
        return response;
      }
      // If token does not indicate admin, DO NOT block here; let server-side page guard
      // (getServerSession in `app/admin/layout.tsx`) perform the DB-verified check.
    } catch (e) {
      console.error('[middleware] admin guard error', e);
      // Don't leak details - allow request to proceed to server-side guard which will
      // perform the authoritative check and redirect if needed.
    }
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
    '/download',
    '/sitemap.xml',
    '/robots.txt',
    '/blog',
    '/pricing',
    '/_next',
    '/auth',
    '.ico',
    '.png',
    '.jpg',
    '.jpeg',
    '.gif',
    '.webp',
    '.svg',
    '.apk'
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
    const authHeader = request.headers.get('authorization');
    
    // Check if this is a JWT auth route
    if (isJwtAuthRoute(pathname)) {
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return new NextResponse(
          JSON.stringify({ error: 'Authentication required - Bearer token missing' }), 
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }
      
      // JWT Bearer token found - let the API route handle verification
      return response;
    }
    
    // For non-JWT routes, try session-based auth
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // Try session-based auth (for web)
      const session = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
      
      if (!session) {
        return new NextResponse(
          JSON.stringify({ error: 'Authentication required' }), 
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }
      
      // Session exists, allow the request to proceed
      return response;
    }

    // JWT Bearer token found for non-JWT route - still pass it through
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
     * Match all request paths including API routes
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}

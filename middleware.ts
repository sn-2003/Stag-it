import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const response = NextResponse.next()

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

  // Skip middleware for auth, public paths, and API routes
  // Public paths that don't require authentication
  const publicPaths = [
    '/terms',
    '/privacy',
    '/about',
    '/_next',
    '/api/auth',
    '/api/club/register',
    '/api/payments/phonepe/callback',
    '/api/webhooks/phonepe',
    '/auth',
    '.ico',
    '.png',
    '.jpg',
    '.jpeg',
    '.gif',
    '.webp',
    '.svg'
  ]

  // Check if the current path is public
  const isPublicPath = publicPaths.some(publicPath => 
    pathname === publicPath || 
    pathname.startsWith(publicPath) || 
    pathname.endsWith(publicPath)
  )

  if (isPublicPath) {
    return response
  }

  // Get the session token
  const session = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
  
  // If there's no session and the user is trying to access a protected route (except auth, club auth, dashboard, and root)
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
    const url = new URL('/auth/login', request.url)
    url.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(url)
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
     * - auth routes
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$|/api/auth/).*)',
  ],
}

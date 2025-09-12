import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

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
    return NextResponse.next()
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

  return NextResponse.next()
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

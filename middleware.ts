import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { 
  apiRateLimiter, 
  authRateLimiter, 
  strictRateLimiter, 
  uploadRateLimiter 
} from './src/lib/middleware/rateLimiting';

/**
 * Next.js Middleware
 *
 * Combines rate limiting with auth route protection.
 * Public routes are allowed through; protected routes redirect
 * to /auth/signin when no valid session exists.
 */

// ── Public paths that don't require auth ────────────────────
const PUBLIC_PATHS = [
  '/',
  '/auth/signin',
  '/auth/signup',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/signout',
];

const PUBLIC_PREFIXES = [
  '/api/auth/',
  '/api/health',
  '/_next/',
  '/favicon',
];

function isPublic(pathname: string): boolean {
  if (PUBLIC_PATHS.includes(pathname)) return true;
  return PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // ── Rate limiting ─────────────────────────────────────────
  let rateLimitResult = null;
  
  if (pathname.startsWith('/api/auth/')) {
    rateLimitResult = await authRateLimiter.checkRateLimit(request);
  } else if (pathname.includes('/upload') || pathname.includes('/files')) {
    rateLimitResult = await uploadRateLimiter.checkRateLimit(request);
  } else if (
    pathname.startsWith('/api/security/') || 
    pathname.startsWith('/api/admin/') ||
    pathname.startsWith('/api/agents/')
  ) {
    rateLimitResult = await strictRateLimiter.checkRateLimit(request);
  } else if (pathname.startsWith('/api/')) {
    rateLimitResult = await apiRateLimiter.checkRateLimit(request);
  }
  
  if (rateLimitResult && !rateLimitResult.allowed && rateLimitResult.response) {
    rateLimitResult.response.headers.set('X-Content-Type-Options', 'nosniff');
    rateLimitResult.response.headers.set('X-Frame-Options', 'DENY');
    rateLimitResult.response.headers.set('X-XSS-Protection', '1; mode=block');
    console.warn(`Rate limit exceeded for ${pathname} from ${getClientIp(request)}`);
    return rateLimitResult.response;
  }

  // ── Auth route protection ─────────────────────────────────
  if (!isPublic(pathname)) {
    const secret = process.env.NEXTAUTH_SECRET;
    if (!secret && process.env.NODE_ENV === 'production') {
      console.error(
        '[middleware] NEXTAUTH_SECRET is missing — JWT validation may fail; set it in production.',
      );
    }

    let token;
    try {
      token = await getToken({
        req: request,
        secret,
      });
    } catch (err) {
      console.warn(
        '[middleware] JWT could not be decoded (check NEXTAUTH_SECRET matches your session cookie).',
        err instanceof Error ? err.message : err,
      );
      const signInUrl = new URL('/auth/signin', request.url);
      signInUrl.searchParams.set('callbackUrl', pathname);
      signInUrl.searchParams.set('error', 'SessionInvalid');
      return NextResponse.redirect(signInUrl);
    }

    // Require a subject (user id) — reject malformed or empty JWT payloads
    const sub = typeof token?.sub === 'string' ? token.sub : '';
    if (!token || !sub) {
      const signInUrl = new URL('/auth/signin', request.url);
      signInUrl.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(signInUrl);
    }
  }

  // ── Response headers ──────────────────────────────────────
  const response = NextResponse.next();
  
  if (rateLimitResult && rateLimitResult.allowed) {
    response.headers.set('X-RateLimit-Limit', getMaxRequests(pathname).toString());
    response.headers.set('X-RateLimit-Remaining', rateLimitResult.info.remaining.toString());
    response.headers.set('X-RateLimit-Reset', rateLimitResult.info.resetTime.toISOString());
  }
  
  // Security headers
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  );

  /**
   * Content Security Policy.
   *
   * Dev needs 'unsafe-eval' for Next.js HMR + React refresh. Prod tightens it.
   * fonts.googleapis.com / fonts.gstatic.com are allowed for the Sora + DM Mono
   * @import in globals.css. Adjust when fonts move to self-hosted.
   */
  const isProd = process.env.NODE_ENV === 'production';
  const csp = [
    `default-src 'self'`,
    `script-src 'self' 'unsafe-inline'${isProd ? '' : " 'unsafe-eval'"}`,
    `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
    `font-src 'self' data: https://fonts.gstatic.com`,
    `img-src 'self' data: blob: https:`,
    `connect-src 'self' https: wss: ws:`,
    `frame-ancestors 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `object-src 'none'`,
    isProd ? 'upgrade-insecure-requests' : '',
  ]
    .filter(Boolean)
    .join('; ');
  response.headers.set('Content-Security-Policy', csp);

  return response;
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');
  if (forwarded) {
    const first = forwarded.split(',')[0];
    return first != null ? first.trim() : 'unknown';
  }
  if (realIp) return realIp;
  return 'unknown';
}

function getMaxRequests(pathname: string): number {
  if (pathname.startsWith('/api/auth/')) return 5;
  if (pathname.startsWith('/api/admin/')) return 10;
  if (pathname.startsWith('/api/security/')) return 10;
  return 100;
}

export const config = {
  matcher: [
    /*
     * Match all routes except static files and images
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};

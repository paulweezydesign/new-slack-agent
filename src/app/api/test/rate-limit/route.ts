import { NextRequest, NextResponse } from 'next/server';
import { withRateLimit, apiRateLimiter } from '@/lib/middleware/rateLimiting';

async function handler(request: NextRequest) {
  try {
    const clientIp = request.headers.get('x-forwarded-for') || 
                    request.headers.get('x-real-ip') || 
                    'unknown';
    
    const now = new Date().toISOString();
    
    return NextResponse.json({
      message: 'Rate limit test endpoint',
      timestamp: now,
      clientIp,
      method: request.method,
      url: request.url,
      rateLimitStatus: 'Request allowed'
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Apply rate limiting to the handler
export const GET = withRateLimit(handler, apiRateLimiter);
export const POST = withRateLimit(handler, apiRateLimiter);
export const PUT = withRateLimit(handler, apiRateLimiter);
export const DELETE = withRateLimit(handler, apiRateLimiter);
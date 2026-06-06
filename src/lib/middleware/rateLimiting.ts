// @ts-nocheck
import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';

export interface RateLimitConfig {
  windowMs: number;           // Time window in milliseconds
  maxRequests: number;        // Maximum requests per window
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
  keyGenerator?: (req: NextRequest) => string;
  onLimitReached?: (req: NextRequest) => void;
  message?: string;
}

export interface RateLimitInfo {
  totalHits: number;
  totalReset: number;
  remaining: number;
  resetTime: Date;
}

interface RateLimitEntry {
  count: number;
  resetTime: number;
  firstRequest: number;
}

class RateLimiter {
  private store = new Map<string, RateLimitEntry>();
  private config: RateLimitConfig;
  private cleanupInterval: NodeJS.Timer | null = null;

  constructor(config: RateLimitConfig) {
    this.config = {
      windowMs: 15 * 60 * 1000, // 15 minutes default
      maxRequests: 100,
      skipSuccessfulRequests: false,
      skipFailedRequests: false,
      keyGenerator: (req) => this.getClientId(req),
      message: 'Too many requests from this IP, please try again later.',
      ...config
    };

    // Start cleanup interval
    this.startCleanup();
  }

  private getClientId(req: NextRequest): string {
    // Try to get real IP from headers (considering proxies)
    const forwarded = req.headers.get('x-forwarded-for');
    const realIp = req.headers.get('x-real-ip');
    const remoteAddr = req.headers.get('x-remote-addr');
    
    if (forwarded) {
      const first = forwarded.split(',')[0];
      return first != null ? first.trim() : 'unknown-client';
    }
    if (realIp) {
      return realIp;
    }
    if (remoteAddr) {
      return remoteAddr;
    }
    
    // Fallback to a default if no IP is available
    return 'unknown-client';
  }

  private startCleanup(): void {
    // Clean up expired entries every 5 minutes
    this.cleanupInterval = setInterval(() => {
      const now = Date.now();
      for (const [key, entry] of this.store.entries()) {
        if (now > entry.resetTime) {
          this.store.delete(key);
        }
      }
    }, 5 * 60 * 1000);
  }

  async checkRateLimit(req: NextRequest): Promise<{
    allowed: boolean;
    info: RateLimitInfo;
    response?: NextResponse;
  }> {
    const key = this.config.keyGenerator!(req);
    const now = Date.now();
    
    let entry = this.store.get(key);
    
    if (!entry || now > entry.resetTime) {
      // Create new entry or reset expired one
      entry = {
        count: 1,
        resetTime: now + this.config.windowMs,
        firstRequest: now
      };
      this.store.set(key, entry);
    } else {
      // Increment existing entry
      entry.count++;
    }

    const resetTime = new Date(entry.resetTime);
    const remaining = Math.max(0, this.config.maxRequests - entry.count);
    const totalHits = entry.count;
    const totalReset = Math.ceil((entry.resetTime - now) / 1000);

    const info: RateLimitInfo = {
      totalHits,
      totalReset,
      remaining,
      resetTime
    };

    if (entry.count > this.config.maxRequests) {
      // Rate limit exceeded
      if (this.config.onLimitReached) {
        this.config.onLimitReached(req);
      }

      const response = NextResponse.json(
        { 
          error: 'Rate limit exceeded', 
          message: this.config.message,
          retryAfter: totalReset
        },
        { status: 429 }
      );

      // Add rate limit headers
      response.headers.set('X-RateLimit-Limit', this.config.maxRequests.toString());
      response.headers.set('X-RateLimit-Remaining', remaining.toString());
      response.headers.set('X-RateLimit-Reset', entry.resetTime.toString());
      response.headers.set('X-RateLimit-Reset-Time', resetTime.toISOString());
      response.headers.set('Retry-After', totalReset.toString());

      return {
        allowed: false,
        info,
        response
      };
    }

    return {
      allowed: true,
      info
    };
  }

  addRateLimitHeaders(response: NextResponse, info: RateLimitInfo): void {
    response.headers.set('X-RateLimit-Limit', this.config.maxRequests.toString());
    response.headers.set('X-RateLimit-Remaining', info.remaining.toString());
    response.headers.set('X-RateLimit-Reset', info.totalReset.toString());
    response.headers.set('X-RateLimit-Reset-Time', info.resetTime.toISOString());
  }

  /** Admin: drop all buckets without tearing down the limiter */
  clearAllEntries(): void {
    this.store.clear();
  }

  /** Admin: read-only view for monitoring dashboards */
  getStatsInternals(): {
    store: Map<string, RateLimitEntry>;
    config: RateLimitConfig;
  } {
    return { store: this.store, config: this.config };
  }

  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.store.clear();
  }
}

// Pre-configured rate limiters for different use cases
export const strictRateLimiter = new RateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 100,
  message: 'Too many requests from this IP, please try again later.'
});

export const apiRateLimiter = new RateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 60,
  message: 'API rate limit exceeded. Please slow down your requests.'
});

export const authRateLimiter = new RateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 5,
  message: 'Too many authentication attempts. Please try again later.'
});

export const uploadRateLimiter = new RateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 5,
  message: 'Upload rate limit exceeded. Please wait before uploading again.'
});

// Middleware function for Next.js
export function createRateLimitMiddleware(limiter: RateLimiter) {
  return async (req: NextRequest): Promise<NextResponse | null> => {
    const { allowed, info, response } = await limiter.checkRateLimit(req);
    
    if (!allowed && response) {
      return response;
    }
    
    // If allowed, we'll add headers to the response in the actual handler
    return null;
  };
}

// Higher-order function to wrap API handlers with rate limiting
export function withRateLimit(
  handler: (req: NextRequest, ...args: any[]) => Promise<NextResponse>,
  limiter: RateLimiter = apiRateLimiter
) {
  return async (req: NextRequest, ...args: any[]): Promise<NextResponse> => {
    const { allowed, info, response } = await limiter.checkRateLimit(req);
    
    if (!allowed && response) {
      return response;
    }
    
    // Call the original handler
    const handlerResponse = await handler(req, ...args);
    
    // Add rate limit headers to successful responses
    limiter.addRateLimitHeaders(handlerResponse, info);
    
    return handlerResponse;
  };
}

export { RateLimiter };
export default RateLimiter;

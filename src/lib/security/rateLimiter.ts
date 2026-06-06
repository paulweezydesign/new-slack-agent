// @ts-nocheck
import { NextRequest, NextResponse } from 'next/server';
import { AuthenticatedRequest } from '@/lib/auth/middleware';
import { encryptData, decryptData, generateSecureToken } from '@/lib/encryption';

export interface RateLimitRule {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Maximum requests per window
  skipSuccessful?: boolean; // Skip counting successful requests
  skipFailedRequests?: boolean; // Skip counting failed requests
  keyGenerator?: (req: NextRequest) => string; // Custom key generator
  message?: string; // Custom error message
  standardHeaders?: boolean; // Return rate limit headers
  legacyHeaders?: boolean; // Return legacy headers
}

export interface RateLimitOptions {
  global?: RateLimitRule; // Global rate limit for all requests
  perUser?: RateLimitRule; // Per-user rate limit
  perIP?: RateLimitRule; // Per-IP rate limit
  perTenant?: RateLimitRule; // Per-tenant rate limit
  perEndpoint?: { [endpoint: string]: RateLimitRule }; // Per-endpoint limits
  whitelist?: string[]; // IP addresses to whitelist
  blacklist?: string[]; // IP addresses to blacklist
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetTime: Date;
  retryAfter?: number; // Seconds to wait before retry
}

export interface RateLimitStore {
  get(key: string): Promise<RateLimitData | null>;
  set(key: string, data: RateLimitData, ttl: number): Promise<void>;
  increment(key: string, ttl: number): Promise<RateLimitData>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
}

interface RateLimitData {
  count: number;
  resetTime: number;
  firstRequest: number;
}

/**
 * In-memory rate limit store (for development)
 * In production, use Redis or similar distributed cache
 */
class MemoryRateLimitStore implements RateLimitStore {
  private store = new Map<string, RateLimitData>();
  private timers = new Map<string, NodeJS.Timeout>();

  async get(key: string): Promise<RateLimitData | null> {
    return this.store.get(key) || null;
  }

  async set(key: string, data: RateLimitData, ttl: number): Promise<void> {
    this.store.set(key, data);
    this.setExpiry(key, ttl);
  }

  async increment(key: string, ttl: number): Promise<RateLimitData> {
    const now = Date.now();
    const existing = this.store.get(key);

    if (existing && now < existing.resetTime) {
      // Within existing window
      existing.count += 1;
      this.store.set(key, existing);
      return existing;
    } else {
      // New window
      const data: RateLimitData = {
        count: 1,
        resetTime: now + ttl,
        firstRequest: now,
      };
      this.store.set(key, data);
      this.setExpiry(key, ttl);
      return data;
    }
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key);
    const timer = this.timers.get(key);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(key);
    }
  }

  async clear(): Promise<void> {
    this.store.clear();
    this.timers.forEach(timer => clearTimeout(timer));
    this.timers.clear();
  }

  private setExpiry(key: string, ttl: number): void {
    const existingTimer = this.timers.get(key);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    const timer = setTimeout(() => {
      this.store.delete(key);
      this.timers.delete(key);
    }, ttl);

    this.timers.set(key, timer);
  }
}

/**
 * Advanced Rate Limiter with multiple strategies
 */
class RateLimiter {
  constructor(private store: RateLimitStore = new MemoryRateLimitStore()) {}

  /**
   * Check if request should be rate limited
   */
  async checkRateLimit(
    req: NextRequest,
    options: RateLimitOptions,
    user?: any
  ): Promise<{ limited: boolean; results: Map<string, RateLimitResult> }> {
    const results = new Map<string, RateLimitResult>();
    let isLimited = false;

    // Get IP address
    const ip = this.getClientIP(req);
    const endpoint = this.getEndpoint(req);

    // Check blacklist
    if (options.blacklist?.includes(ip)) {
      return {
        limited: true,
        results: new Map([
          ['blacklist', {
            allowed: false,
            limit: 0,
            remaining: 0,
            resetTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
            retryAfter: 86400, // 24 hours in seconds
          }]
        ])
      };
    }

    // Skip whitelist
    if (options.whitelist?.includes(ip)) {
      return { limited: false, results };
    }

    // Check global limit
    if (options.global) {
      const result = await this.checkRule('global', options.global, req);
      results.set('global', result);
      if (!result.allowed) isLimited = true;
    }

    // Check per-IP limit
    if (options.perIP) {
      const key = `ip:${ip}`;
      const result = await this.checkRule(key, options.perIP, req);
      results.set('perIP', result);
      if (!result.allowed) isLimited = true;
    }

    // Check per-user limit
    if (options.perUser && user?.id) {
      const key = `user:${user.id}`;
      const result = await this.checkRule(key, options.perUser, req);
      results.set('perUser', result);
      if (!result.allowed) isLimited = true;
    }

    // Check per-tenant limit
    if (options.perTenant && user?.tenantId) {
      const key = `tenant:${user.tenantId}`;
      const result = await this.checkRule(key, options.perTenant, req);
      results.set('perTenant', result);
      if (!result.allowed) isLimited = true;
    }

    // Check per-endpoint limit
    if (options.perEndpoint && options.perEndpoint[endpoint]) {
      const rule = options.perEndpoint[endpoint];
      const keyBase = rule.keyGenerator ? rule.keyGenerator(req) : `endpoint:${endpoint}:${ip}`;
      const result = await this.checkRule(keyBase, rule, req);
      results.set('perEndpoint', result);
      if (!result.allowed) isLimited = true;
    }

    return { limited: isLimited, results };
  }

  /**
   * Check individual rate limit rule
   */
  private async checkRule(
    keyBase: string,
    rule: RateLimitRule,
    req: NextRequest
  ): Promise<RateLimitResult> {
    const key = rule.keyGenerator ? rule.keyGenerator(req) : keyBase;
    
    try {
      const data = await this.store.increment(key, rule.windowMs);
      const now = Date.now();
      const resetTime = new Date(data.resetTime);
      const remaining = Math.max(0, rule.maxRequests - data.count);
      const allowed = data.count <= rule.maxRequests;

      return {
        allowed,
        limit: rule.maxRequests,
        remaining,
        resetTime,
        retryAfter: allowed ? undefined : Math.ceil((data.resetTime - now) / 1000),
      };
    } catch (error) {
      console.error('Rate limit check error:', error);
      // Fail open - allow request if rate limiting fails
      return {
        allowed: true,
        limit: rule.maxRequests,
        remaining: rule.maxRequests,
        resetTime: new Date(Date.now() + rule.windowMs),
      };
    }
  }

  /**
   * Get client IP address
   */
  private getClientIP(req: NextRequest): string {
    const forwarded = req.headers.get('x-forwarded-for');
    const firstForwarded = forwarded?.split(',')[0];

    return (
      firstForwarded?.trim() ||
      req.headers.get('x-real-ip') ||
      req.headers.get('cf-connecting-ip') ||
      req.ip ||
      '127.0.0.1'
    );
  }

  /**
   * Get endpoint from request
   */
  private getEndpoint(req: NextRequest): string {
    const url = new URL(req.url);
    return `${req.method}:${url.pathname}`;
  }

  /**
   * Reset rate limit for key
   */
  async resetRateLimit(key: string): Promise<void> {
    await this.store.delete(key);
  }

  /**
   * Get rate limit status for key
   */
  async getRateLimitStatus(key: string): Promise<RateLimitData | null> {
    return await this.store.get(key);
  }

  /**
   * Named per-IP limiter for sensitive flows (e.g. MFA setup).
   */
  async checkNamedLimit(
    req: NextRequest,
    name: string,
    maxRequests: number,
    windowMs: number
  ): Promise<{ success: boolean }> {
    const ip = this.getClientIP(req);
    const keyBase = `${name}:${ip}`;
    const rule: RateLimitRule = { windowMs, maxRequests };
    const result = await this.checkRule(keyBase, rule, req);
    return { success: result.allowed };
  }
}

// Default rate limiter instance
const rateLimiter = new RateLimiter();

/**
 * Common rate limit configurations
 */
export const commonRateLimits = {
  // Strict limits for authentication endpoints
  auth: {
    perIP: {
      windowMs: 15 * 60 * 1000, // 15 minutes
      maxRequests: 5, // 5 attempts per 15 minutes
      message: 'Too many authentication attempts, please try again later',
    }
  },

  // Standard API limits
  api: {
    perUser: {
      windowMs: 60 * 1000, // 1 minute
      maxRequests: 100, // 100 requests per minute per user
    },
    perIP: {
      windowMs: 60 * 1000, // 1 minute
      maxRequests: 200, // 200 requests per minute per IP
    }
  },

  // Generous limits for dashboard/UI
  dashboard: {
    perUser: {
      windowMs: 60 * 1000, // 1 minute
      maxRequests: 200, // 200 requests per minute per user
    }
  },

  // Strict limits for sensitive operations
  sensitive: {
    perUser: {
      windowMs: 60 * 60 * 1000, // 1 hour
      maxRequests: 10, // 10 sensitive operations per hour
    }
  },

  // File upload limits
  upload: {
    perUser: {
      windowMs: 60 * 60 * 1000, // 1 hour
      maxRequests: 50, // 50 uploads per hour
    }
  },

  // Export/download limits
  export: {
    perUser: {
      windowMs: 60 * 60 * 1000, // 1 hour
      maxRequests: 5, // 5 exports per hour
    }
  }
};

/**
 * Rate limiting middleware
 */
export function withRateLimit(
  handler: (req: AuthenticatedRequest) => Promise<NextResponse>,
  options: RateLimitOptions = commonRateLimits.api
) {
  return async (req: NextRequest): Promise<NextResponse> => {
    try {
      const authenticatedReq = req as AuthenticatedRequest;
      const user = authenticatedReq.user;

      // Check rate limits
      const { limited, results } = await rateLimiter.checkRateLimit(req, options, user);

      if (limited) {
        // Find the most restrictive limit for response
        let mostRestrictive: RateLimitResult | null = null;
        for (const result of results.values()) {
          if (!result.allowed && (!mostRestrictive || result.retryAfter! > mostRestrictive.retryAfter!)) {
            mostRestrictive = result;
          }
        }

        const response = NextResponse.json(
          {
            error: 'Rate limit exceeded',
            message: 'Too many requests, please try again later',
            retryAfter: mostRestrictive?.retryAfter,
          },
          { status: 429 }
        );

        // Add rate limit headers
        if (mostRestrictive) {
          response.headers.set('X-RateLimit-Limit', mostRestrictive.limit.toString());
          response.headers.set('X-RateLimit-Remaining', mostRestrictive.remaining.toString());
          response.headers.set('X-RateLimit-Reset', Math.ceil(mostRestrictive.resetTime.getTime() / 1000).toString());
          if (mostRestrictive.retryAfter) {
            response.headers.set('Retry-After', mostRestrictive.retryAfter.toString());
          }
        }

        return response;
      }

      // Execute handler
      const response = await handler(authenticatedReq);

      // Add rate limit headers for successful requests
      const primaryResult = results.get('perUser') || results.get('perIP') || results.get('global');
      if (primaryResult) {
        response.headers.set('X-RateLimit-Limit', primaryResult.limit.toString());
        response.headers.set('X-RateLimit-Remaining', primaryResult.remaining.toString());
        response.headers.set('X-RateLimit-Reset', Math.ceil(primaryResult.resetTime.getTime() / 1000).toString());
      }

      return response;

    } catch (error) {
      console.error('Rate limiting error:', error);
      // Fail open - continue with request if rate limiting fails
      return handler(req as AuthenticatedRequest);
    }
  };
}

/**
 * Distributed rate limiter using Redis (for production)
 */
export class RedisRateLimitStore implements RateLimitStore {
  constructor(private redisClient: any) {}

  async get(key: string): Promise<RateLimitData | null> {
    try {
      const data = await this.redisClient.get(`ratelimit:${key}`);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Redis get error:', error);
      return null;
    }
  }

  async set(key: string, data: RateLimitData, ttl: number): Promise<void> {
    try {
      await this.redisClient.setex(`ratelimit:${key}`, Math.ceil(ttl / 1000), JSON.stringify(data));
    } catch (error) {
      console.error('Redis set error:', error);
    }
  }

  async increment(key: string, ttl: number): Promise<RateLimitData> {
    const redisKey = `ratelimit:${key}`;
    const now = Date.now();

    try {
      // Use Redis transaction for atomic operations
      const multi = this.redisClient.multi();
      multi.get(redisKey);
      multi.incr(`${redisKey}:count`);
      multi.expire(`${redisKey}:count`, Math.ceil(ttl / 1000));
      
      const results = await multi.exec();
      const existing = results[0][1] ? JSON.parse(results[0][1]) : null;
      const count = results[1][1];

      if (existing && now < existing.resetTime) {
        // Within existing window
        const data = { ...existing, count };
        await this.set(key, data, existing.resetTime - now);
        return data;
      } else {
        // New window
        const data: RateLimitData = {
          count: 1,
          resetTime: now + ttl,
          firstRequest: now,
        };
        await this.set(key, data, ttl);
        return data;
      }
    } catch (error) {
      console.error('Redis increment error:', error);
      // Fallback to basic increment
      return {
        count: 1,
        resetTime: now + ttl,
        firstRequest: now,
      };
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await this.redisClient.del(`ratelimit:${key}`);
      await this.redisClient.del(`ratelimit:${key}:count`);
    } catch (error) {
      console.error('Redis delete error:', error);
    }
  }

  async clear(): Promise<void> {
    try {
      const keys = await this.redisClient.keys('ratelimit:*');
      if (keys.length > 0) {
        await this.redisClient.del(...keys);
      }
    } catch (error) {
      console.error('Redis clear error:', error);
    }
  }
}

/**
 * Adaptive rate limiter that adjusts limits based on system load
 */
export class AdaptiveRateLimiter extends RateLimiter {
  private systemLoad = 0;
  private loadThresholds = {
    low: 0.3,
    medium: 0.6,
    high: 0.8,
  };

  constructor(store?: RateLimitStore) {
    super(store);
    this.startLoadMonitoring();
  }

  /**
   * Adjust rate limits based on system load
   */
  private adjustLimitsForLoad(options: RateLimitOptions): RateLimitOptions {
    const loadMultiplier = this.getLoadMultiplier();
    const adjusted: RateLimitOptions = JSON.parse(JSON.stringify(options));

    // Adjust all rate limits based on system load
    if (adjusted.global) {
      adjusted.global.maxRequests = Math.floor(adjusted.global.maxRequests * loadMultiplier);
    }
    if (adjusted.perUser) {
      adjusted.perUser.maxRequests = Math.floor(adjusted.perUser.maxRequests * loadMultiplier);
    }
    if (adjusted.perIP) {
      adjusted.perIP.maxRequests = Math.floor(adjusted.perIP.maxRequests * loadMultiplier);
    }
    if (adjusted.perTenant) {
      adjusted.perTenant.maxRequests = Math.floor(adjusted.perTenant.maxRequests * loadMultiplier);
    }

    return adjusted;
  }

  private getLoadMultiplier(): number {
    if (this.systemLoad < this.loadThresholds.low) return 1.0;
    if (this.systemLoad < this.loadThresholds.medium) return 0.8;
    if (this.systemLoad < this.loadThresholds.high) return 0.6;
    return 0.4; // High load - very restrictive
  }

  private startLoadMonitoring(): void {
    // Monitor system load every 30 seconds
    setInterval(() => {
      this.updateSystemLoad();
    }, 30000);
  }

  private updateSystemLoad(): void {
    // Simple CPU usage approximation
    // In production, use proper system monitoring
    const usage = process.cpuUsage();
    this.systemLoad = (usage.user + usage.system) / 1000000 / 30; // Rough approximation
  }

  async checkRateLimit(req: NextRequest, options: RateLimitOptions, user?: any) {
    const adjustedOptions = this.adjustLimitsForLoad(options);
    return super.checkRateLimit(req, adjustedOptions, user);
  }
}

export { RateLimiter, rateLimiter };
export default rateLimiter;

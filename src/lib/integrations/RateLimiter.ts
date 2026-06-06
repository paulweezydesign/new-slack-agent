// Rate Limiter for API Integrations
// Token bucket algorithm implementation with Redis support for distributed systems

interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
  burstCapacity?: number;
  skipFailedRequests?: boolean;
  skipSuccessfulRequests?: boolean;
}

interface RateLimitState {
  tokens: number;
  lastRefill: number;
  totalRequests: number;
  failedRequests: number;
  successfulRequests: number;
}

export class RateLimiter {
  private config: RateLimitConfig;
  private state: RateLimitState;
  private refillRate: number;
  private maxTokens: number;
  private identifier: string;

  constructor(config: RateLimitConfig, identifier: string = 'default') {
    this.config = {
      burstCapacity: config.maxRequests,
      skipFailedRequests: false,
      skipSuccessfulRequests: false,
      ...config
    };
    
    this.identifier = identifier;
    this.maxTokens = this.config.burstCapacity || this.config.maxRequests;
    this.refillRate = this.config.maxRequests / (this.config.windowMs / 1000); // tokens per second
    
    this.state = {
      tokens: this.maxTokens,
      lastRefill: Date.now(),
      totalRequests: 0,
      failedRequests: 0,
      successfulRequests: 0
    };
  }

  async checkLimit(): Promise<void> {
    await this.refillTokens();
    
    if (this.state.tokens < 1) {
      const waitTime = this.calculateWaitTime();
      throw new RateLimitExceededError(
        `Rate limit exceeded. Please wait ${Math.ceil(waitTime / 1000)} seconds.`,
        waitTime,
        this.getCurrentLimitInfo()
      );
    }
    
    this.state.tokens -= 1;
    this.state.totalRequests += 1;
  }

  async recordRequest(success: boolean): Promise<void> {
    if (success) {
      this.state.successfulRequests += 1;
    } else {
      this.state.failedRequests += 1;
    }
  }

  private async refillTokens(): Promise<void> {
    const now = Date.now();
    const timePassed = (now - this.state.lastRefill) / 1000; // seconds
    const tokensToAdd = Math.floor(timePassed * this.refillRate);
    
    if (tokensToAdd > 0) {
      this.state.tokens = Math.min(this.maxTokens, this.state.tokens + tokensToAdd);
      this.state.lastRefill = now;
    }
  }

  private calculateWaitTime(): number {
    const tokensNeeded = 1;
    const timeToRefill = (tokensNeeded / this.refillRate) * 1000; // milliseconds
    return Math.ceil(timeToRefill);
  }

  getCurrentLimitInfo(): RateLimitInfo {
    return {
      limit: this.config.maxRequests,
      remaining: Math.floor(this.state.tokens),
      reset: new Date(this.state.lastRefill + this.config.windowMs),
      retryAfter: this.state.tokens < 1 ? this.calculateWaitTime() : 0
    };
  }

  getStatistics(): RateLimitStatistics {
    return {
      totalRequests: this.state.totalRequests,
      successfulRequests: this.state.successfulRequests,
      failedRequests: this.state.failedRequests,
      currentTokens: Math.floor(this.state.tokens),
      maxTokens: this.maxTokens,
      refillRate: this.refillRate,
      successRate: this.state.totalRequests > 0 
        ? (this.state.successfulRequests / this.state.totalRequests) * 100 
        : 0
    };
  }

  reset(): void {
    this.state = {
      tokens: this.maxTokens,
      lastRefill: Date.now(),
      totalRequests: 0,
      failedRequests: 0,
      successfulRequests: 0
    };
  }
}

export interface RateLimitInfo {
  limit: number;
  remaining: number;
  reset: Date;
  retryAfter: number;
}

export interface RateLimitStatistics {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  currentTokens: number;
  maxTokens: number;
  refillRate: number;
  successRate: number;
}

export class RateLimitExceededError extends Error {
  constructor(
    message: string,
    public readonly retryAfter: number,
    public readonly limitInfo: RateLimitInfo
  ) {
    super(message);
    this.name = 'RateLimitExceededError';
  }
}

// Distributed rate limiter using Redis (for production use)
export class DistributedRateLimiter {
  private config: RateLimitConfig;
  private redisClient: any; // Redis client instance
  private keyPrefix: string;

  constructor(config: RateLimitConfig, redisClient: any, keyPrefix: string = 'rate_limit') {
    this.config = config;
    this.redisClient = redisClient;
    this.keyPrefix = keyPrefix;
  }

  async checkLimit(identifier: string): Promise<void> {
    const key = `${this.keyPrefix}:${identifier}`;
    const now = Date.now();
    const windowStart = now - this.config.windowMs;

    // Use Redis sorted set to track requests in the time window
    const pipeline = this.redisClient.pipeline();
    
    // Remove old entries
    pipeline.zremrangebyscore(key, '-inf', windowStart);
    
    // Count current requests
    pipeline.zcard(key);
    
    // Add current request
    pipeline.zadd(key, now, `${now}-${Math.random()}`);
    
    // Set expiry
    pipeline.expire(key, Math.ceil(this.config.windowMs / 1000));
    
    const results = await pipeline.exec();
    const currentRequests = results[1][1];
    
    if (currentRequests >= this.config.maxRequests) {
      // Get the oldest request to calculate retry after
      const oldestRequest = await this.redisClient.zrange(key, 0, 0, 'WITHSCORES');
      const retryAfter = oldestRequest.length > 0 
        ? Math.max(0, windowStart - parseInt(oldestRequest[1])) 
        : this.config.windowMs;
      
      throw new RateLimitExceededError(
        `Rate limit exceeded. Please wait ${Math.ceil(retryAfter / 1000)} seconds.`,
        retryAfter,
        {
          limit: this.config.maxRequests,
          remaining: 0,
          reset: new Date(now + retryAfter),
          retryAfter
        }
      );
    }
  }

  async getCurrentLimitInfo(identifier: string): Promise<RateLimitInfo> {
    const key = `${this.keyPrefix}:${identifier}`;
    const now = Date.now();
    const windowStart = now - this.config.windowMs;
    
    // Clean up old entries and count current requests
    await this.redisClient.zremrangebyscore(key, '-inf', windowStart);
    const currentRequests = await this.redisClient.zcard(key);
    
    return {
      limit: this.config.maxRequests,
      remaining: Math.max(0, this.config.maxRequests - currentRequests),
      reset: new Date(now + this.config.windowMs),
      retryAfter: 0
    };
  }

  async reset(identifier: string): Promise<void> {
    const key = `${this.keyPrefix}:${identifier}`;
    await this.redisClient.del(key);
  }
}

// Common rate limiting configurations for different services
export const commonRateLimits = {
  // Standard API calls
  api: {
    maxRequests: 100,
    windowMs: 60 * 1000 // 1 minute
  },
  
  // Authentication endpoints
  auth: {
    maxRequests: 10,
    windowMs: 60 * 1000 // 1 minute
  },
  
  // Search and heavy operations
  search: {
    maxRequests: 20,
    windowMs: 60 * 1000 // 1 minute
  },
  
  // File uploads
  upload: {
    maxRequests: 5,
    windowMs: 60 * 1000 // 1 minute
  },
  
  // Webhook endpoints
  webhook: {
    maxRequests: 50,
    windowMs: 60 * 1000 // 1 minute
  },
  
  // Third-party API calls (conservative)
  external: {
    maxRequests: 60,
    windowMs: 60 * 1000 // 1 minute
  },
  
  // High-frequency operations
  realtime: {
    maxRequests: 1000,
    windowMs: 60 * 1000 // 1 minute
  }
};

// Provider-specific rate limits
export const providerRateLimits = {
  github: {
    maxRequests: 5000,
    windowMs: 60 * 60 * 1000 // 1 hour
  },
  
  jira: {
    maxRequests: 300,
    windowMs: 60 * 1000 // 1 minute
  },
  
  slack: {
    maxRequests: 100,
    windowMs: 60 * 1000 // 1 minute
  },
  
  figma: {
    maxRequests: 100,
    windowMs: 60 * 1000 // 1 minute
  },
  
  vercel: {
    maxRequests: 100,
    windowMs: 60 * 1000 // 1 minute
  },
  
  netlify: {
    maxRequests: 500,
    windowMs: 60 * 1000 // 1 minute
  },
  
  aws: {
    maxRequests: 1000,
    windowMs: 60 * 1000 // 1 minute
  },
  
  azure: {
    maxRequests: 1000,
    windowMs: 60 * 1000 // 1 minute
  }
};
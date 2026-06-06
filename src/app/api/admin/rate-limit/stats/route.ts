import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import {
  apiRateLimiter,
  authRateLimiter,
  strictRateLimiter,
  uploadRateLimiter,
  type RateLimiter,
} from '@/lib/middleware/rateLimiting';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id || !['admin', 'security'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get rate limiting statistics
    const stats = {
      apiLimiter: getRateLimiterStats(apiRateLimiter, 'API Routes'),
      authLimiter: getRateLimiterStats(authRateLimiter, 'Authentication Routes'),
      strictLimiter: getRateLimiterStats(strictRateLimiter, 'Security Routes'),
      uploadLimiter: getRateLimiterStats(uploadRateLimiter, 'Upload Routes'),
      summary: {
        totalActiveClients: 0,
        totalRequests: 0,
        totalBlocked: 0,
        timestamp: new Date().toISOString()
      }
    };

    // Calculate summary statistics
    Object.values(stats).forEach(limiter => {
      if (limiter && typeof limiter === 'object' && 'activeClients' in limiter) {
        stats.summary.totalActiveClients += limiter.activeClients;
        stats.summary.totalRequests += limiter.totalRequests;
        stats.summary.totalBlocked += limiter.blockedRequests;
      }
    });

    return NextResponse.json(stats);
  } catch (error) {
    console.error('Rate limit stats error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function getRateLimiterStats(limiter: RateLimiter, name: string) {
  try {
    const { store, config } = limiter.getStatsInternals();
    
    if (!store || !config) {
      return {
        name,
        activeClients: 0,
        totalRequests: 0,
        blockedRequests: 0,
        windowMs: 0,
        maxRequests: 0,
        clients: []
      };
    }

    const now = Date.now();
    const activeClients = [];
    let totalRequests = 0;
    let blockedRequests = 0;

    // Iterate through store entries
    for (const [key, entry] of store.entries()) {
      if (now <= entry.resetTime) {
        activeClients.push({
          clientId: key.substring(0, 15) + '...', // Truncate for privacy
          requestCount: entry.count,
          resetTime: new Date(entry.resetTime).toISOString(),
          remaining: Math.max(0, config.maxRequests - entry.count),
          blocked: entry.count > config.maxRequests
        });
        
        totalRequests += entry.count;
        if (entry.count > config.maxRequests) {
          blockedRequests += entry.count - config.maxRequests;
        }
      }
    }

    return {
      name,
      activeClients: activeClients.length,
      totalRequests,
      blockedRequests,
      windowMs: config.windowMs,
      maxRequests: config.maxRequests,
      clients: activeClients.slice(0, 10) // Limit to first 10 for performance
    };
  } catch (error) {
    console.error(`Error getting stats for ${name}:`, error);
    return {
      name,
      activeClients: 0,
      totalRequests: 0,
      blockedRequests: 0,
      windowMs: 0,
      maxRequests: 0,
      clients: [],
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id || !['admin', 'security'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action } = body;

    switch (action) {
      case 'reset-all':
        // Reset all rate limiters
        [apiRateLimiter, authRateLimiter, strictRateLimiter, uploadRateLimiter].forEach(limiter => {
          limiter.clearAllEntries();
        });
        
        return NextResponse.json({ 
          success: true, 
          message: 'All rate limiters reset' 
        });

      case 'block-client':
        const { clientId } = body;
        if (!clientId) {
          return NextResponse.json({ error: 'Client ID required' }, { status: 400 });
        }
        
        // Block a specific client by setting their count to maximum
        [apiRateLimiter, authRateLimiter, strictRateLimiter, uploadRateLimiter].forEach(limiter => {
          const { store, config } = limiter.getStatsInternals();
          const now = Date.now();
          store.set(clientId, {
            count: config.maxRequests + 1,
            resetTime: now + config.windowMs,
            firstRequest: now,
          });
        });
        
        return NextResponse.json({ 
          success: true, 
          message: `Client ${clientId} blocked` 
        });

      default:
        return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Rate limit admin error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
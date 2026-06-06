// @ts-nocheck
import { NextRequest, NextResponse } from 'next/server';
import { AuthenticatedRequest } from '@/lib/auth/middleware';
import { validateTenant, checkTenantLimits, logTenantEvent } from '@/lib/database/tenantUtils';
import { canAccessTenant } from '@/lib/auth/utils';

/**
 * Tenant isolation error
 */
export class TenantIsolationError extends Error {
  constructor(message: string, public tenantId?: string, public userId?: string) {
    super(message);
    this.name = 'TenantIsolationError';
  }
}

/**
 * Extract tenant ID from URL path or query parameters
 */
export function extractTenantIdFromRequest(request: NextRequest): string | null {
  // Try to extract from URL path (e.g., /api/agents/[tenantId]/...)
  const pathSegments = request.nextUrl.pathname.split('/');
  const apiIndex = pathSegments.indexOf('api');
  
  if (apiIndex !== -1 && pathSegments.length > apiIndex + 2) {
    // Look for tenant ID in various positions
    const potentialTenantId = pathSegments[apiIndex + 2];
    if (potentialTenantId && potentialTenantId.match(/^[a-zA-Z0-9-_]+$/)) {
      return potentialTenantId;
    }
  }
  
  // Try to extract from query parameters
  const tenantId = request.nextUrl.searchParams.get('tenantId');
  if (tenantId) {
    return tenantId;
  }
  
  // Try to extract from request body (for POST/PUT requests)
  // Note: This would need to be handled at the route level since middleware can't read body
  
  return null;
}

/**
 * Validate tenant context and ensure proper isolation
 */
export async function validateTenantContext(
  tenantId: string,
  userId: string,
  userRole: string,
  userTenantId?: string
): Promise<void> {
  // Validate tenant exists and is active
  const tenant = await validateTenant(tenantId);
  
  if (tenant.status === 'deleted') {
    throw new TenantIsolationError(`Tenant has been deleted: ${tenantId}`, tenantId, userId);
  }
  
  if (tenant.status === 'suspended') {
    throw new TenantIsolationError(`Tenant is suspended: ${tenantId}`, tenantId, userId);
  }
  
  // Check if user can access this tenant
  if (!canAccessTenant(userRole, userTenantId, tenantId)) {
    await logTenantEvent(
      tenantId,
      'security_violation',
      'security',
      'Unauthorized tenant access attempt',
      {
        userId,
        userRole,
        userTenantId,
        attemptedTenantId: tenantId,
      },
      'warning'
    );
    
    throw new TenantIsolationError(
      `Access denied to tenant: ${tenantId}`,
      tenantId,
      userId
    );
  }
}

/**
 * Check tenant resource limits before allowing operations
 */
export async function checkTenantResourceLimits(
  tenantId: string,
  resourceType: string,
  requestedAmount: number = 1
): Promise<void> {
  const limitsCheck = await checkTenantLimits(tenantId);
  
  if (!limitsCheck.withinLimits) {
    throw new TenantIsolationError(
      `Tenant has exceeded resource limits: ${limitsCheck.violations?.join(', ')}`,
      tenantId
    );
  }
  
  // Check specific resource limits
  const tenant = await validateTenant(tenantId);
  const resourceLimitMap: Record<string, keyof typeof tenant.limits> = {
    'agents': 'maxAgents',
    'projects': 'maxProjects',
    'users': 'maxUsers',
    'tasks': 'maxConcurrentTasks',
    'workflows': 'maxWorkflowsPerProject',
    'integrations': 'maxIntegrations',
  };
  
  const limitField = resourceLimitMap[resourceType];
  if (limitField) {
    const currentLimit = tenant.limits[limitField];
    // You would need to implement current usage tracking for exact validation
    // This is a placeholder for the concept
    if (requestedAmount > currentLimit) {
      throw new TenantIsolationError(
        `Resource limit exceeded for ${resourceType}: ${requestedAmount} > ${currentLimit}`,
        tenantId
      );
    }
  }
}

/**
 * Middleware to enforce tenant isolation
 */
export function withTenantIsolation(
  handler: (req: AuthenticatedRequest & { tenantId: string }) => Promise<NextResponse>,
  options: {
    requireTenantId?: boolean;
    checkLimits?: boolean;
    resourceType?: string;
    allowCrossTenant?: boolean; // For admin operations
  } = {}
) {
  return async (req: AuthenticatedRequest): Promise<NextResponse> => {
    const {
      requireTenantId = true,
      checkLimits = false,
      resourceType,
      allowCrossTenant = false
    } = options;
    
    try {
      const user = req.user;
      if (!user) {
        return NextResponse.json(
          { error: 'Authentication required' },
          { status: 401 }
        );
      }
      
      // Extract tenant ID from request
      let tenantId = extractTenantIdFromRequest(req);
      
      // If no tenant ID in URL/query, use user's tenant ID
      if (!tenantId && user.tenantId) {
        tenantId = user.tenantId;
      }
      
      // Check if tenant ID is required
      if (requireTenantId && !tenantId) {
        return NextResponse.json(
          { error: 'Tenant ID is required' },
          { status: 400 }
        );
      }
      
      if (tenantId) {
        // Validate tenant context
        await validateTenantContext(tenantId, user.id, user.role, user.tenantId);
        
        // Check resource limits if requested
        if (checkLimits && resourceType) {
          await checkTenantResourceLimits(tenantId, resourceType);
        }
        
        // Add tenant ID to request
        (req as any).tenantId = tenantId;
      }
      
      // Call the actual handler
      return handler(req as AuthenticatedRequest & { tenantId: string });
      
    } catch (error) {
      console.error('Tenant Isolation Error:', error);
      
      if (error instanceof TenantIsolationError) {
        const status = error.message.includes('Access denied') ? 403 : 400;
        return NextResponse.json(
          { error: error.message },
          { status }
        );
      }
      
      return NextResponse.json(
        { error: 'Tenant isolation error' },
        { status: 500 }
      );
    }
  };
}

/**
 * Middleware to enforce strict tenant data isolation in database queries
 */
export function withDataIsolation<T>(
  queryBuilder: any,
  tenantId: string,
  options: {
    enforceStrictIsolation?: boolean;
    allowedCrossReferences?: string[];
  } = {}
): any {
  const { enforceStrictIsolation = true, allowedCrossReferences = [] } = options;
  
  if (enforceStrictIsolation) {
    // Ensure all queries include tenant filter
    const originalFind = queryBuilder.find?.bind(queryBuilder);
    const originalFindOne = queryBuilder.findOne?.bind(queryBuilder);
    const originalUpdate = queryBuilder.updateOne?.bind(queryBuilder);
    const originalUpdateMany = queryBuilder.updateMany?.bind(queryBuilder);
    const originalDelete = queryBuilder.deleteOne?.bind(queryBuilder);
    const originalDeleteMany = queryBuilder.deleteMany?.bind(queryBuilder);
    
    // Override find methods to always include tenantId filter
    if (originalFind) {
      queryBuilder.find = function(filter: any = {}) {
        return originalFind({ ...filter, tenantId });
      };
    }
    
    if (originalFindOne) {
      queryBuilder.findOne = function(filter: any = {}) {
        return originalFindOne({ ...filter, tenantId });
      };
    }
    
    if (originalUpdate) {
      queryBuilder.updateOne = function(filter: any = {}, update: any, options?: any) {
        return originalUpdate({ ...filter, tenantId }, update, options);
      };
    }
    
    if (originalUpdateMany) {
      queryBuilder.updateMany = function(filter: any = {}, update: any, options?: any) {
        return originalUpdateMany({ ...filter, tenantId }, update, options);
      };
    }
    
    if (originalDelete) {
      queryBuilder.deleteOne = function(filter: any = {}) {
        return originalDelete({ ...filter, tenantId });
      };
    }
    
    if (originalDeleteMany) {
      queryBuilder.deleteMany = function(filter: any = {}) {
        return originalDeleteMany({ ...filter, tenantId });
      };
    }
  }
  
  return queryBuilder;
}

/**
 * Rate limiting for tenant operations
 */
export class TenantRateLimiter {
  private static tenantRequests: Map<string, { count: number; resetTime: number }> = new Map();
  
  static isAllowed(
    tenantId: string,
    maxRequests: number = 1000,
    windowMs: number = 60 * 1000 // 1 minute
  ): boolean {
    const now = Date.now();
    const tenantData = this.tenantRequests.get(tenantId);
    
    if (!tenantData || now > tenantData.resetTime) {
      this.tenantRequests.set(tenantId, { count: 1, resetTime: now + windowMs });
      return true;
    }
    
    if (tenantData.count >= maxRequests) {
      return false;
    }
    
    tenantData.count++;
    return true;
  }
  
  static reset(tenantId: string): void {
    this.tenantRequests.delete(tenantId);
  }
  
  static getRemainingRequests(tenantId: string, maxRequests: number = 1000): number {
    const tenantData = this.tenantRequests.get(tenantId);
    if (!tenantData) return maxRequests;
    return Math.max(0, maxRequests - tenantData.count);
  }
}

/**
 * Middleware to enforce tenant-specific rate limiting
 */
export function withTenantRateLimit(
  handler: (req: AuthenticatedRequest) => Promise<NextResponse>,
  options: {
    maxRequests?: number;
    windowMs?: number;
    skipForAdmin?: boolean;
  } = {}
) {
  return async (req: AuthenticatedRequest): Promise<NextResponse> => {
    const {
      maxRequests = 1000,
      windowMs = 60 * 1000,
      skipForAdmin = true
    } = options;
    
    try {
      const user = req.user;
      if (!user) {
        return NextResponse.json(
          { error: 'Authentication required' },
          { status: 401 }
        );
      }
      
      // Skip rate limiting for admin users if configured
      if (skipForAdmin && user.role === 'admin') {
        return handler(req);
      }
      
      const tenantId = user.tenantId || extractTenantIdFromRequest(req);
      if (!tenantId) {
        return NextResponse.json(
          { error: 'Tenant ID required for rate limiting' },
          { status: 400 }
        );
      }
      
      // Check rate limit
      if (!TenantRateLimiter.isAllowed(tenantId, maxRequests, windowMs)) {
        await logTenantEvent(
          tenantId,
          'security_violation',
          'security',
          'Rate limit exceeded',
          {
            userId: user.id,
            maxRequests,
            windowMs,
            path: req.nextUrl.pathname,
          },
          'warning'
        );
        
        return NextResponse.json(
          {
            error: 'Rate limit exceeded',
            retryAfter: Math.ceil(windowMs / 1000),
          },
          {
            status: 429,
            headers: {
              'Retry-After': Math.ceil(windowMs / 1000).toString(),
              'X-RateLimit-Limit': maxRequests.toString(),
              'X-RateLimit-Remaining': TenantRateLimiter.getRemainingRequests(tenantId, maxRequests).toString(),
            },
          }
        );
      }
      
      const response = await handler(req);
      
      // Add rate limit headers to response
      response.headers.set('X-RateLimit-Limit', maxRequests.toString());
      response.headers.set('X-RateLimit-Remaining', TenantRateLimiter.getRemainingRequests(tenantId, maxRequests).toString());
      
      return response;
      
    } catch (error) {
      console.error('Rate Limiting Error:', error);
      return NextResponse.json(
        { error: 'Rate limiting error' },
        { status: 500 }
      );
    }
  };
}

/**
 * Combined middleware for complete tenant isolation
 */
export function withFullTenantIsolation(
  handler: (req: AuthenticatedRequest & { tenantId: string }) => Promise<NextResponse>,
  options: {
    requireTenantId?: boolean;
    checkLimits?: boolean;
    resourceType?: string;
    maxRequests?: number;
    windowMs?: number;
    enforceStrictDataIsolation?: boolean;
  } = {}
) {
  const rateLimitHandler = withTenantRateLimit(
    handler as any,
    {
      maxRequests: options.maxRequests,
      windowMs: options.windowMs,
    }
  );
  
  return withTenantIsolation(
    rateLimitHandler as any,
    {
      requireTenantId: options.requireTenantId,
      checkLimits: options.checkLimits,
      resourceType: options.resourceType,
    }
  );
}

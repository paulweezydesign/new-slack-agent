// @ts-nocheck
import { NextRequest, NextResponse } from 'next/server';
import { withAuth, type AuthenticatedRequest, type MiddlewareOptions } from '@/lib/auth/middleware';
import { withZeroTrust, type ZeroTrustPolicy } from './zeroTrust';
import { withRateLimit, type RateLimitOptions, commonRateLimits } from './rateLimiter';
import { auditLogger, withAuditLogging } from './auditLogger';
import { mfaService, requireMFA, type MFAMethod } from './mfa';
import { withGDPRCompliance } from './gdpr';
import { validateTenantAccess } from '@/lib/database/isolatedQuery';
import { getToken } from 'next-auth/jwt';

export interface APISecurityOptions {
  // Authentication options
  auth?: MiddlewareOptions;

  // Zero trust options
  zeroTrust?: Partial<ZeroTrustPolicy>;

  // Rate limiting options
  rateLimit?: RateLimitOptions;

  // MFA requirements
  mfa?: {
    required: boolean;
    methods?: MFAMethod[];
    sensitiveOperations?: string[]; // HTTP methods that require MFA
  };

  // Tenant isolation
  tenantIsolation?: {
    required: boolean;
    allowCrossTenant?: boolean;
    validateOwnership?: boolean;
  };

  // Audit logging
  audit?: {
    enabled: boolean;
    logLevel: 'minimal' | 'standard' | 'detailed';
    sensitiveOperations?: string[];
  };

  // GDPR compliance
  gdpr?: {
    enabled: boolean;
    trackDataAccess?: boolean;
    requireConsent?: boolean;
  };

  // Security headers
  headers?: {
    csp?: string;
    hsts?: boolean;
    frameOptions?: 'DENY' | 'SAMEORIGIN';
    contentTypeOptions?: boolean;
    xssProtection?: boolean;
  };

  // Input validation
  validation?: {
    sanitizeInput?: boolean;
    maxRequestSize?: number; // bytes
    allowedMethods?: string[];
    requireHttps?: boolean;
  };
}

export type SecurityLevel = 'low' | 'medium' | 'high' | 'critical';

/**
 * Predefined security configurations for different protection levels
 */
export const securityConfigs: Record<SecurityLevel, APISecurityOptions> = {
  low: {
    auth: { requireAuth: true },
    rateLimit: commonRateLimits.api,
    audit: { enabled: true, logLevel: 'minimal' },
    headers: { contentTypeOptions: true, xssProtection: true },
    validation: { sanitizeInput: true, maxRequestSize: 1024 * 1024 } // 1MB
  },

  medium: {
    auth: { requireAuth: true, requireEmailVerification: true },
    zeroTrust: { minTrustScore: 60 },
    rateLimit: commonRateLimits.api,
    tenantIsolation: { required: true, validateOwnership: false },
    audit: { enabled: true, logLevel: 'standard' },
    gdpr: { enabled: true, trackDataAccess: true },
    headers: {
      contentTypeOptions: true,
      xssProtection: true,
      frameOptions: 'DENY',
      hsts: true
    },
    validation: {
      sanitizeInput: true,
      maxRequestSize: 512 * 1024, // 512KB
      requireHttps: true
    }
  },

  high: {
    auth: {
      requireAuth: true,
      requireEmailVerification: true,
      requiredRoles: ['agent', 'admin']
    },
    zeroTrust: { minTrustScore: 70, requireMFA: false },
    rateLimit: commonRateLimits.sensitive,
    mfa: {
      required: false,
      sensitiveOperations: ['DELETE', 'POST'],
      methods: ['totp', 'backup_codes']
    },
    tenantIsolation: { required: true, validateOwnership: true },
    audit: {
      enabled: true,
      logLevel: 'detailed',
      sensitiveOperations: ['POST', 'PUT', 'DELETE', 'PATCH']
    },
    gdpr: { enabled: true, trackDataAccess: true, requireConsent: false },
    headers: {
      contentTypeOptions: true,
      xssProtection: true,
      frameOptions: 'DENY',
      hsts: true,
      csp: "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'"
    },
    validation: {
      sanitizeInput: true,
      maxRequestSize: 256 * 1024, // 256KB
      allowedMethods: ['GET', 'POST', 'PUT', 'DELETE'],
      requireHttps: true
    }
  },

  critical: {
    auth: {
      requireAuth: true,
      requireEmailVerification: true,
      requiredRoles: ['admin']
    },
    zeroTrust: {
      minTrustScore: 80,
      requireMFA: true,
      maxSessionAge: 240, // 4 hours
      deviceFingerprinting: true,
      anomalyDetection: true
    },
    rateLimit: {
      perUser: {
        windowMs: 60 * 60 * 1000, // 1 hour
        maxRequests: 10 // Very restrictive
      }
    },
    mfa: {
      required: true,
      methods: ['totp', 'backup_codes']
    },
    tenantIsolation: { required: true, validateOwnership: true },
    audit: {
      enabled: true,
      logLevel: 'detailed',
      sensitiveOperations: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
    },
    gdpr: { enabled: true, trackDataAccess: true, requireConsent: false },
    headers: {
      contentTypeOptions: true,
      xssProtection: true,
      frameOptions: 'DENY',
      hsts: true,
      csp: "default-src 'none'; script-src 'self'; style-src 'self'"
    },
    validation: {
      sanitizeInput: true,
      maxRequestSize: 64 * 1024, // 64KB
      allowedMethods: ['GET', 'POST', 'PUT', 'DELETE'],
      requireHttps: true
    }
  }
};

/**
 * Comprehensive API security middleware
 * Combines authentication, authorization, rate limiting, audit logging, and security headers
 */
export function withAPIProtection(
  handler: (req: AuthenticatedRequest) => Promise<NextResponse>,
  optionsOrLevel: APISecurityOptions | SecurityLevel = 'medium'
) {
  // Resolve options from security level or use provided options
  const options: APISecurityOptions = typeof optionsOrLevel === 'string'
    ? securityConfigs[optionsOrLevel]
    : optionsOrLevel;

  return async (req: NextRequest): Promise<NextResponse> => {
    const startTime = Date.now();

    try {
      // 1. Input validation
      if (options.validation) {
        await validateRequest(req, options.validation);
      }

      // 2. Authentication (includes basic auth checks)
      const authMiddleware = withAuth(async (authReq: AuthenticatedRequest) => {
        // 3. Zero Trust verification
        if (options.zeroTrust) {
          return withZeroTrust(async (ztReq: AuthenticatedRequest) => {
            // 4. Rate limiting
            if (options.rateLimit) {
              return withRateLimit(async (rlReq: AuthenticatedRequest) => {
                // 5. MFA verification (if required)
                if (options.mfa?.required || shouldRequireMFA(req, options.mfa)) {
                  return requireMFA(async (mfaReq: AuthenticatedRequest) => {
                    // 6. Tenant isolation
                    if (options.tenantIsolation?.required) {
                      await validateTenantIsolation(mfaReq, options.tenantIsolation);
                    }

                    // 7. Execute main handler
                    return executeWithSecurityWrapper(mfaReq, handler, options, startTime);
                  }, options.mfa.methods)(rlReq);
                } else {
                  // 6. Tenant isolation (no MFA)
                  if (options.tenantIsolation?.required) {
                    await validateTenantIsolation(rlReq, options.tenantIsolation);
                  }

                  // 7. Execute main handler
                  return executeWithSecurityWrapper(rlReq, handler, options, startTime);
                }
              }, options.rateLimit)(ztReq);
            } else {
              // No rate limiting, continue with MFA check
              if (options.mfa?.required || shouldRequireMFA(req, options.mfa)) {
                return requireMFA(async (mfaReq: AuthenticatedRequest) => {
                  if (options.tenantIsolation?.required) {
                    await validateTenantIsolation(mfaReq, options.tenantIsolation);
                  }
                  return executeWithSecurityWrapper(mfaReq, handler, options, startTime);
                }, options.mfa.methods)(ztReq);
              } else {
                if (options.tenantIsolation?.required) {
                  await validateTenantIsolation(ztReq, options.tenantIsolation);
                }
                return executeWithSecurityWrapper(ztReq, handler, options, startTime);
              }
            }
          }, options.zeroTrust)(authReq);
        } else {
          // No zero trust, continue with rate limiting
          if (options.rateLimit) {
            return withRateLimit(async (rlReq: AuthenticatedRequest) => {
              if (options.mfa?.required || shouldRequireMFA(req, options.mfa)) {
                return requireMFA(async (mfaReq: AuthenticatedRequest) => {
                  if (options.tenantIsolation?.required) {
                    await validateTenantIsolation(mfaReq, options.tenantIsolation);
                  }
                  return executeWithSecurityWrapper(mfaReq, handler, options, startTime);
                }, options.mfa.methods)(rlReq);
              } else {
                if (options.tenantIsolation?.required) {
                  await validateTenantIsolation(rlReq, options.tenantIsolation);
                }
                return executeWithSecurityWrapper(rlReq, handler, options, startTime);
              }
            }, options.rateLimit)(authReq);
          } else {
            // No rate limiting
            if (options.mfa?.required || shouldRequireMFA(req, options.mfa)) {
              return requireMFA(async (mfaReq: AuthenticatedRequest) => {
                if (options.tenantIsolation?.required) {
                  await validateTenantIsolation(mfaReq, options.tenantIsolation);
                }
                return executeWithSecurityWrapper(mfaReq, handler, options, startTime);
              }, options.mfa.methods)(authReq);
            } else {
              if (options.tenantIsolation?.required) {
                await validateTenantIsolation(authReq, options.tenantIsolation);
              }
              return executeWithSecurityWrapper(authReq, handler, options, startTime);
            }
          }
        }
      }, options.auth);

      return authMiddleware(req);

    } catch (error) {
      // Log security error
      const context = {
        tenantId: 'unknown',
        userId: 'unknown',
        ipAddress: getClientIP(req),
        userAgent: req.headers.get('user-agent') || 'unknown',
        method: req.method,
        endpoint: new URL(req.url).pathname
      };

      await auditLogger.logSecurity(
        context,
        'security_violation',
        {
          violationType: 'api_security_error',
          error: error instanceof Error ? error.message : 'Unknown error',
          securityLevel: typeof optionsOrLevel === 'string' ? optionsOrLevel : 'custom'
        }
      );

      return NextResponse.json(
        {
          error: 'Security validation failed',
          message: error instanceof Error ? error.message : 'Access denied'
        },
        { status: 403 }
      );
    }
  };
}

/**
 * Execute handler with security wrapper (audit logging, GDPR compliance, security headers)
 */
async function executeWithSecurityWrapper(
  req: AuthenticatedRequest,
  handler: (req: AuthenticatedRequest) => Promise<NextResponse>,
  options: APISecurityOptions,
  startTime: number
): Promise<NextResponse> {
  try {
    // Execute handler with audit logging if enabled
    let response: NextResponse;

    if (options.audit?.enabled) {
      response = await withAuditLogging(handler)(req);
    } else {
      response = await handler(req);
    }

    // Apply GDPR compliance if enabled
    if (options.gdpr?.enabled) {
      response = await withGDPRCompliance(async () => response)(req);
    }

    // Apply security headers
    if (options.headers) {
      applySecurityHeaders(response, options.headers);
    }

    // Add performance metrics
    const duration = Date.now() - startTime;
    response.headers.set('X-Response-Time', `${duration}ms`);

    return response;

  } catch (error) {
    // Log application error
    await auditLogger.logEvent(
      {
        tenantId: req.user?.tenantId || 'unknown',
        userId: req.user?.id || 'unknown',
        ipAddress: getClientIP(req),
        userAgent: req.headers.get('user-agent') || 'unknown',
        method: req.method,
        endpoint: new URL(req.url).pathname
      },
      {
        eventType: 'access_denied',
        category: 'security',
        severity: 'high',
        description: 'API handler error',
        metadata: {
          error: error instanceof Error ? error.message : 'Unknown error',
          duration: Date.now() - startTime
        }
      }
    );

    throw error;
  }
}

/**
 * Validate incoming request
 */
async function validateRequest(
  req: NextRequest,
  validation: NonNullable<APISecurityOptions['validation']>
): Promise<void> {
  // Check HTTPS requirement
  if (validation.requireHttps && !req.url.startsWith('https://') && !isLocalhost(req.url)) {
    throw new Error('HTTPS required');
  }

  // Check allowed methods
  if (validation.allowedMethods && !validation.allowedMethods.includes(req.method)) {
    throw new Error(`Method ${req.method} not allowed`);
  }

  // Check request size
  if (validation.maxRequestSize) {
    const contentLength = req.headers.get('content-length');
    if (contentLength && parseInt(contentLength) > validation.maxRequestSize) {
      throw new Error('Request too large');
    }
  }

  // Basic input sanitization
  if (validation.sanitizeInput) {
    await validateInputSafety(req);
  }
}

/**
 * Check if MFA should be required for this request
 */
function shouldRequireMFA(
  req: NextRequest,
  mfaOptions?: APISecurityOptions['mfa']
): boolean {
  if (!mfaOptions) return false;

  // Check if method requires MFA
  if (mfaOptions.sensitiveOperations?.includes(req.method)) {
    return true;
  }

  return false;
}

/**
 * Validate tenant isolation
 */
async function validateTenantIsolation(
  req: AuthenticatedRequest,
  isolation: NonNullable<APISecurityOptions['tenantIsolation']>
): Promise<void> {
  if (!req.user?.tenantId) {
    throw new Error('Tenant information required');
  }

  // Extract tenant ID from URL if present
  const url = new URL(req.url);
  const pathParts = url.pathname.split('/');
  const tenantIdInPath = pathParts.find(part => part.match(/^[a-f0-9-]{36}$/)); // UUID pattern

  if (tenantIdInPath && isolation.validateOwnership) {
    if (!validateTenantAccess(tenantIdInPath, req.user.tenantId, req.user.role)) {
      throw new Error('Access denied to tenant resources');
    }
  }
}

/**
 * Apply security headers to response
 */
function applySecurityHeaders(
  response: NextResponse,
  headers: NonNullable<APISecurityOptions['headers']>
): void {
  if (headers.csp) {
    response.headers.set('Content-Security-Policy', headers.csp);
  }

  if (headers.hsts) {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  if (headers.frameOptions) {
    response.headers.set('X-Frame-Options', headers.frameOptions);
  }

  if (headers.contentTypeOptions) {
    response.headers.set('X-Content-Type-Options', 'nosniff');
  }

  if (headers.xssProtection) {
    response.headers.set('X-XSS-Protection', '1; mode=block');
  }

  // Always set these security headers
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
}

/**
 * Validate input safety (basic XSS and injection prevention)
 */
async function validateInputSafety(req: NextRequest): Promise<void> {
  // Get request body if present
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    try {
      const contentType = req.headers.get('content-type');
      if (contentType?.includes('application/json')) {
        const body = await req.json();
        validateObjectSafety(body);
      }
    } catch (error) {
      // If we can't parse the body, let the handler deal with it
    }
  }

  // Validate URL parameters
  const url = new URL(req.url);
  url.searchParams.forEach((value, key) => {
    if (containsMaliciousPatterns(value) || containsMaliciousPatterns(key)) {
      throw new Error('Potentially malicious input detected');
    }
  });
}

/**
 * Recursively validate object for malicious patterns
 */
function validateObjectSafety(obj: any, depth: number = 0): void {
  if (depth > 10) throw new Error('Object nesting too deep');

  if (typeof obj === 'string') {
    if (containsMaliciousPatterns(obj)) {
      throw new Error('Potentially malicious input detected');
    }
  } else if (typeof obj === 'object' && obj !== null) {
    Object.keys(obj).forEach(key => {
      if (containsMaliciousPatterns(key)) {
        throw new Error('Potentially malicious key detected');
      }
      validateObjectSafety(obj[key], depth + 1);
    });
  }
}

/**
 * Check for common malicious patterns
 */
function containsMaliciousPatterns(input: string): boolean {
  const maliciousPatterns = [
    /<script/i,
    /javascript:/i,
    /on\w+\s*=/i,
    /\$\{.*\}/,
    /\{\{.*\}\}/,
    /\bEVAL\s*\(/i,
    /\bUNION\s+SELECT/i,
    /\bDROP\s+TABLE/i,
    /\bINSERT\s+INTO/i,
    /\bDELETE\s+FROM/i,
    /\bUPDATE\s+SET/i
  ];

  return maliciousPatterns.some(pattern => pattern.test(input));
}

/**
 * Get client IP address
 */
function getClientIP(req: NextRequest): string {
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
 * Check if URL is localhost
 */
function isLocalhost(url: string): boolean {
  return url.includes('localhost') || url.includes('127.0.0.1') || url.includes('::1');
}

/**
 * Quick security preset functions
 */
export const secureAPI = {
  low: (handler: (req: AuthenticatedRequest) => Promise<NextResponse>) =>
    withAPIProtection(handler, 'low'),

  medium: (handler: (req: AuthenticatedRequest) => Promise<NextResponse>) =>
    withAPIProtection(handler, 'medium'),

  high: (handler: (req: AuthenticatedRequest) => Promise<NextResponse>) =>
    withAPIProtection(handler, 'high'),

  critical: (handler: (req: AuthenticatedRequest) => Promise<NextResponse>) =>
    withAPIProtection(handler, 'critical'),

  custom: (handler: (req: AuthenticatedRequest) => Promise<NextResponse>, options: APISecurityOptions) =>
    withAPIProtection(handler, options)
};

export default withAPIProtection;

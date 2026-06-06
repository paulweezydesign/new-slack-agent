// @ts-nocheck
import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { AuthenticatedRequest } from '@/lib/auth/middleware';
import { encryptData, decryptData, generateSecureToken, sanitizeForLogging } from '@/lib/encryption';
import { UserRole } from '@/lib/models/User';

export interface SecurityContext {
  userId: string;
  tenantId?: string;
  role: UserRole;
  sessionId: string;
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
  requestId: string;
}

export interface TrustScore {
  score: number; // 0-100
  factors: {
    deviceTrust: number;
    locationTrust: number;
    behaviorTrust: number;
    timeTrust: number;
  };
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
}

export interface ZeroTrustPolicy {
  minTrustScore: number;
  requireMFA: boolean;
  allowedCountries: string[];
  blockedIPs: string[];
  maxSessionAge: number; // minutes
  deviceFingerprinting: boolean;
  anomalyDetection: boolean;
}

/**
 * Zero Trust Security Engine
 * Implements continuous verification and adaptive security
 */
class ZeroTrustEngine {
  private readonly defaultPolicy: ZeroTrustPolicy = {
    minTrustScore: 70,
    requireMFA: false,
    allowedCountries: [],
    blockedIPs: [],
    maxSessionAge: 480, // 8 hours
    deviceFingerprinting: true,
    anomalyDetection: true,
  };

  /**
   * Extract security context from request
   */
  extractSecurityContext(req: NextRequest, user?: any): SecurityContext {
    const requestId = generateSecureToken(16);
    const ipAddress = this.getClientIP(req);
    const userAgent = req.headers.get('user-agent') || 'unknown';

    return {
      userId: user?.id || 'anonymous',
      tenantId: user?.tenantId,
      role: user?.role || 'client',
      sessionId: user?.sessionId || requestId,
      ipAddress,
      userAgent,
      timestamp: new Date(),
      requestId,
    };
  }

  /**
   * Calculate trust score for request
   */
  async calculateTrustScore(
    context: SecurityContext,
    policy: Partial<ZeroTrustPolicy> = {}
  ): Promise<TrustScore> {
    const appliedPolicy = { ...this.defaultPolicy, ...policy };
    
    const factors = {
      deviceTrust: await this.calculateDeviceTrust(context),
      locationTrust: await this.calculateLocationTrust(context, appliedPolicy),
      behaviorTrust: await this.calculateBehaviorTrust(context),
      timeTrust: this.calculateTimeTrust(context),
    };

    // Weighted average calculation
    const score = Math.round(
      factors.deviceTrust * 0.3 +
      factors.locationTrust * 0.2 +
      factors.behaviorTrust * 0.3 +
      factors.timeTrust * 0.2
    );

    const riskLevel = this.determineRiskLevel(score);

    return {
      score,
      factors,
      riskLevel,
    };
  }

  /**
   * Verify request against zero trust policy
   */
  async verifyRequest(
    req: NextRequest,
    context: SecurityContext,
    policy: Partial<ZeroTrustPolicy> = {}
  ): Promise<{ allowed: boolean; reason?: string; requiresMFA?: boolean }> {
    const appliedPolicy = { ...this.defaultPolicy, ...policy };
    
    // Check blocked IPs
    if (appliedPolicy.blockedIPs.includes(context.ipAddress)) {
      await this.logSecurityEvent('blocked_ip', context, { ip: context.ipAddress });
      return { allowed: false, reason: 'IP address blocked' };
    }

    // Check country restrictions
    if (appliedPolicy.allowedCountries.length > 0) {
      const country = await this.getCountryFromIP(context.ipAddress);
      if (country && !appliedPolicy.allowedCountries.includes(country)) {
        await this.logSecurityEvent('blocked_country', context, { country });
        return { allowed: false, reason: 'Access restricted from this location' };
      }
    }

    // Calculate trust score
    const trustScore = await this.calculateTrustScore(context, appliedPolicy);
    
    // Check minimum trust score
    if (trustScore.score < appliedPolicy.minTrustScore) {
      await this.logSecurityEvent('low_trust_score', context, { trustScore });
      
      if (trustScore.riskLevel === 'critical') {
        return { allowed: false, reason: 'Security risk detected' };
      }
      
      // Require additional verification for medium/high risk
      return { 
        allowed: true, 
        requiresMFA: true, 
        reason: 'Additional verification required' 
      };
    }

    // Check session age
    const sessionAge = Date.now() - context.timestamp.getTime();
    if (sessionAge > appliedPolicy.maxSessionAge * 60000) {
      await this.logSecurityEvent('session_expired', context, { sessionAge });
      return { allowed: false, reason: 'Session expired - please re-authenticate' };
    }

    await this.logSecurityEvent('access_granted', context, { trustScore });
    return { allowed: true };
  }

  /**
   * Calculate device trust score
   */
  private async calculateDeviceTrust(context: SecurityContext): Promise<number> {
    let score = 50; // Base score

    // Check device fingerprint consistency
    const deviceFingerprint = await this.getDeviceFingerprint(context);
    const knownDevice = await this.isKnownDevice(context.userId, deviceFingerprint);
    
    if (knownDevice) {
      score += 30;
    } else {
      score -= 10; // New device penalty
    }

    // User agent analysis
    if (this.isValidUserAgent(context.userAgent)) {
      score += 10;
    } else {
      score -= 20; // Suspicious user agent
    }

    // Browser security features
    if (this.hasSecurityHeaders(context.userAgent)) {
      score += 10;
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Calculate location trust score
   */
  private async calculateLocationTrust(
    context: SecurityContext,
    policy: ZeroTrustPolicy
  ): Promise<number> {
    let score = 70; // Base score

    try {
      const location = await this.getLocationInfo(context.ipAddress);
      
      // Check for VPN/Proxy
      if (location.isVPN || location.isProxy) {
        score -= 30;
      }

      // Check for known location
      const knownLocation = await this.isKnownLocation(context.userId, context.ipAddress);
      if (knownLocation) {
        score += 20;
      }

      // Distance from usual location
      const distanceScore = await this.calculateLocationDistance(context.userId, location);
      score += distanceScore;

    } catch (error) {
      console.error('Location trust calculation failed:', error);
      score = 50; // Default to medium trust
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Calculate behavior trust score
   */
  private async calculateBehaviorTrust(context: SecurityContext): Promise<number> {
    let score = 60; // Base score

    try {
      // Analyze request patterns
      const patterns = await this.analyzeRequestPatterns(context.userId);
      
      // Check for unusual activity
      if (patterns.isUnusualTime) score -= 15;
      if (patterns.highFrequency) score -= 20;
      if (patterns.consistentBehavior) score += 20;
      
      // Failed login attempts
      const failedAttempts = await this.getRecentFailedAttempts(context.userId);
      if (failedAttempts > 0) {
        score -= failedAttempts * 5;
      }

    } catch (error) {
      console.error('Behavior trust calculation failed:', error);
      score = 50; // Default to medium trust
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Calculate time-based trust score
   */
  private calculateTimeTrust(context: SecurityContext): number {
    const hour = context.timestamp.getHours();
    
    // Business hours get higher trust (9 AM - 5 PM)
    if (hour >= 9 && hour <= 17) {
      return 80;
    }
    
    // Evening hours (6 PM - 11 PM)
    if (hour >= 18 && hour <= 23) {
      return 60;
    }
    
    // Night hours (12 AM - 8 AM)
    return 40;
  }

  /**
   * Determine risk level from trust score
   */
  private determineRiskLevel(score: number): TrustScore['riskLevel'] {
    if (score >= 80) return 'low';
    if (score >= 60) return 'medium';
    if (score >= 40) return 'high';
    return 'critical';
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
      'unknown'
    );
  }

  /**
   * Generate device fingerprint
   */
  private async getDeviceFingerprint(context: SecurityContext): Promise<string> {
    const data = `${context.userAgent}|${context.ipAddress}`;
    return Buffer.from(data).toString('base64');
  }

  /**
   * Check if device is known
   */
  private async isKnownDevice(userId: string, fingerprint: string): Promise<boolean> {
    // Implementation would check against stored device fingerprints
    // For now, return false (new device)
    return false;
  }

  /**
   * Validate user agent
   */
  private isValidUserAgent(userAgent: string): boolean {
    const validPatterns = [
      /Mozilla\/5\.0/,
      /Chrome\/\d+/,
      /Safari\/\d+/,
      /Firefox\/\d+/,
      /Edge\/\d+/
    ];
    
    return validPatterns.some(pattern => pattern.test(userAgent));
  }

  /**
   * Check for security headers
   */
  private hasSecurityHeaders(userAgent: string): boolean {
    // This would typically check request headers, but user agent gives us browser info
    return userAgent.includes('Chrome') || userAgent.includes('Firefox') || userAgent.includes('Safari');
  }

  /**
   * Get location information from IP
   */
  private async getLocationInfo(ip: string): Promise<any> {
    // Mock implementation - in production, use IP geolocation service
    return {
      country: 'US',
      city: 'Unknown',
      isVPN: false,
      isProxy: false,
      latitude: 0,
      longitude: 0
    };
  }

  /**
   * Check if location is known for user
   */
  private async isKnownLocation(userId: string, ip: string): Promise<boolean> {
    // Implementation would check against user's known locations/IPs
    return false;
  }

  /**
   * Calculate distance-based trust score
   */
  private async calculateLocationDistance(userId: string, location: any): Promise<number> {
    // Implementation would calculate distance from user's typical locations
    return 0; // Neutral for now
  }

  /**
   * Analyze user request patterns
   */
  private async analyzeRequestPatterns(userId: string): Promise<any> {
    // Mock implementation - would analyze user's typical behavior
    return {
      isUnusualTime: false,
      highFrequency: false,
      consistentBehavior: true
    };
  }

  /**
   * Get recent failed login attempts
   */
  private async getRecentFailedAttempts(userId: string): Promise<number> {
    // Implementation would check failed login attempts from logs
    return 0;
  }

  /**
   * Get country from IP address
   */
  private async getCountryFromIP(ip: string): Promise<string | null> {
    // Mock implementation - use IP geolocation service
    return 'US';
  }

  /**
   * Log security event
   */
  private async logSecurityEvent(
    event: string,
    context: SecurityContext,
    metadata?: any
  ): Promise<void> {
    const logEntry = {
      timestamp: new Date().toISOString(),
      event,
      userId: context.userId,
      tenantId: context.tenantId,
      requestId: context.requestId,
      ipAddress: context.ipAddress,
      userAgent: sanitizeForLogging({ userAgent: context.userAgent }).userAgent,
      metadata: sanitizeForLogging(metadata || {}),
    };

    console.log('Security Event:', JSON.stringify(logEntry, null, 2));
    
    // In production, send to security logging system
    // await SecurityLogger.log(logEntry);
  }
}

const zeroTrustEngine = new ZeroTrustEngine();

/**
 * Zero Trust Middleware
 * Implements continuous verification for API routes
 */
export function withZeroTrust(
  handler: (req: AuthenticatedRequest) => Promise<NextResponse>,
  policy?: Partial<ZeroTrustPolicy>
) {
  return async (req: NextRequest): Promise<NextResponse> => {
    try {
      // Get authentication token
      const token = await getToken({
        req,
        secret: process.env.NEXTAUTH_SECRET,
      });

      // Extract security context
      const context = zeroTrustEngine.extractSecurityContext(req, token);

      // Verify request against zero trust policy
      const verification = await zeroTrustEngine.verifyRequest(req, context, policy);

      if (!verification.allowed) {
        return NextResponse.json(
          { 
            error: 'Access denied', 
            reason: verification.reason,
            requestId: context.requestId
          },
          { status: 403 }
        );
      }

      // Add security context to request
      const authenticatedReq = req as AuthenticatedRequest;
      authenticatedReq.user = token ? {
        id: token.sub!,
        email: token.email!,
        name: token.name!,
        role: token.role as UserRole,
        tenantId: token.tenantId as string,
        isEmailVerified: token.isEmailVerified as boolean,
      } : undefined;

      // Add security headers to response
      const response = await handler(authenticatedReq);
      
      // Set security headers
      response.headers.set('X-Request-ID', context.requestId);
      response.headers.set('X-Content-Type-Options', 'nosniff');
      response.headers.set('X-Frame-Options', 'DENY');
      response.headers.set('X-XSS-Protection', '1; mode=block');
      response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
      response.headers.set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');

      // Add CSRF protection for state-changing requests
      if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
        response.headers.set('X-CSRF-Protection', '1');
      }

      return response;

    } catch (error) {
      console.error('Zero Trust middleware error:', error);
      return NextResponse.json(
        { error: 'Security verification failed' },
        { status: 500 }
      );
    }
  };
}

/**
 * Enhanced security middleware with adaptive policies
 */
export function withAdaptiveSecurity(
  handler: (req: AuthenticatedRequest) => Promise<NextResponse>,
  getPolicyForTenant?: (tenantId: string) => Promise<Partial<ZeroTrustPolicy>>
) {
  return withZeroTrust(async (req: AuthenticatedRequest) => {
    // Get tenant-specific policy if applicable
    let policy: Partial<ZeroTrustPolicy> = {};
    
    if (getPolicyForTenant && req.user?.tenantId) {
      policy = await getPolicyForTenant(req.user.tenantId);
    }

    return withZeroTrust(handler, policy)(req);
  });
}

export { zeroTrustEngine };

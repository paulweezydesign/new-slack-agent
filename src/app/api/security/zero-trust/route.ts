import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { zeroTrustEngine } from '@/lib/security/zeroTrust';
import { auditLogger } from '@/lib/security/auditLogger';
import type { AuditContext } from '@/lib/security/auditLogger';

function zeroTrustAuditContext(request: NextRequest, userId: string): AuditContext {
  const forwarded = request.headers.get('x-forwarded-for');
  const firstForwarded = forwarded?.split(',')[0];
  const ip =
    firstForwarded?.trim() ||
    request.headers.get('x-real-ip') ||
    '127.0.0.1';
  return {
    userId,
    ipAddress: ip,
    userAgent: request.headers.get('user-agent') || 'unknown',
    method: request.method,
    endpoint: request.nextUrl.pathname,
  };
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only allow admin users to view zero trust policies
    if (session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const searchParams = request.nextUrl.searchParams;
    const action = searchParams.get('action');

    switch (action) {
      case 'trust-score':
        const context = zeroTrustEngine.extractSecurityContext(request, session.user);
        const trustScore = await zeroTrustEngine.calculateTrustScore(context);
        
        return NextResponse.json({
          trustScore,
          context: {
            userId: context.userId,
            ipAddress: context.ipAddress,
            timestamp: context.timestamp,
            requestId: context.requestId
          }
        });

      case 'policies':
        // Return available zero trust policies
        return NextResponse.json({
          defaultPolicy: {
            minTrustScore: 70,
            requireMFA: false,
            allowedCountries: [],
            blockedIPs: [],
            maxSessionAge: 480,
            deviceFingerprinting: true,
            anomalyDetection: true
          },
          tenantPolicies: await getTenantPolicies(),
          policyTemplates: getPolicyTemplates()
        });

      case 'risk-assessment':
        const riskContext = zeroTrustEngine.extractSecurityContext(request, session.user);
        const riskScore = await zeroTrustEngine.calculateTrustScore(riskContext);
        const verification = await zeroTrustEngine.verifyRequest(request, riskContext);
        
        return NextResponse.json({
          riskAssessment: {
            trustScore: riskScore,
            verification,
            recommendations: generateSecurityRecommendations(riskScore)
          }
        });

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Zero Trust API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only allow admin users to modify zero trust policies
    if (session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { action, ...data } = await request.json();

    switch (action) {
      case 'update-policy':
        const { tenantId, policy } = data;
        
        // Validate policy
        const validatedPolicy = validateZeroTrustPolicy(policy);
        if (!validatedPolicy.valid) {
          return NextResponse.json({ 
            error: 'Invalid policy', 
            details: validatedPolicy.errors 
          }, { status: 400 });
        }

        // Update tenant policy
        await updateTenantPolicy(tenantId, policy);

        await auditLogger.logSystemChange(
          zeroTrustAuditContext(request, session.user.id),
          'zero-trust-policy-updated',
          'zero-trust-policy',
          tenantId || 'global',
          {},
          policy
        );

        return NextResponse.json({ success: true });

      case 'block-ip':
        const { ipAddress, reason } = data;
        
        if (!ipAddress) {
          return NextResponse.json({ error: 'IP address required' }, { status: 400 });
        }

        await blockIPAddress(ipAddress, reason, session.user.id);
        
        await auditLogger.logEvent(zeroTrustAuditContext(request, session.user.id), {
          eventType: 'ip_blocked',
          category: 'security',
          description: `IP address blocked: ${ipAddress}`,
          metadata: { ipAddress, reason },
        });

        return NextResponse.json({ success: true });

      case 'unblock-ip':
        const { ipToUnblock } = data;
        
        if (!ipToUnblock) {
          return NextResponse.json({ error: 'IP address required' }, { status: 400 });
        }

        await unblockIPAddress(ipToUnblock, session.user.id);

        await auditLogger.logEvent(zeroTrustAuditContext(request, session.user.id), {
          eventType: 'system_config_changed',
          category: 'system',
          severity: 'medium',
          description: `IP address unblocked: ${ipToUnblock}`,
          metadata: { ipAddress: ipToUnblock },
          tags: ['security', 'ip-unblocked'],
          complianceFlags: ['audit']
        });

        return NextResponse.json({ success: true });

      case 'simulate-threat':
        // For testing and demonstrations
        const { threatType } = data;
        
        const simulation = await simulateThreatScenario(threatType, session.user.id);
        
        await auditLogger.logEvent(zeroTrustAuditContext(request, session.user.id), {
          eventType: 'suspicious_activity',
          category: 'security',
          description: 'Zero trust threat simulation executed',
          metadata: { threatType, simulation },
        });

        return NextResponse.json({ simulation });

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Zero Trust API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Helper functions

async function getTenantPolicies() {
  // In production, this would fetch from database
  return {
    'enterprise': {
      minTrustScore: 85,
      requireMFA: true,
      allowedCountries: ['US', 'CA', 'GB'],
      maxSessionAge: 240, // 4 hours
      deviceFingerprinting: true,
      anomalyDetection: true
    },
    'standard': {
      minTrustScore: 70,
      requireMFA: false,
      allowedCountries: [],
      maxSessionAge: 480, // 8 hours
      deviceFingerprinting: true,
      anomalyDetection: false
    }
  };
}

function getPolicyTemplates() {
  return {
    'high-security': {
      name: 'High Security',
      description: 'Maximum security for sensitive operations',
      policy: {
        minTrustScore: 90,
        requireMFA: true,
        allowedCountries: ['US'],
        maxSessionAge: 120, // 2 hours
        deviceFingerprinting: true,
        anomalyDetection: true
      }
    },
    'standard-security': {
      name: 'Standard Security',
      description: 'Balanced security for general use',
      policy: {
        minTrustScore: 70,
        requireMFA: false,
        allowedCountries: [],
        maxSessionAge: 480, // 8 hours
        deviceFingerprinting: true,
        anomalyDetection: true
      }
    },
    'development': {
      name: 'Development',
      description: 'Relaxed security for development environments',
      policy: {
        minTrustScore: 50,
        requireMFA: false,
        allowedCountries: [],
        maxSessionAge: 1440, // 24 hours
        deviceFingerprinting: false,
        anomalyDetection: false
      }
    }
  };
}

function validateZeroTrustPolicy(policy: any) {
  const errors: string[] = [];

  if (typeof policy.minTrustScore !== 'number' || policy.minTrustScore < 0 || policy.minTrustScore > 100) {
    errors.push('minTrustScore must be a number between 0 and 100');
  }

  if (typeof policy.requireMFA !== 'boolean') {
    errors.push('requireMFA must be a boolean');
  }

  if (!Array.isArray(policy.allowedCountries)) {
    errors.push('allowedCountries must be an array');
  }

  if (!Array.isArray(policy.blockedIPs)) {
    errors.push('blockedIPs must be an array');
  }

  if (typeof policy.maxSessionAge !== 'number' || policy.maxSessionAge <= 0) {
    errors.push('maxSessionAge must be a positive number');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

async function updateTenantPolicy(tenantId: string, policy: any) {
  // In production, this would update the database
  console.log(`Updating zero trust policy for tenant ${tenantId}:`, policy);
}

async function blockIPAddress(ipAddress: string, reason: string, userId: string) {
  // In production, this would update IP blacklist
  console.log(`Blocking IP ${ipAddress} - Reason: ${reason} - By: ${userId}`);
}

async function unblockIPAddress(ipAddress: string, userId: string) {
  // In production, this would remove from IP blacklist
  console.log(`Unblocking IP ${ipAddress} - By: ${userId}`);
}

async function simulateThreatScenario(threatType: string, userId: string) {
  const scenarios = {
    'brute-force': {
      description: 'Simulated brute force attack',
      riskLevel: 'high',
      recommendedActions: ['Enable rate limiting', 'Require MFA', 'Block suspicious IPs']
    },
    'suspicious-location': {
      description: 'Access from unusual geographic location',
      riskLevel: 'medium',
      recommendedActions: ['Verify user identity', 'Require additional authentication']
    },
    'device-anomaly': {
      description: 'Access from unrecognized device',
      riskLevel: 'medium',
      recommendedActions: ['Device verification required', 'Enhanced monitoring']
    },
    'time-anomaly': {
      description: 'Access at unusual time',
      riskLevel: 'low',
      recommendedActions: ['Monitor for additional suspicious activity']
    }
  };

  return scenarios[threatType as keyof typeof scenarios] || {
    description: 'Unknown threat type',
    riskLevel: 'unknown',
    recommendedActions: ['Review threat parameters']
  };
}

function generateSecurityRecommendations(trustScore: any) {
  const recommendations: string[] = [];

  if (trustScore.score < 70) {
    recommendations.push('Consider requiring multi-factor authentication');
  }

  if (trustScore.factors.deviceTrust < 50) {
    recommendations.push('Implement device fingerprinting and registration');
  }

  if (trustScore.factors.locationTrust < 50) {
    recommendations.push('Review geographic access policies');
  }

  if (trustScore.factors.behaviorTrust < 50) {
    recommendations.push('Enable enhanced behavior monitoring');
  }

  if (trustScore.riskLevel === 'critical' || trustScore.riskLevel === 'high') {
    recommendations.push('Consider blocking access until risk is mitigated');
  }

  if (recommendations.length === 0) {
    recommendations.push('Security posture is good - maintain current policies');
  }

  return recommendations;
}

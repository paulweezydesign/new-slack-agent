// @ts-nocheck
import { NextRequest } from 'next/server';
import { AuditLog, type IAuditLog, type AuditEventType, type AuditCategory, type AuditSeverity, type AuditRiskLevel } from '@/lib/models/AuditLog';
import { sanitizeForLogging } from '@/lib/encryption';
import connectToDatabase from '@/lib/mongodb';

export interface AuditContext {
  tenantId?: string;
  userId?: string;
  sessionId?: string;
  requestId?: string;
  correlationId?: string;
  ipAddress: string;
  userAgent: string;
  method?: string;
  endpoint?: string;
  statusCode?: number;
}

export interface AuditEventData {
  eventType: AuditEventType;
  category: AuditCategory;
  severity?: AuditSeverity;
  riskLevel?: AuditRiskLevel;
  description: string;
  resource?: string;
  resourceId?: string;
  resourceType?: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  changedFields?: string[];
  metadata?: Record<string, any>;
  tags?: string[];
  duration?: number;
  complianceFlags?: string[];
}

/**
 * Advanced Audit Logging Service
 * Provides comprehensive security and compliance logging
 */
class AuditLoggerService {
  private readonly defaultRetentionDays = 2555; // 7 years for compliance
  private readonly criticalRetentionDays = 3650; // 10 years for critical events
  
  /**
   * Extract audit context from HTTP request
   */
  extractContext(req: NextRequest, user?: any): AuditContext {
    const ipAddress = this.getClientIP(req);
    const userAgent = req.headers.get('user-agent') || 'unknown';
    const url = new URL(req.url);
    
    return {
      tenantId: user?.tenantId,
      userId: user?.id,
      sessionId: user?.sessionId || req.headers.get('x-session-id') || undefined,
      requestId: req.headers.get('x-request-id') || undefined,
      correlationId: req.headers.get('x-correlation-id') || undefined,
      ipAddress,
      userAgent,
      method: req.method,
      endpoint: url.pathname,
    };
  }
  
  /**
   * Log an audit event
   */
  async logEvent(
    context: AuditContext,
    eventData: AuditEventData
  ): Promise<void> {
    try {
      await connectToDatabase();
      
      // Determine retention period based on severity and compliance requirements
      const retentionDays = this.getRetentionPeriod(eventData.severity, eventData.category);
      const retainUntil = new Date(Date.now() + retentionDays * 24 * 60 * 60 * 1000);
      
      // Sanitize sensitive data
      const sanitizedOldValues = eventData.oldValues ? 
        sanitizeForLogging(eventData.oldValues) : undefined;
      const sanitizedNewValues = eventData.newValues ? 
        sanitizeForLogging(eventData.newValues) : undefined;
      const sanitizedMetadata = eventData.metadata ? 
        sanitizeForLogging(eventData.metadata) : {};
      
      // Create audit log entry
      const auditData: Partial<IAuditLog> = {
        ...eventData,
        ...context,
        severity: eventData.severity || this.determineSeverity(eventData.eventType),
        riskLevel: eventData.riskLevel || this.determineRiskLevel(eventData.eventType),
        oldValues: sanitizedOldValues,
        newValues: sanitizedNewValues,
        metadata: sanitizedMetadata,
        tags: eventData.tags || [],
        complianceFlags: eventData.complianceFlags || this.getComplianceFlags(eventData.category),
        retainUntil,
        timestamp: new Date(),
      };
      
      // Add geolocation if IP is not local
      if (context.ipAddress && !this.isLocalIP(context.ipAddress)) {
        auditData.location = await this.getLocationFromIP(context.ipAddress);
      }
      
      await AuditLog.logEvent(auditData);
      
      // Handle high-risk events immediately
      if (auditData.riskLevel === 'critical' || auditData.severity === 'critical') {
        await this.handleCriticalEvent(auditData);
      }
      
    } catch (error) {
      // Fallback logging - should never fail silently
      console.error('Audit logging failed:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        eventType: eventData.eventType,
        tenantId: context.tenantId,
        userId: context.userId,
        timestamp: new Date().toISOString()
      });
    }
  }
  
  /**
   * Log authentication events
   */
  async logAuth(
    context: AuditContext,
    eventType: 'user_login' | 'user_logout' | 'user_login_failed' | 'mfa_verification_failed',
    details: {
      email?: string;
      reason?: string;
      mfaMethod?: string;
      attempts?: number;
    } = {}
  ): Promise<void> {
    const severity: AuditSeverity = eventType.includes('failed') ? 'high' : 'medium';
    const riskLevel: AuditRiskLevel = eventType.includes('failed') ? 'high' : 'low';
    
    await this.logEvent(context, {
      eventType,
      category: 'authentication',
      severity,
      riskLevel,
      description: this.getAuthDescription(eventType, details),
      metadata: {
        email: details.email,
        reason: details.reason,
        mfaMethod: details.mfaMethod,
        attempts: details.attempts,
      },
      tags: ['authentication', eventType],
      complianceFlags: ['audit', 'security']
    });
  }
  
  /**
   * Log data access events
   */
  async logDataAccess(
    context: AuditContext,
    operation: 'create' | 'read' | 'update' | 'delete' | 'export',
    resourceType: string,
    resourceId: string,
    details: {
      oldValues?: Record<string, any>;
      newValues?: Record<string, any>;
      changedFields?: string[];
      recordCount?: number;
      exportFormat?: string;
    } = {}
  ): Promise<void> {
    const eventType = `data_${operation}` as AuditEventType;
    const severity: AuditSeverity = operation === 'delete' || operation === 'export' ? 'high' : 'medium';
    
    await this.logEvent(context, {
      eventType,
      category: 'data',
      severity,
      description: `${operation.charAt(0).toUpperCase() + operation.slice(1)} ${resourceType}`,
      resource: resourceType,
      resourceId,
      resourceType,
      oldValues: details.oldValues,
      newValues: details.newValues,
      changedFields: details.changedFields,
      metadata: {
        operation,
        recordCount: details.recordCount,
        exportFormat: details.exportFormat,
      },
      tags: ['data', operation, resourceType],
      complianceFlags: ['audit', 'data-protection']
    });
  }
  
  /**
   * Log security events
   */
  async logSecurity(
    context: AuditContext,
    eventType: 'security_violation' | 'suspicious_activity' | 'rate_limit_exceeded' | 'ip_blocked',
    details: {
      violationType?: string;
      threatLevel?: string;
      blockedReason?: string;
      rateLimit?: string;
      threshold?: number;
      actual?: number;
    } = {}
  ): Promise<void> {
    await this.logEvent(context, {
      eventType,
      category: 'security',
      severity: 'high',
      riskLevel: 'high',
      description: this.getSecurityDescription(eventType, details),
      metadata: details,
      tags: ['security', eventType, 'threat'],
      complianceFlags: ['security', 'audit', 'incident']
    });
  }
  
  /**
   * Log system configuration changes
   */
  async logSystemChange(
    context: AuditContext,
    changeType: string,
    resourceType: string,
    resourceId: string,
    oldValues: Record<string, any>,
    newValues: Record<string, any>
  ): Promise<void> {
    const changedFields = Object.keys(newValues).filter(
      key => JSON.stringify(oldValues[key]) !== JSON.stringify(newValues[key])
    );
    
    await this.logEvent(context, {
      eventType: 'system_config_changed',
      category: 'system',
      severity: 'medium',
      description: `${changeType} configuration changed for ${resourceType}`,
      resource: resourceType,
      resourceId,
      resourceType,
      oldValues,
      newValues,
      changedFields,
      metadata: { changeType },
      tags: ['system', 'configuration', changeType],
      complianceFlags: ['audit', 'configuration']
    });
  }
  
  /**
   * Get audit logs for a tenant
   */
  async getTenantLogs(
    tenantId: string,
    options: {
      category?: AuditCategory;
      severity?: AuditSeverity;
      startDate?: Date;
      endDate?: Date;
      limit?: number;
      skip?: number;
    } = {}
  ): Promise<IAuditLog[]> {
    await connectToDatabase();
    return AuditLog.findByTenant(tenantId, options);
  }
  
  /**
   * Get security events for analysis
   */
  async getSecurityEvents(tenantId: string, hours: number = 24): Promise<IAuditLog[]> {
    await connectToDatabase();
    return AuditLog.getSecurityEvents(tenantId, hours);
  }
  
  /**
   * Get user activity summary
   */
  async getUserActivity(userId: string, days: number = 30): Promise<any> {
    await connectToDatabase();
    return AuditLog.getUserActivity(userId, days);
  }
  
  /**
   * Check for suspicious patterns
   */
  async detectSuspiciousActivity(
    tenantId: string,
    hours: number = 24
  ): Promise<{
    suspiciousIPs: string[];
    failedLoginPatterns: any[];
    unusualDataAccess: any[];
    riskScore: number;
  }> {
    await connectToDatabase();
    
    const startDate = new Date(Date.now() - hours * 60 * 60 * 1000);
    
    // Detect suspicious IPs with multiple failed logins
    const suspiciousIPs = await AuditLog.aggregate([
      {
        $match: {
          tenantId,
          eventType: 'user_login_failed',
          timestamp: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$ipAddress',
          count: { $sum: 1 },
          users: { $addToSet: '$userId' }
        }
      },
      {
        $match: { count: { $gte: 5 } }
      },
      {
        $project: { _id: 1 }
      }
    ]).then(results => results.map(r => r._id));
    
    // Detect failed login patterns
    const failedLoginPatterns = await AuditLog.aggregate([
      {
        $match: {
          tenantId,
          eventType: 'user_login_failed',
          timestamp: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: { userId: '$userId', ipAddress: '$ipAddress' },
          count: { $sum: 1 },
          times: { $push: '$timestamp' }
        }
      },
      {
        $match: { count: { $gte: 3 } }
      }
    ]);
    
    // Detect unusual data access patterns
    const unusualDataAccess = await AuditLog.aggregate([
      {
        $match: {
          tenantId,
          category: 'data',
          timestamp: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: { userId: '$userId', resourceType: '$resourceType' },
          count: { $sum: 1 },
          operations: { $addToSet: '$eventType' }
        }
      },
      {
        $match: {
          $or: [
            { count: { $gte: 100 } }, // High volume
            { 'operations.data_export': { $exists: true } } // Data exports
          ]
        }
      }
    ]);
    
    // Calculate risk score
    const riskScore = Math.min(100, 
      suspiciousIPs.length * 20 + 
      failedLoginPatterns.length * 15 + 
      unusualDataAccess.length * 10
    );
    
    return {
      suspiciousIPs,
      failedLoginPatterns,
      unusualDataAccess,
      riskScore
    };
  }
  
  // Private helper methods
  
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
  
  private determineSeverity(eventType: AuditEventType): AuditSeverity {
    const criticalEvents = ['security_violation', 'data_deleted', 'account_locked', 'ip_blocked'];
    const highEvents = ['user_login_failed', 'access_denied', 'mfa_verification_failed', 'data_exported'];
    const mediumEvents = ['user_login', 'data_updated', 'permission_changed'];
    
    if (criticalEvents.some(e => eventType.includes(e))) return 'critical';
    if (highEvents.some(e => eventType.includes(e))) return 'high';
    if (mediumEvents.some(e => eventType.includes(e))) return 'medium';
    return 'low';
  }
  
  private determineRiskLevel(eventType: AuditEventType): AuditRiskLevel {
    const criticalRisk = ['security_violation', 'suspicious_activity'];
    const highRisk = ['user_login_failed', 'mfa_verification_failed', 'data_deleted'];
    const mediumRisk = ['access_denied', 'data_exported', 'ip_blocked'];
    
    if (criticalRisk.some(e => eventType.includes(e))) return 'critical';
    if (highRisk.some(e => eventType.includes(e))) return 'high';
    if (mediumRisk.some(e => eventType.includes(e))) return 'medium';
    return 'low';
  }
  
  private getRetentionPeriod(severity?: AuditSeverity, category?: AuditCategory): number {
    if (severity === 'critical' || category === 'security') {
      return this.criticalRetentionDays;
    }
    return this.defaultRetentionDays;
  }
  
  private getComplianceFlags(category: AuditCategory): string[] {
    const flags = ['audit'];
    
    switch (category) {
      case 'authentication':
      case 'authorization':
        flags.push('security', 'access-control');
        break;
      case 'data':
        flags.push('data-protection', 'gdpr');
        break;
      case 'security':
        flags.push('security', 'incident');
        break;
      case 'compliance':
        flags.push('compliance', 'gdpr');
        break;
    }
    
    return flags;
  }
  
  private getAuthDescription(
    eventType: string, 
    details: { email?: string; reason?: string; mfaMethod?: string; attempts?: number }
  ): string {
    switch (eventType) {
      case 'user_login':
        return `User ${details.email || 'unknown'} logged in successfully`;
      case 'user_logout':
        return `User ${details.email || 'unknown'} logged out`;
      case 'user_login_failed':
        return `Failed login attempt for ${details.email || 'unknown'}${details.reason ? `: ${details.reason}` : ''}`;
      case 'mfa_verification_failed':
        return `MFA verification failed for ${details.email || 'unknown'} using ${details.mfaMethod || 'unknown'} method`;
      default:
        return eventType;
    }
  }
  
  private getSecurityDescription(
    eventType: string,
    details: { violationType?: string; threatLevel?: string; blockedReason?: string; rateLimit?: string }
  ): string {
    switch (eventType) {
      case 'security_violation':
        return `Security violation detected: ${details.violationType || 'unknown'} (threat level: ${details.threatLevel || 'unknown'})`;
      case 'suspicious_activity':
        return `Suspicious activity detected`;
      case 'rate_limit_exceeded':
        return `Rate limit exceeded: ${details.rateLimit || 'unknown'}`;
      case 'ip_blocked':
        return `IP address blocked: ${details.blockedReason || 'unknown'}`;
      default:
        return eventType;
    }
  }
  
  private isLocalIP(ip: string): boolean {
    return ip === '127.0.0.1' || ip === '::1' || ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('172.');
  }
  
  private async getLocationFromIP(ip: string): Promise<{ country: string; city: string } | undefined> {
    // In production, integrate with IP geolocation service
    // For now, return undefined to avoid external dependencies
    return undefined;
  }
  
  private async handleCriticalEvent(auditData: Partial<IAuditLog>): Promise<void> {
    // In production, implement:
    // 1. Real-time alerts to security team
    // 2. SIEM integration
    // 3. Automated response workflows
    // 4. Incident ticket creation
    
    console.warn('CRITICAL SECURITY EVENT:', {
      eventType: auditData.eventType,
      description: auditData.description,
      tenantId: auditData.tenantId,
      userId: auditData.userId,
      ipAddress: auditData.ipAddress,
      timestamp: auditData.timestamp
    });
  }
}

// Export singleton instance
export const auditLogger = new AuditLoggerService();

/**
 * Audit logging middleware for API routes
 */
export function withAuditLogging(
  handler: (req: any) => Promise<Response>
) {
  return async (req: any): Promise<Response> => {
    const startTime = Date.now();
    const context = auditLogger.extractContext(req, req.user);
    
    try {
      const response = await handler(req);
      const duration = Date.now() - startTime;
      
      // Log successful API access
      await auditLogger.logEvent(context, {
        eventType: 'data_read',
        category: 'data',
        severity: 'low',
        description: `API access: ${context.method} ${context.endpoint}`,
        metadata: {
          statusCode: response.status,
          duration
        },
        duration,
        tags: ['api', 'access']
      });
      
      return response;
      
    } catch (error) {
      const duration = Date.now() - startTime;
      
      // Log API error
      await auditLogger.logEvent(context, {
        eventType: 'access_denied',
        category: 'security',
        severity: 'high',
        description: `API error: ${context.method} ${context.endpoint}`,
        metadata: {
          error: error instanceof Error ? error.message : 'Unknown error',
          duration
        },
        duration,
        tags: ['api', 'error']
      });
      
      throw error;
    }
  };
}

export default auditLogger;

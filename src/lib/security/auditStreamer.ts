// @ts-nocheck
import { EventEmitter } from 'events';
import { auditLogger, type AuditContext, type AuditEventData } from './auditLogger';
import { AuditLog, type IAuditLog } from '@/lib/models/AuditLog';
import connectToDatabase from '@/lib/mongodb';

/**
 * Real-time Audit Log Streaming Service
 * Streams audit events to SIEM within 30s requirement
 */
export class AuditStreamer extends EventEmitter {
  private streamQueue: Map<string, IAuditLog[]> = new Map();
  private streamIntervals: Map<string, NodeJS.Timeout> = new Map();
  private siemEndpoints: Map<string, string> = new Map();
  private readonly maxBatchSize = 100;
  private readonly streamIntervalMs = 5000; // 5 seconds for <30s requirement
  
  constructor() {
    super();
    this.setupSIEMEndpoints();
    this.startPeriodicStreaming();
  }

  /**
   * Configure SIEM endpoints for different event types
   */
  private setupSIEMEndpoints(): void {
    // Production SIEM endpoints - configure based on environment
    const siemBaseUrl = process.env.SIEM_BASE_URL || 'https://siem.dev-agency.local';
    
    this.siemEndpoints.set('security', `${siemBaseUrl}/api/security-events`);
    this.siemEndpoints.set('authentication', `${siemBaseUrl}/api/auth-events`);
    this.siemEndpoints.set('data', `${siemBaseUrl}/api/data-events`);
    this.siemEndpoints.set('system', `${siemBaseUrl}/api/system-events`);
    this.siemEndpoints.set('compliance', `${siemBaseUrl}/api/compliance-events`);
  }

  /**
   * Stream audit event immediately (for critical events)
   */
  async streamEvent(auditLog: IAuditLog): Promise<void> {
    try {
      const category = auditLog.category;
      const endpoint = this.siemEndpoints.get(category);
      
      if (!endpoint) {
        console.warn(`No SIEM endpoint configured for category: ${category}`);
        return;
      }

      // Transform audit log for SIEM format
      const siemEvent = this.transformForSIEM(auditLog);
      
      // Stream to SIEM
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.SIEM_API_TOKEN}`,
          'X-Source': 'dev-agency-audit'
        },
        body: JSON.stringify(siemEvent)
      });

      if (!response.ok) {
        throw new Error(`SIEM streaming failed: ${response.status} ${response.statusText}`);
      }

      // Emit success event
      this.emit('streamSuccess', { category, eventType: auditLog.eventType, timestamp: new Date() });
      
    } catch (error) {
      console.error('Audit streaming error:', error);
      this.emit('streamError', { error, auditLog });
      
      // Fallback: add to queue for retry
      this.addToQueue(auditLog);
    }
  }

  /**
   * Add event to streaming queue for batch processing
   */
  private addToQueue(auditLog: IAuditLog): void {
    const category = auditLog.category;
    
    if (!this.streamQueue.has(category)) {
      this.streamQueue.set(category, []);
    }
    
    const queue = this.streamQueue.get(category)!;
    queue.push(auditLog);
    
    // Auto-flush if queue is full
    if (queue.length >= this.maxBatchSize) {
      this.flushQueue(category);
    }
  }

  /**
   * Flush queue for a specific category
   */
  private async flushQueue(category: string): Promise<void> {
    const queue = this.streamQueue.get(category);
    if (!queue || queue.length === 0) return;

    const events = queue.splice(0, this.maxBatchSize);
    const endpoint = this.siemEndpoints.get(category);
    
    if (!endpoint) {
      console.warn(`No SIEM endpoint configured for category: ${category}`);
      return;
    }

    try {
      const siemEvents = events.map(event => this.transformForSIEM(event));
      
      const response = await fetch(endpoint + '/batch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.SIEM_API_TOKEN}`,
          'X-Source': 'dev-agency-audit',
          'X-Batch-Size': events.length.toString()
        },
        body: JSON.stringify({ events: siemEvents })
      });

      if (!response.ok) {
        throw new Error(`SIEM batch streaming failed: ${response.status} ${response.statusText}`);
      }

      this.emit('batchStreamSuccess', { 
        category, 
        count: events.length, 
        timestamp: new Date() 
      });
      
    } catch (error) {
      console.error('Batch streaming error:', error);
      
      // Re-add failed events to queue for retry
      queue.unshift(...events);
      this.emit('batchStreamError', { error, category, count: events.length });
    }
  }

  /**
   * Transform audit log to SIEM format
   */
  private transformForSIEM(auditLog: IAuditLog): any {
    return {
      // Common Event Format (CEF) compatible
      version: '1.0',
      deviceVendor: 'DevAgency',
      deviceProduct: 'AuditSystem',
      deviceVersion: '1.0',
      deviceEventClassId: auditLog.eventType,
      name: auditLog.description,
      severity: this.mapSeverityToNumber(auditLog.severity),
      
      // Event details
      timestamp: auditLog.timestamp.toISOString(),
      eventType: auditLog.eventType,
      category: auditLog.category,
      riskLevel: auditLog.riskLevel,
      
      // Context
      tenantId: auditLog.tenantId,
      userId: auditLog.userId,
      sessionId: auditLog.sessionId,
      requestId: auditLog.requestId,
      correlationId: auditLog.correlationId,
      
      // Network
      sourceIp: auditLog.ipAddress,
      userAgent: auditLog.userAgent,
      
      // Request details
      httpMethod: auditLog.method,
      requestUri: auditLog.endpoint,
      responseCode: auditLog.statusCode,
      
      // Resource information
      resource: auditLog.resource,
      resourceId: auditLog.resourceId,
      resourceType: auditLog.resourceType,
      
      // Changes (for data events)
      oldValues: auditLog.oldValues ? JSON.stringify(auditLog.oldValues) : undefined,
      newValues: auditLog.newValues ? JSON.stringify(auditLog.newValues) : undefined,
      changedFields: auditLog.changedFields?.join(','),
      
      // Additional data
      metadata: auditLog.metadata,
      tags: auditLog.tags?.join(','),
      complianceFlags: auditLog.complianceFlags?.join(','),
      
      // Geolocation
      country: auditLog.location?.country,
      city: auditLog.location?.city,
      coordinates: auditLog.location?.coordinates,
      
      // Performance
      duration: auditLog.duration,
      
      // Compliance
      retainUntil: auditLog.retainUntil?.toISOString(),
      isArchived: auditLog.isArchived
    };
  }

  /**
   * Map string severity to SIEM numeric severity
   */
  private mapSeverityToNumber(severity: string): number {
    switch (severity) {
      case 'critical': return 10;
      case 'high': return 7;
      case 'medium': return 5;
      case 'low': return 3;
      default: return 1;
    }
  }

  /**
   * Start periodic streaming for queued events
   */
  private startPeriodicStreaming(): void {
    // Stream all categories every 5 seconds
    setInterval(() => {
      for (const category of this.streamQueue.keys()) {
        this.flushQueue(category);
      }
    }, this.streamIntervalMs);
  }

  /**
   * Enhanced audit logging with automatic streaming
   */
  async logAndStream(
    context: AuditContext,
    eventData: AuditEventData
  ): Promise<IAuditLog> {
    try {
      // First, log to database
      await connectToDatabase();
      const auditLog = await auditLogger.logEvent(context, eventData);
      
      // Then stream to SIEM based on priority
      if (eventData.severity === 'critical' || eventData.riskLevel === 'critical') {
        // Stream immediately for critical events
        await this.streamEvent(auditLog as IAuditLog);
      } else {
        // Add to queue for batch streaming
        this.addToQueue(auditLog as IAuditLog);
      }
      
      return auditLog as IAuditLog;
      
    } catch (error) {
      console.error('Log and stream failed:', error);
      throw error;
    }
  }

  /**
   * Get streaming statistics
   */
  getStreamingStats(): {
    queueSizes: Record<string, number>;
    totalQueued: number;
    endpoints: Record<string, string>;
  } {
    const queueSizes: Record<string, number> = {};
    let totalQueued = 0;
    
    for (const [category, queue] of this.streamQueue.entries()) {
      queueSizes[category] = queue.length;
      totalQueued += queue.length;
    }
    
    const endpoints: Record<string, string> = {};
    for (const [category, endpoint] of this.siemEndpoints.entries()) {
      endpoints[category] = endpoint;
    }
    
    return {
      queueSizes,
      totalQueued,
      endpoints
    };
  }

  /**
   * Flush all queues immediately
   */
  async flushAllQueues(): Promise<void> {
    const flushPromises = Array.from(this.streamQueue.keys()).map(
      category => this.flushQueue(category)
    );
    
    await Promise.allSettled(flushPromises);
  }

  /**
   * Health check for streaming service
   */
  async healthCheck(): Promise<{
    status: 'healthy' | 'degraded' | 'unhealthy';
    queueHealth: Record<string, 'healthy' | 'warning' | 'critical'>;
    lastStreamTime: Date | null;
    errors: number;
  }> {
    const stats = this.getStreamingStats();
    const queueHealth: Record<string, 'healthy' | 'warning' | 'critical'> = {};
    
    let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
    
    // Check queue health
    for (const [category, size] of Object.entries(stats.queueSizes)) {
      if (size > this.maxBatchSize * 2) {
        queueHealth[category] = 'critical';
        overallStatus = 'unhealthy';
      } else if (size > this.maxBatchSize) {
        queueHealth[category] = 'warning';
        if (overallStatus === 'healthy') overallStatus = 'degraded';
      } else {
        queueHealth[category] = 'healthy';
      }
    }
    
    return {
      status: overallStatus,
      queueHealth,
      lastStreamTime: new Date(), // In production, track actual last stream time
      errors: 0 // In production, track error count
    };
  }
}

// Export singleton instance
export const auditStreamer = new AuditStreamer();

/**
 * Enhanced middleware with streaming
 */
export function withAuditStreamingMiddleware(
  handler: (req: any) => Promise<Response>
) {
  return async (req: any): Promise<Response> => {
    const startTime = Date.now();
    const context = auditLogger.extractContext(req, req.user);
    
    try {
      const response = await handler(req);
      const duration = Date.now() - startTime;
      
      // Log and stream API access
      await auditStreamer.logAndStream(context, {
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
      
      // Log and stream API error
      await auditStreamer.logAndStream(context, {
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

export default auditStreamer;

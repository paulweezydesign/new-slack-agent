// @ts-nocheck
import { EventEmitter } from 'events';
import { auditStreamer } from '@/lib/security/auditStreamer';
import { WebhookValidator } from './WebhookValidator';
import connectToDatabase from '@/lib/mongodb';
import mongoose from 'mongoose';

export interface WebhookEvent {
  id: string;
  provider: string;
  eventType: string;
  payload: any;
  signature?: string;
  timestamp: Date;
  headers: Record<string, string>;
  processed: boolean;
  retryCount: number;
  processingTime?: number;
  error?: string;
  tenantId?: string;
}

export interface WebhookHandler {
  provider: string;
  eventTypes: string[];
  handler: (event: WebhookEvent) => Promise<void>;
  priority: number;
  timeout: number;
}

export interface WebhookProcessingResult {
  success: boolean;
  eventId: string;
  processingTime: number;
  error?: string;
  retryAfter?: number;
}

/**
 * Enhanced Webhook Processing Framework
 * Provides centralized webhook handling with retry logic, rate limiting, and monitoring
 */
export class WebhookFramework extends EventEmitter {
  private handlers: Map<string, WebhookHandler[]> = new Map();
  private eventQueue: WebhookEvent[] = [];
  private processing = false;
  private validator: WebhookValidator;
  private readonly maxRetries = 3;
  private readonly processingTimeout = 30000; // 30 seconds
  private readonly queueBatchSize = 10;
  
  constructor() {
    super();
    this.validator = new WebhookValidator();
    this.startQueueProcessor();
    this.setupEventSchema();
  }

  /**
   * Setup MongoDB schema for webhook events
   */
  private setupEventSchema(): void {
    const webhookEventSchema = new mongoose.Schema({
      id: { type: String, required: true, unique: true },
      provider: { type: String, required: true, index: true },
      eventType: { type: String, required: true, index: true },
      payload: { type: mongoose.Schema.Types.Mixed, required: true },
      signature: { type: String },
      timestamp: { type: Date, required: true, index: true },
      headers: { type: mongoose.Schema.Types.Mixed, default: {} },
      processed: { type: Boolean, default: false, index: true },
      retryCount: { type: Number, default: 0 },
      processingTime: { type: Number },
      error: { type: String },
      tenantId: { type: String, index: true },
      createdAt: { type: Date, default: Date.now },
      updatedAt: { type: Date, default: Date.now }
    }, {
      collection: 'webhook_events',
      timestamps: true
    });

    // Create indexes for efficient querying
    webhookEventSchema.index({ provider: 1, eventType: 1, timestamp: -1 });
    webhookEventSchema.index({ processed: 1, retryCount: 1 });
    webhookEventSchema.index({ timestamp: 1 }, { expireAfterSeconds: 2592000 }); // 30 days TTL

    if (!mongoose.models.WebhookEvent) {
      mongoose.model('WebhookEvent', webhookEventSchema);
    }
  }

  /**
   * Register a webhook handler
   */
  registerHandler(handler: WebhookHandler): void {
    const providerHandlers = this.handlers.get(handler.provider) || [];
    providerHandlers.push(handler);
    providerHandlers.sort((a, b) => b.priority - a.priority); // Higher priority first
    this.handlers.set(handler.provider, providerHandlers);
    
    this.emit('handlerRegistered', handler);
  }

  /**
   * Process incoming webhook
   */
  async processWebhook(
    provider: string,
    eventType: string,
    payload: any,
    headers: Record<string, string>,
    tenantId?: string
  ): Promise<WebhookProcessingResult> {
    const startTime = Date.now();
    const eventId = this.generateEventId();
    
    try {
      // Validate webhook signature
      const signature = headers['x-hub-signature-256'] || 
                       headers['x-slack-signature'] || 
                       headers['x-webhook-signature'];
      
      if (signature) {
        const isValid = await this.validator.validateSignature(
          provider, 
          JSON.stringify(payload), 
          signature, 
          headers
        );
        
        if (!isValid) {
          throw new Error('Invalid webhook signature');
        }
      }

      // Create webhook event
      const webhookEvent: WebhookEvent = {
        id: eventId,
        provider,
        eventType,
        payload,
        signature,
        timestamp: new Date(),
        headers,
        processed: false,
        retryCount: 0,
        tenantId
      };

      // Store event in database
      await this.storeEvent(webhookEvent);

      // Add to processing queue
      this.eventQueue.push(webhookEvent);

      // Trigger queue processing
      this.processQueue();

      // Log webhook received
      await auditStreamer.logAndStream({
        tenantId,
        ipAddress: headers['x-forwarded-for'] || headers['x-real-ip'] || '127.0.0.1',
        userAgent: headers['user-agent'] || 'webhook',
        method: 'POST',
        endpoint: `/webhook/${provider}`
      }, {
        eventType: 'system_config_changed',
        category: 'system',
        severity: 'low',
        description: `Webhook received from ${provider}: ${eventType}`,
        metadata: {
          provider,
          eventType,
          eventId,
          signature: !!signature,
          payloadSize: JSON.stringify(payload).length
        },
        tags: ['webhook', provider, eventType]
      });

      const processingTime = Date.now() - startTime;
      
      return {
        success: true,
        eventId,
        processingTime
      };

    } catch (error) {
      const processingTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      // Log webhook error
      await auditStreamer.logAndStream({
        tenantId,
        ipAddress: headers['x-forwarded-for'] || headers['x-real-ip'] || '127.0.0.1',
        userAgent: headers['user-agent'] || 'webhook',
        method: 'POST',
        endpoint: `/webhook/${provider}`
      }, {
        eventType: 'security_violation',
        category: 'security',
        severity: 'high',
        description: `Webhook processing failed: ${errorMessage}`,
        metadata: {
          provider,
          eventType,
          error: errorMessage,
          signature: !!signature
        },
        tags: ['webhook', 'error', provider]
      });

      return {
        success: false,
        eventId,
        processingTime,
        error: errorMessage
      };
    }
  }

  /**
   * Store webhook event in database
   */
  private async storeEvent(event: WebhookEvent): Promise<void> {
    try {
      await connectToDatabase();
      const WebhookEvent = mongoose.models.WebhookEvent;
      await WebhookEvent.create(event);
    } catch (error) {
      console.error('Failed to store webhook event:', error);
      // Don't throw - we can still process the event in memory
    }
  }

  /**
   * Start queue processor
   */
  private startQueueProcessor(): void {
    setInterval(() => {
      if (!this.processing && this.eventQueue.length > 0) {
        this.processQueue();
      }
    }, 1000); // Check every second
  }

  /**
   * Process queued webhook events
   */
  private async processQueue(): Promise<void> {
    if (this.processing || this.eventQueue.length === 0) {
      return;
    }

    this.processing = true;

    try {
      const batch = this.eventQueue.splice(0, this.queueBatchSize);
      
      // Process events in parallel
      const processingPromises = batch.map(event => this.processEvent(event));
      await Promise.allSettled(processingPromises);
      
    } catch (error) {
      console.error('Queue processing error:', error);
    } finally {
      this.processing = false;
    }
  }

  /**
   * Process a single webhook event
   */
  private async processEvent(event: WebhookEvent): Promise<void> {
    const startTime = Date.now();
    
    try {
      const handlers = this.handlers.get(event.provider) || [];
      const matchingHandlers = handlers.filter(handler => 
        handler.eventTypes.includes(event.eventType) || 
        handler.eventTypes.includes('*')
      );

      if (matchingHandlers.length === 0) {
        throw new Error(`No handlers found for ${event.provider}:${event.eventType}`);
      }

      // Execute handlers in priority order
      for (const handler of matchingHandlers) {
        await this.executeHandler(handler, event);
      }

      // Mark as processed
      event.processed = true;
      event.processingTime = Date.now() - startTime;
      
      await this.updateEvent(event);
      
      this.emit('eventProcessed', event);

    } catch (error) {
      event.retryCount++;
      event.error = error instanceof Error ? error.message : 'Unknown error';
      event.processingTime = Date.now() - startTime;

      if (event.retryCount < this.maxRetries) {
        // Re-queue for retry with exponential backoff
        setTimeout(() => {
          this.eventQueue.push(event);
        }, Math.pow(2, event.retryCount) * 1000);
        
        this.emit('eventRetry', event);
      } else {
        this.emit('eventFailed', event);
      }

      await this.updateEvent(event);
    }
  }

  /**
   * Execute a webhook handler with timeout
   */
  private async executeHandler(handler: WebhookHandler, event: WebhookEvent): Promise<void> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error(`Handler timeout after ${handler.timeout}ms`));
      }, handler.timeout);

      handler.handler(event)
        .then(() => {
          clearTimeout(timeout);
          resolve();
        })
        .catch(error => {
          clearTimeout(timeout);
          reject(error);
        });
    });
  }

  /**
   * Update webhook event in database
   */
  private async updateEvent(event: WebhookEvent): Promise<void> {
    try {
      await connectToDatabase();
      const WebhookEvent = mongoose.models.WebhookEvent;
      await WebhookEvent.updateOne(
        { id: event.id },
        { 
          $set: {
            processed: event.processed,
            retryCount: event.retryCount,
            processingTime: event.processingTime,
            error: event.error,
            updatedAt: new Date()
          }
        }
      );
    } catch (error) {
      console.error('Failed to update webhook event:', error);
    }
  }

  /**
   * Generate unique event ID
   */
  private generateEventId(): string {
    return `webhook_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get webhook statistics
   */
  async getStatistics(timeframe: number = 24): Promise<{
    totalEvents: number;
    processedEvents: number;
    failedEvents: number;
    averageProcessingTime: number;
    eventsByProvider: Record<string, number>;
    eventsByType: Record<string, number>;
    errorRate: number;
  }> {
    try {
      await connectToDatabase();
      const WebhookEvent = mongoose.models.WebhookEvent;
      
      const timeframeCutoff = new Date(Date.now() - timeframe * 60 * 60 * 1000);
      
      const [
        totalEvents,
        processedEvents,
        failedEvents,
        avgProcessingTime,
        providerStats,
        typeStats
      ] = await Promise.all([
        WebhookEvent.countDocuments({ timestamp: { $gte: timeframeCutoff } }),
        WebhookEvent.countDocuments({ 
          timestamp: { $gte: timeframeCutoff },
          processed: true 
        }),
        WebhookEvent.countDocuments({ 
          timestamp: { $gte: timeframeCutoff },
          retryCount: { $gte: this.maxRetries }
        }),
        WebhookEvent.aggregate([
          { $match: { 
            timestamp: { $gte: timeframeCutoff },
            processingTime: { $exists: true }
          }},
          { $group: { _id: null, avg: { $avg: '$processingTime' } }}
        ]),
        WebhookEvent.aggregate([
          { $match: { timestamp: { $gte: timeframeCutoff } }},
          { $group: { _id: '$provider', count: { $sum: 1 } }}
        ]),
        WebhookEvent.aggregate([
          { $match: { timestamp: { $gte: timeframeCutoff } }},
          { $group: { _id: '$eventType', count: { $sum: 1 } }}
        ])
      ]);

      const eventsByProvider: Record<string, number> = {};
      providerStats.forEach((stat: any) => {
        eventsByProvider[stat._id] = stat.count;
      });

      const eventsByType: Record<string, number> = {};
      typeStats.forEach((stat: any) => {
        eventsByType[stat._id] = stat.count;
      });

      return {
        totalEvents,
        processedEvents,
        failedEvents,
        averageProcessingTime: avgProcessingTime[0]?.avg || 0,
        eventsByProvider,
        eventsByType,
        errorRate: totalEvents > 0 ? (failedEvents / totalEvents) * 100 : 0
      };

    } catch (error) {
      console.error('Failed to get webhook statistics:', error);
      return {
        totalEvents: 0,
        processedEvents: 0,
        failedEvents: 0,
        averageProcessingTime: 0,
        eventsByProvider: {},
        eventsByType: {},
        errorRate: 0
      };
    }
  }

  /**
   * Health check for webhook system
   */
  async healthCheck(): Promise<{
    status: 'healthy' | 'degraded' | 'unhealthy';
    queueLength: number;
    processing: boolean;
    handlerCount: number;
    lastEventTime: Date | null;
    errorRate: number;
  }> {
    const stats = await this.getStatistics(1); // Last hour
    
    let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
    
    if (stats.errorRate > 50) {
      status = 'unhealthy';
    } else if (stats.errorRate > 20 || this.eventQueue.length > 100) {
      status = 'degraded';
    }

    let lastEventTime: Date | null = null;
    try {
      await connectToDatabase();
      const WebhookEvent = mongoose.models.WebhookEvent;
      const lastEvent = await WebhookEvent.findOne({}, {}, { sort: { timestamp: -1 } });
      lastEventTime = lastEvent?.timestamp || null;
    } catch (error) {
      // Ignore database errors for health check
    }

    return {
      status,
      queueLength: this.eventQueue.length,
      processing: this.processing,
      handlerCount: Array.from(this.handlers.values()).reduce((total, handlers) => total + handlers.length, 0),
      lastEventTime,
      errorRate: stats.errorRate
    };
  }

  /**
   * Clean up old webhook events
   */
  async cleanup(olderThanDays: number = 30): Promise<number> {
    try {
      await connectToDatabase();
      const WebhookEvent = mongoose.models.WebhookEvent;
      
      const cutoffDate = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000);
      const result = await WebhookEvent.deleteMany({ 
        timestamp: { $lt: cutoffDate },
        processed: true 
      });
      
      return result.deletedCount || 0;
    } catch (error) {
      console.error('Webhook cleanup error:', error);
      return 0;
    }
  }
}

// Export singleton instance
export const webhookFramework = new WebhookFramework();

export default webhookFramework;

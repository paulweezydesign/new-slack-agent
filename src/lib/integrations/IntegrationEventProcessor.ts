// @ts-nocheck
// Integration Event Processor
// Processes and routes integration events to appropriate handlers

import { EventEmitter } from 'events';
import { IntegrationEvent, IntegrationEventType } from './types';
import { IntegrationRepository } from './IntegrationRepository';

interface EventHandler {
  eventType: IntegrationEventType;
  handler: (event: IntegrationEvent) => Promise<void>;
  priority: number; // Lower number = higher priority
}

interface EventProcessingResult {
  success: boolean;
  error?: string;
  duration: number;
}

export class IntegrationEventProcessor extends EventEmitter {
  private handlers: Map<IntegrationEventType, EventHandler[]> = new Map();
  private repository: IntegrationRepository;
  private processingInterval: NodeJS.Timer | null = null;
  private isRunning: boolean = false;
  private batchSize: number = 50;
  private processingIntervalMs: number = 5000; // 5 seconds

  constructor(
    repository: IntegrationRepository,
    batchSize: number = 50,
    processingIntervalMs: number = 5000
  ) {
    super();
    this.repository = repository;
    this.batchSize = batchSize;
    this.processingIntervalMs = processingIntervalMs;
    
    // Register default event handlers
    this.registerDefaultHandlers();
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      return;
    }

    this.isRunning = true;
    this.startProcessing();
    this.emit('processor.started');
  }

  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;
    
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = null;
    }

    this.emit('processor.stopped');
  }

  // Register event handler
  registerHandler(
    eventType: IntegrationEventType,
    handler: (event: IntegrationEvent) => Promise<void>,
    priority: number = 10
  ): void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, []);
    }

    const eventHandler: EventHandler = {
      eventType,
      handler,
      priority
    };

    const handlers = this.handlers.get(eventType)!;
    handlers.push(eventHandler);
    
    // Sort by priority (lower number = higher priority)
    handlers.sort((a, b) => a.priority - b.priority);
    
    this.handlers.set(eventType, handlers);
  }

  // Unregister event handler
  unregisterHandler(
    eventType: IntegrationEventType,
    handler: (event: IntegrationEvent) => Promise<void>
  ): void {
    const handlers = this.handlers.get(eventType);
    if (!handlers) {
      return;
    }

    const filteredHandlers = handlers.filter(h => h.handler !== handler);
    
    if (filteredHandlers.length === 0) {
      this.handlers.delete(eventType);
    } else {
      this.handlers.set(eventType, filteredHandlers);
    }
  }

  // Process a single event
  async processEvent(event: IntegrationEvent): Promise<EventProcessingResult> {
    const startTime = Date.now();

    try {
      // Save event to repository
      await this.repository.saveIntegrationEvent(event);

      // Get handlers for this event type
      const handlers = this.handlers.get(event.type) || [];

      if (handlers.length === 0) {
        console.warn(`No handlers registered for event type: ${event.type}`);
        await this.repository.markEventProcessed(event.id);
        
        return {
          success: true,
          duration: Date.now() - startTime
        };
      }

      // Execute handlers in priority order
      for (const eventHandler of handlers) {
        try {
          await eventHandler.handler(event);
        } catch (error) {
          console.error(`Handler failed for event ${event.id}:`, error);
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          
          await this.repository.updateEventError(
            event.id,
            errorMessage,
            this.calculateRetryTime(event.retryCount)
          );

          this.emit('event.handler.failed', {
            eventId: event.id,
            eventType: event.type,
            error: errorMessage
          });

          return {
            success: false,
            error: errorMessage,
            duration: Date.now() - startTime
          };
        }
      }

      // Mark event as processed
      await this.repository.markEventProcessed(event.id);
      
      this.emit('event.processed', {
        eventId: event.id,
        eventType: event.type,
        duration: Date.now() - startTime
      });

      return {
        success: true,
        duration: Date.now() - startTime
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      this.emit('event.failed', {
        eventId: event.id,
        eventType: event.type,
        error: errorMessage
      });

      return {
        success: false,
        error: errorMessage,
        duration: Date.now() - startTime
      };
    }
  }

  // Process multiple events in batch
  async processBatch(events: IntegrationEvent[]): Promise<Map<string, EventProcessingResult>> {
    const results = new Map<string, EventProcessingResult>();

    // Process events in parallel with limited concurrency
    const concurrency = 10;
    const chunks = this.chunkArray(events, concurrency);

    for (const chunk of chunks) {
      const promises = chunk.map(async (event) => {
        const result = await this.processEvent(event);
        results.set(event.id, result);
        return { eventId: event.id, result };
      });

      await Promise.allSettled(promises);
    }

    return results;
  }

  private startProcessing(): void {
    this.processingInterval = setInterval(async () => {
      if (!this.isRunning) {
        return;
      }

      try {
        await this.processUnprocessedEvents();
        await this.processRetryEvents();
      } catch (error) {
        console.error('Event processing error:', error);
        this.emit('processor.error', {
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }, this.processingIntervalMs);
  }

  private async processUnprocessedEvents(): Promise<void> {
    const events = await this.repository.getUnprocessedEvents(this.batchSize);
    
    if (events.length === 0) {
      return;
    }

    this.emit('batch.started', { count: events.length, type: 'unprocessed' });
    
    const results = await this.processBatch(events);
    
    const successCount = Array.from(results.values()).filter(r => r.success).length;
    const failureCount = results.size - successCount;

    this.emit('batch.completed', {
      count: events.length,
      type: 'unprocessed',
      success: successCount,
      failures: failureCount
    });
  }

  private async processRetryEvents(): Promise<void> {
    const events = await this.repository.getEventsToRetry();
    
    if (events.length === 0) {
      return;
    }

    this.emit('batch.started', { count: events.length, type: 'retry' });
    
    const results = await this.processBatch(events);
    
    const successCount = Array.from(results.values()).filter(r => r.success).length;
    const failureCount = results.size - successCount;

    this.emit('batch.completed', {
      count: events.length,
      type: 'retry',
      success: successCount,
      failures: failureCount
    });
  }

  private calculateRetryTime(retryCount: number): Date {
    // Exponential backoff: 1 minute, 5 minutes, 15 minutes, then stop retrying
    const delays = [1, 5, 15]; // minutes
    const delayMinutes = delays[Math.min(retryCount, delays.length - 1)];
    return new Date(Date.now() + delayMinutes * 60 * 1000);
  }

  private chunkArray<T>(array: T[], chunkSize: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += chunkSize) {
      chunks.push(array.slice(i, i + chunkSize));
    }
    return chunks;
  }

  private registerDefaultHandlers(): void {
    // Project-related events
    this.registerHandler('project.created', this.handleProjectCreated.bind(this), 5);
    this.registerHandler('project.updated', this.handleProjectUpdated.bind(this), 5);
    this.registerHandler('project.deleted', this.handleProjectDeleted.bind(this), 5);

    // Task-related events
    this.registerHandler('task.created', this.handleTaskCreated.bind(this), 5);
    this.registerHandler('task.updated', this.handleTaskUpdated.bind(this), 5);
    this.registerHandler('task.completed', this.handleTaskCompleted.bind(this), 5);
    this.registerHandler('task.deleted', this.handleTaskDeleted.bind(this), 5);

    // Deployment-related events
    this.registerHandler('deployment.started', this.handleDeploymentStarted.bind(this), 5);
    this.registerHandler('deployment.completed', this.handleDeploymentCompleted.bind(this), 5);
    this.registerHandler('deployment.failed', this.handleDeploymentFailed.bind(this), 5);

    // User-related events
    this.registerHandler('user.created', this.handleUserCreated.bind(this), 5);
    this.registerHandler('user.updated', this.handleUserUpdated.bind(this), 5);
    this.registerHandler('user.deleted', this.handleUserDeleted.bind(this), 5);

    // Notification events
    this.registerHandler('notification.created', this.handleNotificationCreated.bind(this), 5);

    // Sync events
    this.registerHandler('sync.started', this.handleSyncStarted.bind(this), 10);
    this.registerHandler('sync.completed', this.handleSyncCompleted.bind(this), 10);
    this.registerHandler('sync.failed', this.handleSyncFailed.bind(this), 10);

    // Webhook events
    this.registerHandler('webhook.received', this.handleWebhookReceived.bind(this), 5);

    // Rate limit events
    this.registerHandler('rate_limit.exceeded', this.handleRateLimitExceeded.bind(this), 1);

    // Authentication events
    this.registerHandler('auth.expired', this.handleAuthExpired.bind(this), 1);

    // Connection events
    this.registerHandler('connection.lost', this.handleConnectionLost.bind(this), 1);
    this.registerHandler('connection.restored', this.handleConnectionRestored.bind(this), 1);
  }

  // Default event handlers
  private async handleProjectCreated(event: IntegrationEvent): Promise<void> {
    console.log(`Project created: ${event.data.name} from ${event.providerId}`);
    // Implement project creation logic
  }

  private async handleProjectUpdated(event: IntegrationEvent): Promise<void> {
    console.log(`Project updated: ${event.data.name} from ${event.providerId}`);
    // Implement project update logic
  }

  private async handleProjectDeleted(event: IntegrationEvent): Promise<void> {
    console.log(`Project deleted: ${event.data.name} from ${event.providerId}`);
    // Implement project deletion logic
  }

  private async handleTaskCreated(event: IntegrationEvent): Promise<void> {
    console.log(`Task created: ${event.data.title} from ${event.providerId}`);
    // Implement task creation logic
  }

  private async handleTaskUpdated(event: IntegrationEvent): Promise<void> {
    console.log(`Task updated: ${event.data.title} from ${event.providerId}`);
    // Implement task update logic
  }

  private async handleTaskCompleted(event: IntegrationEvent): Promise<void> {
    console.log(`Task completed: ${event.data.title} from ${event.providerId}`);
    // Implement task completion logic
  }

  private async handleTaskDeleted(event: IntegrationEvent): Promise<void> {
    console.log(`Task deleted: ${event.data.title} from ${event.providerId}`);
    // Implement task deletion logic
  }

  private async handleDeploymentStarted(event: IntegrationEvent): Promise<void> {
    console.log(`Deployment started: ${event.data.id} from ${event.providerId}`);
    // Implement deployment start logic
  }

  private async handleDeploymentCompleted(event: IntegrationEvent): Promise<void> {
    console.log(`Deployment completed: ${event.data.id} from ${event.providerId}`);
    // Implement deployment completion logic
  }

  private async handleDeploymentFailed(event: IntegrationEvent): Promise<void> {
    console.log(`Deployment failed: ${event.data.id} from ${event.providerId}`);
    // Implement deployment failure logic
  }

  private async handleUserCreated(event: IntegrationEvent): Promise<void> {
    console.log(`User created: ${event.data.email} from ${event.providerId}`);
    // Implement user creation logic
  }

  private async handleUserUpdated(event: IntegrationEvent): Promise<void> {
    console.log(`User updated: ${event.data.email} from ${event.providerId}`);
    // Implement user update logic
  }

  private async handleUserDeleted(event: IntegrationEvent): Promise<void> {
    console.log(`User deleted: ${event.data.email} from ${event.providerId}`);
    // Implement user deletion logic
  }

  private async handleNotificationCreated(event: IntegrationEvent): Promise<void> {
    console.log(`Notification created: ${event.data.title} from ${event.providerId}`);
    // Implement notification creation logic
  }

  private async handleSyncStarted(event: IntegrationEvent): Promise<void> {
    console.log(`Sync started for ${event.providerId}`);
    // Implement sync start logic
  }

  private async handleSyncCompleted(event: IntegrationEvent): Promise<void> {
    console.log(`Sync completed for ${event.providerId}: ${event.data.recordsProcessed} records`);
    // Implement sync completion logic
  }

  private async handleSyncFailed(event: IntegrationEvent): Promise<void> {
    console.error(`Sync failed for ${event.providerId}: ${event.data.error}`);
    // Implement sync failure logic
  }

  private async handleWebhookReceived(event: IntegrationEvent): Promise<void> {
    console.log(`Webhook received from ${event.providerId}: ${event.data.event}`);
    // Implement webhook processing logic
  }

  private async handleRateLimitExceeded(event: IntegrationEvent): Promise<void> {
    console.warn(`Rate limit exceeded for ${event.providerId}`);
    // Implement rate limit handling logic
  }

  private async handleAuthExpired(event: IntegrationEvent): Promise<void> {
    console.warn(`Authentication expired for ${event.providerId}`);
    // Implement auth refresh logic
  }

  private async handleConnectionLost(event: IntegrationEvent): Promise<void> {
    console.error(`Connection lost to ${event.providerId}`);
    // Implement connection loss handling
  }

  private async handleConnectionRestored(event: IntegrationEvent): Promise<void> {
    console.log(`Connection restored to ${event.providerId}`);
    // Implement connection restoration logic
  }

  // Get processing statistics
  getProcessingStatistics(): {
    isRunning: boolean;
    registeredHandlers: { eventType: string; handlerCount: number }[];
    batchSize: number;
    processingInterval: number;
  } {
    const registeredHandlers = Array.from(this.handlers.entries()).map(([eventType, handlers]) => ({
      eventType,
      handlerCount: handlers.length
    }));

    return {
      isRunning: this.isRunning,
      registeredHandlers,
      batchSize: this.batchSize,
      processingInterval: this.processingIntervalMs
    };
  }

  // Update processing configuration
  updateConfiguration(config: {
    batchSize?: number;
    processingIntervalMs?: number;
  }): void {
    if (config.batchSize) {
      this.batchSize = config.batchSize;
    }
    
    if (config.processingIntervalMs) {
      this.processingIntervalMs = config.processingIntervalMs;
      
      // Restart processing with new interval
      if (this.isRunning && this.processingInterval) {
        clearInterval(this.processingInterval);
        this.startProcessing();
      }
    }
  }
}

export default IntegrationEventProcessor;

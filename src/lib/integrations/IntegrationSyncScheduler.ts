// @ts-nocheck
// Integration Sync Scheduler
// Manages automated synchronization of integration data

import { EventEmitter } from 'events';
import { BaseIntegration } from './BaseIntegration';
import { SyncResult } from './types';

interface ScheduledSync {
  integrationName: string;
  interval: number; // minutes
  lastSync: Date | null;
  nextSync: Date;
  enabled: boolean;
}

export class IntegrationSyncScheduler extends EventEmitter {
  private integrations: Map<string, BaseIntegration> = new Map();
  private schedules: Map<string, ScheduledSync> = new Map();
  private syncInterval: NodeJS.Timer | null = null;
  private isRunning: boolean = false;
  private checkIntervalMs: number = 60 * 1000; // 1 minute

  constructor(checkIntervalMs: number = 60 * 1000) {
    super();
    this.checkIntervalMs = checkIntervalMs;
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      return;
    }

    this.isRunning = true;
    this.startScheduler();
    this.emit('scheduler.started');
  }

  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;
    
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }

    this.emit('scheduler.stopped');
  }

  addIntegration(integration: BaseIntegration): void {
    this.integrations.set(integration.name, integration);
    
    // Create default schedule
    const schedule: ScheduledSync = {
      integrationName: integration.name,
      interval: 60, // Default: sync every hour
      lastSync: integration.lastSync || null,
      nextSync: this.calculateNextSync(60, integration.lastSync),
      enabled: true
    };
    
    this.schedules.set(integration.name, schedule);
    this.emit('integration.scheduled', { name: integration.name, schedule });
  }

  removeIntegration(name: string): void {
    this.integrations.delete(name);
    this.schedules.delete(name);
    this.emit('integration.unscheduled', { name });
  }

  updateSchedule(name: string, interval: number, enabled: boolean = true): void {
    const schedule = this.schedules.get(name);
    if (!schedule) {
      throw new Error(`No schedule found for integration: ${name}`);
    }

    schedule.interval = interval;
    schedule.enabled = enabled;
    schedule.nextSync = this.calculateNextSync(interval, schedule.lastSync);
    
    this.schedules.set(name, schedule);
    this.emit('schedule.updated', { name, schedule });
  }

  async syncNow(name: string): Promise<SyncResult> {
    const integration = this.integrations.get(name);
    if (!integration) {
      throw new Error(`Integration not found: ${name}`);
    }

    try {
      this.emit('sync.started', { name });
      
      const result = await integration.syncData();
      
      // Update schedule
      const schedule = this.schedules.get(name);
      if (schedule) {
        schedule.lastSync = new Date();
        schedule.nextSync = this.calculateNextSync(schedule.interval, schedule.lastSync);
        this.schedules.set(name, schedule);
      }

      if (result.success) {
        this.emit('sync.completed', { name, result });
      } else {
        this.emit('sync.failed', { name, result });
      }

      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.emit('sync.failed', { name, error: errorMessage });
      throw error;
    }
  }

  async syncAll(): Promise<Map<string, SyncResult>> {
    const results = new Map<string, SyncResult>();
    
    for (const [name, integration] of this.integrations) {
      try {
        const result = await this.syncNow(name);
        results.set(name, result);
      } catch (error) {
        const errorResult: SyncResult = {
          success: false,
          recordsProcessed: 0,
          recordsCreated: 0,
          recordsUpdated: 0,
          recordsSkipped: 0,
          errors: [error instanceof Error ? error.message : 'Unknown error'],
          duration: 0,
          timestamp: new Date()
        };
        results.set(name, errorResult);
      }
    }

    return results;
  }

  getSchedule(name: string): ScheduledSync | null {
    return this.schedules.get(name) || null;
  }

  getAllSchedules(): ScheduledSync[] {
    return Array.from(this.schedules.values());
  }

  getNextSyncTime(name: string): Date | null {
    const schedule = this.schedules.get(name);
    return schedule?.nextSync || null;
  }

  getDueIntegrations(): string[] {
    const now = new Date();
    const dueIntegrations: string[] = [];

    for (const [name, schedule] of this.schedules) {
      if (schedule.enabled && schedule.nextSync <= now) {
        dueIntegrations.push(name);
      }
    }

    return dueIntegrations;
  }

  private startScheduler(): void {
    this.syncInterval = setInterval(async () => {
      if (!this.isRunning) {
        return;
      }

      try {
        await this.checkAndSyncDue();
      } catch (error) {
        console.error('Scheduler error:', error);
        this.emit('scheduler.error', { error: error instanceof Error ? error.message : 'Unknown error' });
      }
    }, this.checkIntervalMs);
  }

  private async checkAndSyncDue(): Promise<void> {
    const dueIntegrations = this.getDueIntegrations();
    
    if (dueIntegrations.length === 0) {
      return;
    }

    this.emit('sync.batch.started', { integrations: dueIntegrations });

    // Sync integrations in parallel with limited concurrency
    const concurrency = 3; // Max 3 concurrent syncs
    const chunks = this.chunkArray(dueIntegrations, concurrency);

    for (const chunk of chunks) {
      const syncPromises = chunk.map(name => this.syncWithErrorHandling(name));
      await Promise.allSettled(syncPromises);
    }

    this.emit('sync.batch.completed', { integrations: dueIntegrations });
  }

  private async syncWithErrorHandling(name: string): Promise<void> {
    try {
      await this.syncNow(name);
    } catch (error) {
      console.error(`Sync failed for ${name}:`, error);
      // Error is already emitted in syncNow method
    }
  }

  private calculateNextSync(intervalMinutes: number, lastSync: Date | null): Date {
    const now = new Date();
    const intervalMs = intervalMinutes * 60 * 1000;
    
    if (!lastSync) {
      // If never synced, schedule for immediate sync
      return now;
    }
    
    const nextSync = new Date(lastSync.getTime() + intervalMs);
    
    // If the calculated next sync is in the past, schedule for now
    return nextSync > now ? nextSync : now;
  }

  private chunkArray<T>(array: T[], chunkSize: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += chunkSize) {
      chunks.push(array.slice(i, i + chunkSize));
    }
    return chunks;
  }

  // Get sync statistics
  getSyncStatistics(): {
    totalIntegrations: number;
    enabledIntegrations: number;
    disabledIntegrations: number;
    nextSyncTime: Date | null;
    averageSyncInterval: number;
    syncStatus: {
      name: string;
      lastSync: Date | null;
      nextSync: Date;
      interval: number;
      enabled: boolean;
      overdue: boolean;
    }[];
  } {
    const schedules = Array.from(this.schedules.values());
    const now = new Date();
    
    const totalIntegrations = schedules.length;
    const enabledIntegrations = schedules.filter(s => s.enabled).length;
    const disabledIntegrations = totalIntegrations - enabledIntegrations;
    
    const enabledSchedules = schedules.filter(s => s.enabled);
    const nextSyncTime = enabledSchedules.length > 0 
      ? new Date(Math.min(...enabledSchedules.map(s => s.nextSync.getTime())))
      : null;
    
    const averageSyncInterval = totalIntegrations > 0
      ? schedules.reduce((sum, s) => sum + s.interval, 0) / totalIntegrations
      : 0;

    const syncStatus = schedules.map(schedule => ({
      name: schedule.integrationName,
      lastSync: schedule.lastSync,
      nextSync: schedule.nextSync,
      interval: schedule.interval,
      enabled: schedule.enabled,
      overdue: schedule.enabled && schedule.nextSync < now
    }));

    return {
      totalIntegrations,
      enabledIntegrations,
      disabledIntegrations,
      nextSyncTime,
      averageSyncInterval,
      syncStatus
    };
  }

  // Pause/resume specific integration
  pauseIntegration(name: string): void {
    const schedule = this.schedules.get(name);
    if (schedule) {
      schedule.enabled = false;
      this.schedules.set(name, schedule);
      this.emit('integration.paused', { name });
    }
  }

  resumeIntegration(name: string): void {
    const schedule = this.schedules.get(name);
    if (schedule) {
      schedule.enabled = true;
      schedule.nextSync = this.calculateNextSync(schedule.interval, schedule.lastSync);
      this.schedules.set(name, schedule);
      this.emit('integration.resumed', { name });
    }
  }

  // Pause/resume all integrations
  pauseAll(): void {
    for (const [name, schedule] of this.schedules) {
      schedule.enabled = false;
    }
    this.emit('scheduler.paused');
  }

  resumeAll(): void {
    for (const [name, schedule] of this.schedules) {
      schedule.enabled = true;
      schedule.nextSync = this.calculateNextSync(schedule.interval, schedule.lastSync);
    }
    this.emit('scheduler.resumed');
  }

  // Check if integration is overdue for sync
  isOverdue(name: string): boolean {
    const schedule = this.schedules.get(name);
    if (!schedule || !schedule.enabled) {
      return false;
    }
    return schedule.nextSync < new Date();
  }

  // Get overdue integrations
  getOverdueIntegrations(): ScheduledSync[] {
    const now = new Date();
    return Array.from(this.schedules.values()).filter(
      schedule => schedule.enabled && schedule.nextSync < now
    );
  }

  // Force reschedule all integrations
  rescheduleAll(): void {
    for (const [name, schedule] of this.schedules) {
      schedule.nextSync = this.calculateNextSync(schedule.interval, schedule.lastSync);
    }
    this.emit('scheduler.rescheduled');
  }
}

export default IntegrationSyncScheduler;

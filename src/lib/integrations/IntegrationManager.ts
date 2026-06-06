// Integration Manager
// Central orchestration for all third-party API integrations

import { EventEmitter } from 'events';
import { 
  APIConnectionConfig, 
  IntegrationType, 
  IntegrationHealth, 
  IntegrationEvent, 
  IntegrationAnalytics,
  SyncResult,
  WebhookPayload,
  APIProvider
} from './types';
import { BaseIntegration } from './BaseIntegration';
import { WebhookValidator, WebhookValidatorFactory } from './WebhookValidator';
import { auditLogger } from '@/lib/security/auditLogger';
import { IntegrationRepository } from './IntegrationRepository';
import { IntegrationHealthMonitor } from './IntegrationHealthMonitor';
import { IntegrationSyncScheduler } from './IntegrationSyncScheduler';
import { IntegrationEventProcessor } from './IntegrationEventProcessor';

export class IntegrationManager extends EventEmitter {
  private integrations: Map<string, BaseIntegration> = new Map();
  private configs: Map<string, APIConnectionConfig> = new Map();
  private webhookValidators: Map<string, WebhookValidator> = new Map();
  private repository: IntegrationRepository;
  private healthMonitor: IntegrationHealthMonitor;
  private syncScheduler: IntegrationSyncScheduler;
  private eventProcessor: IntegrationEventProcessor;
  private isInitialized: boolean = false;

  constructor(
    repository: IntegrationRepository,
    healthMonitor: IntegrationHealthMonitor,
    syncScheduler: IntegrationSyncScheduler,
    eventProcessor: IntegrationEventProcessor
  ) {
    super();
    this.repository = repository;
    this.healthMonitor = healthMonitor;
    this.syncScheduler = syncScheduler;
    this.eventProcessor = eventProcessor;
    
    // Set up event handlers
    this.setupEventHandlers();
  }

  async initialize(tenantId: string): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      // Load existing integrations from database
      const configs = await this.repository.getIntegrationConfigs(tenantId);
      
      for (const config of configs) {
        await this.addIntegration(config);
      }
      
      // Start health monitoring
      await this.healthMonitor.start();
      
      // Start sync scheduler
      await this.syncScheduler.start();
      
      // Start event processor
      await this.eventProcessor.start();
      
      this.isInitialized = true;
      this.emit('manager.initialized', { tenantId });
      
    } catch (error) {
      this.emit('manager.error', { 
        error: error instanceof Error ? error.message : 'Unknown error',
        operation: 'initialize'
      });
      throw error;
    }
  }

  async addIntegration(config: APIConnectionConfig): Promise<void> {
    try {
      // Create integration instance
      const integration = await this.createIntegration(config);
      
      // Store integration
      this.integrations.set(config.name, integration);
      this.configs.set(config.name, config);
      
      // Create webhook validator
      if (config.credentials.webhookSecret) {
        const validator = WebhookValidatorFactory.create(
          config.type,
          config.credentials.webhookSecret
        );
        this.webhookValidators.set(config.name, validator);
      }
      
      // Save to database
      await this.repository.saveIntegrationConfig(config);
      
      // Register with health monitor
      this.healthMonitor.addIntegration(integration);
      
      // Register with sync scheduler
      if (config.settings.syncEnabled) {
        this.syncScheduler.addIntegration(integration);
      }
      
      // Set up integration event handlers
      this.setupIntegrationEventHandlers(integration);
      
      this.emit('integration.added', { 
        name: config.name, 
        type: config.type 
      });
      
    } catch (error) {
      this.emit('integration.error', {
        name: config.name,
        error: error instanceof Error ? error.message : 'Unknown error',
        operation: 'add'
      });
      throw error;
    }
  }

  async removeIntegration(name: string): Promise<void> {
    try {
      const integration = this.integrations.get(name);
      if (!integration) {
        throw new Error(`Integration '${name}' not found`);
      }
      
      // Remove from health monitor
      this.healthMonitor.removeIntegration(name);
      
      // Remove from sync scheduler
      this.syncScheduler.removeIntegration(name);
      
      // Remove from maps
      this.integrations.delete(name);
      this.configs.delete(name);
      this.webhookValidators.delete(name);
      
      // Remove from database
      await this.repository.deleteIntegrationConfig(name);
      
      this.emit('integration.removed', { name });
      
    } catch (error) {
      this.emit('integration.error', {
        name,
        error: error instanceof Error ? error.message : 'Unknown error',
        operation: 'remove'
      });
      throw error;
    }
  }

  async updateIntegration(name: string, updates: Partial<APIConnectionConfig>): Promise<void> {
    try {
      const config = this.configs.get(name);
      if (!config) {
        throw new Error(`Integration '${name}' not found`);
      }
      
      const integration = this.integrations.get(name);
      if (!integration) {
        throw new Error(`Integration instance '${name}' not found`);
      }
      
      // Update config
      const updatedConfig = { ...config, ...updates };
      this.configs.set(name, updatedConfig);
      
      // Update integration
      integration.updateConfig(updatedConfig);
      
      // Update webhook validator if secret changed
      if (updates.credentials?.webhookSecret) {
        const validator = WebhookValidatorFactory.create(
          updatedConfig.type,
          updates.credentials.webhookSecret
        );
        this.webhookValidators.set(name, validator);
      }
      
      // Update database
      await this.repository.saveIntegrationConfig(updatedConfig);
      
      // Update sync scheduler
      if (updates.settings?.syncEnabled !== undefined) {
        if (updates.settings.syncEnabled) {
          this.syncScheduler.addIntegration(integration);
        } else {
          this.syncScheduler.removeIntegration(name);
        }
      }
      
      this.emit('integration.updated', { name, updates });
      
    } catch (error) {
      this.emit('integration.error', {
        name,
        error: error instanceof Error ? error.message : 'Unknown error',
        operation: 'update'
      });
      throw error;
    }
  }

  async testIntegration(name: string): Promise<boolean> {
    const integration = this.integrations.get(name);
    if (!integration) {
      throw new Error(`Integration '${name}' not found`);
    }
    
    try {
      const result = await integration.testConnection();
      
      this.emit('integration.tested', { 
        name, 
        success: result 
      });
      
      return result;
      
    } catch (error) {
      this.emit('integration.error', {
        name,
        error: error instanceof Error ? error.message : 'Unknown error',
        operation: 'test'
      });
      throw error;
    }
  }

  async syncIntegration(name: string): Promise<SyncResult> {
    const integration = this.integrations.get(name);
    if (!integration) {
      throw new Error(`Integration '${name}' not found`);
    }
    
    try {
      const result = await integration.syncData();
      
      // Update last sync time
      const config = this.configs.get(name);
      if (config) {
        config.lastSync = new Date();
        await this.repository.saveIntegrationConfig(config);
      }
      
      this.emit('integration.synced', { name, result });
      
      return result;
      
    } catch (error) {
      this.emit('integration.error', {
        name,
        error: error instanceof Error ? error.message : 'Unknown error',
        operation: 'sync'
      });
      throw error;
    }
  }

  async processWebhook(provider: string, payload: WebhookPayload): Promise<void> {
    const validator = this.webhookValidators.get(provider);
    if (!validator) {
      throw new Error(`No webhook validator found for provider '${provider}'`);
    }
    
    const integration = this.integrations.get(provider);
    if (!integration) {
      throw new Error(`No integration found for provider '${provider}'`);
    }
    
    try {
      // Validate webhook
      const validationResult = validator.validate(
        JSON.stringify(payload.data),
        payload.signature || '',
        { 'x-timestamp': payload.timestamp.getTime().toString() }
      );
      
      if (!validationResult.isValid) {
        throw new Error(`Webhook validation failed: ${validationResult.errors.join(', ')}`);
      }
      
      // Process webhook
      await integration.processWebhook(payload);
      
      this.emit('webhook.processed', { provider, payload });
      
    } catch (error) {
      this.emit('webhook.error', {
        provider,
        error: error instanceof Error ? error.message : 'Unknown error',
        payload
      });
      throw error;
    }
  }

  getIntegration(name: string): BaseIntegration | undefined {
    return this.integrations.get(name);
  }

  getIntegrationConfig(name: string): APIConnectionConfig | undefined {
    return this.configs.get(name);
  }

  getIntegrationsByType(type: IntegrationType): BaseIntegration[] {
    return Array.from(this.integrations.values()).filter(
      integration => integration.type === type
    );
  }

  getAllIntegrations(): BaseIntegration[] {
    return Array.from(this.integrations.values());
  }

  async getIntegrationHealth(name?: string): Promise<IntegrationHealth[]> {
    if (name) {
      const health = await this.healthMonitor.getHealth(name);
      return health ? [health] : [];
    }
    
    return this.healthMonitor.getAllHealth();
  }

  async getIntegrationAnalytics(
    name: string,
    period: 'hour' | 'day' | 'week' | 'month'
  ): Promise<IntegrationAnalytics | null> {
    return this.repository.getIntegrationAnalytics(name, period);
  }

  async getIntegrationEvents(
    name?: string,
    limit: number = 100
  ): Promise<IntegrationEvent[]> {
    return this.repository.getIntegrationEvents(name, limit);
  }

  async enableIntegration(name: string): Promise<void> {
    const config = this.configs.get(name);
    if (!config) {
      throw new Error(`Integration '${name}' not found`);
    }
    
    await this.updateIntegration(name, { isActive: true });
  }

  async disableIntegration(name: string): Promise<void> {
    const config = this.configs.get(name);
    if (!config) {
      throw new Error(`Integration '${name}' not found`);
    }
    
    await this.updateIntegration(name, { isActive: false });
  }

  async getAvailableProviders(): Promise<APIProvider[]> {
    return this.repository.getAvailableProviders();
  }

  async refreshIntegrationAuth(name: string): Promise<boolean> {
    const integration = this.integrations.get(name);
    if (!integration) {
      throw new Error(`Integration '${name}' not found`);
    }
    
    try {
      const result = await integration.authenticate();
      
      this.emit('integration.auth.refreshed', { name, success: result });
      
      return result;
      
    } catch (error) {
      this.emit('integration.auth.error', {
        name,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  async shutdown(): Promise<void> {
    try {
      // Stop all components
      await this.healthMonitor.stop();
      await this.syncScheduler.stop();
      await this.eventProcessor.stop();
      
      // Clear all integrations
      this.integrations.clear();
      this.configs.clear();
      this.webhookValidators.clear();
      
      this.isInitialized = false;
      this.emit('manager.shutdown');
      
    } catch (error) {
      this.emit('manager.error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        operation: 'shutdown'
      });
      throw error;
    }
  }

  private async createIntegration(config: APIConnectionConfig): Promise<BaseIntegration> {
    // This would be implemented based on the specific integration types
    // For now, we'll use a factory pattern
    const IntegrationClass = await this.getIntegrationClass(config.type);
    return new IntegrationClass(config);
  }

  private async getIntegrationClass(type: IntegrationType): Promise<any> {
    // Dynamic import based on integration type
    switch (type) {
      case 'project_management':
        return (await import('./providers/ProjectManagementIntegration')).default;
      case 'communication':
        return (await import('./providers/CommunicationIntegration')).default;
      case 'version_control':
        return (await import('./providers/VersionControlIntegration')).default;
      case 'deployment':
        return (await import('./providers/DeploymentIntegration')).default;
      case 'cloud_services':
        return (await import('./providers/CloudServicesIntegration')).default;
      case 'design':
        return (await import('./providers/DesignIntegration')).default;
      case 'social_media':
        return (await import('./providers/SocialMediaIntegration')).default;
      default:
        throw new Error(`Unknown integration type: ${type}`);
    }
  }

  private setupEventHandlers(): void {
    // Handle health check results
    this.healthMonitor.on('health.check.failed', (data) => {
      this.emit('integration.health.failed', data);
    });
    
    // Handle sync scheduler events
    this.syncScheduler.on('sync.completed', (data) => {
      this.emit('integration.sync.completed', data);
    });
    
    this.syncScheduler.on('sync.failed', (data) => {
      this.emit('integration.sync.failed', data);
    });
    
    // Handle event processor events
    this.eventProcessor.on('event.processed', (data) => {
      this.emit('integration.event.processed', data);
    });
    
    this.eventProcessor.on('event.failed', (data) => {
      this.emit('integration.event.failed', data);
    });
  }

  private setupIntegrationEventHandlers(integration: BaseIntegration): void {
    // Forward all integration events
    integration.on('integration.event', (event) => {
      this.eventProcessor.processEvent(event);
    });
    
    integration.on('auth.refreshed', (data) => {
      this.emit('integration.auth.refreshed', data);
    });
    
    integration.on('auth.failed', (data) => {
      this.emit('integration.auth.failed', data);
    });
    
    integration.on('webhook.processed', (data) => {
      this.emit('webhook.processed', data);
    });
    
    integration.on('webhook.error', (data) => {
      this.emit('webhook.error', data);
    });
    
    integration.on('config.updated', (data) => {
      this.emit('integration.config.updated', data);
    });
  }
}
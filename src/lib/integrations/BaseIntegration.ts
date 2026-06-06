// @ts-nocheck
// Base Integration Class
// Foundation for all third-party API integrations with comprehensive error handling and security

import { 
  APIConnectionConfig, 
  APIResponse, 
  IntegrationHealth, 
  IntegrationEvent, 
  IntegrationEventType,
  WebhookPayload,
  SyncResult,
  IntegrationAuditLog 
} from './types';
import { auditLogger } from '@/lib/security/auditLogger';
import { RateLimiter } from './RateLimiter';
import { RetryManager } from './RetryManager';
import { WebhookValidator } from './WebhookValidator';
import { EventEmitter } from 'events';

export abstract class BaseIntegration extends EventEmitter {
  protected config: APIConnectionConfig;
  protected rateLimiter: RateLimiter;
  protected retryManager: RetryManager;
  protected webhookValidator: WebhookValidator;
  protected healthStatus: IntegrationHealth;
  protected lastActivity: Date;
  protected requestCount: number = 0;
  protected errorCount: number = 0;

  constructor(config: APIConnectionConfig) {
    super();
    this.config = config;
    this.rateLimiter = new RateLimiter(config.settings.rateLimit);
    this.retryManager = new RetryManager({
      maxAttempts: config.settings.retryAttempts || 3,
      baseDelay: config.settings.retryDelay || 1000,
      maxDelay: 30000,
      backoffMultiplier: 2
    });
    this.webhookValidator = new WebhookValidator(config.credentials.webhookSecret);
    this.healthStatus = {
      providerId: config.name,
      isHealthy: true,
      lastCheck: new Date(),
      responseTime: 0,
      errorRate: 0,
      uptimePercentage: 100,
      issues: []
    };
    this.lastActivity = new Date();
    
    // Set up health check interval
    this.setupHealthChecks();
  }

  // Abstract methods that must be implemented by specific integrations
  abstract authenticate(): Promise<boolean>;
  abstract testConnection(): Promise<boolean>;
  abstract syncData(): Promise<SyncResult>;
  abstract handleWebhook(payload: WebhookPayload): Promise<void>;
  abstract getProviderSpecificData(endpoint: string, params?: any): Promise<any>;

  // Core HTTP request method with comprehensive error handling
  protected async makeRequest<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH',
    endpoint: string,
    data?: any,
    options: {
      headers?: Record<string, string>;
      timeout?: number;
      retryable?: boolean;
      skipRateLimit?: boolean;
    } = {}
  ): Promise<APIResponse<T>> {
    const startTime = Date.now();
    const requestId = this.generateRequestId();
    
    try {
      // Check rate limits
      if (!options.skipRateLimit && this.rateLimiter) {
        await this.rateLimiter.checkLimit();
      }

      // Prepare request
      const url = this.buildUrl(endpoint);
      const headers = this.buildHeaders(options.headers);
      const timeout = options.timeout || this.config.settings.timeout || 30000;

      // Log request
      await this.logRequest(requestId, method, url, data);

      // Make the actual request
      const response = await this.executeRequest(method, url, data, headers, timeout);
      
      // Update metrics
      this.updateMetrics(true, Date.now() - startTime);
      
      // Log response
      await this.logResponse(requestId, response);

      // Handle rate limiting info
      this.updateRateLimitInfo(response);

      return {
        success: true,
        data: response.data,
        statusCode: response.status,
        headers: response.headers,
        rateLimit: this.extractRateLimitInfo(response)
      };

    } catch (error) {
      // Update error metrics
      this.updateMetrics(false, Date.now() - startTime);
      
      // Log error
      await this.logError(requestId, error);
      
      // Handle retryable errors
      if (options.retryable !== false && this.isRetryableError(error)) {
        return this.retryManager.executeWithRetry(
          () => this.makeRequest(method, endpoint, data, { ...options, retryable: false })
        );
      }

      return {
        success: false,
        error: this.formatError(error),
        statusCode: this.getErrorStatusCode(error)
      };
    }
  }

  // Authentication token management
  protected async ensureAuthenticated(): Promise<boolean> {
    if (!this.isTokenValid()) {
      return this.refreshAuthentication();
    }
    return true;
  }

  protected isTokenValid(): boolean {
    // Check if current tokens are still valid
    if (!this.config.credentials.accessToken) return false;
    
    // If token has expiration, check it
    if (this.config.metadata?.tokenExpires) {
      return new Date(this.config.metadata.tokenExpires) > new Date();
    }
    
    return true;
  }

  protected async refreshAuthentication(): Promise<boolean> {
    try {
      const success = await this.authenticate();
      if (success) {
        this.emit('auth.refreshed', { providerId: this.config.name });
      } else {
        this.emit('auth.failed', { providerId: this.config.name });
      }
      return success;
    } catch (error) {
      this.emit('auth.error', { providerId: this.config.name, error });
      return false;
    }
  }

  // Webhook handling
  async processWebhook(payload: WebhookPayload): Promise<void> {
    try {
      // Validate webhook signature
      if (!this.webhookValidator.validate(payload)) {
        throw new Error('Invalid webhook signature');
      }

      // Process the webhook
      await this.handleWebhook(payload);
      
      // Emit event
      this.emit('webhook.processed', { 
        providerId: this.config.name, 
        event: payload.event 
      });

    } catch (error) {
      this.emit('webhook.error', { 
        providerId: this.config.name, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      throw error;
    }
  }

  // Health monitoring
  async checkHealth(): Promise<IntegrationHealth> {
    const startTime = Date.now();
    
    try {
      const isHealthy = await this.testConnection();
      const responseTime = Date.now() - startTime;
      
      this.healthStatus = {
        ...this.healthStatus,
        isHealthy,
        lastCheck: new Date(),
        responseTime,
        errorRate: this.calculateErrorRate(),
        uptimePercentage: this.calculateUptimePercentage(),
        issues: isHealthy ? [] : ['Connection test failed']
      };
      
      this.emit('health.checked', this.healthStatus);
      
    } catch (error) {
      this.healthStatus = {
        ...this.healthStatus,
        isHealthy: false,
        lastCheck: new Date(),
        responseTime: Date.now() - startTime,
        issues: [error instanceof Error ? error.message : 'Unknown error']
      };
    }
    
    return this.healthStatus;
  }

  // Event emission helpers
  protected emitEvent(type: IntegrationEventType, data: any): void {
    const event: IntegrationEvent = {
      id: this.generateEventId(),
      type,
      providerId: this.config.name,
      tenantId: this.config.credentials.tenantId || 'default',
      data,
      timestamp: new Date(),
      processed: false,
      retryCount: 0
    };
    
    this.emit('integration.event', event);
  }

  // Configuration management
  updateConfig(newConfig: Partial<APIConnectionConfig>): void {
    this.config = { ...this.config, ...newConfig };
    
    // Update rate limiter if settings changed
    if (newConfig.settings?.rateLimit) {
      this.rateLimiter = new RateLimiter(newConfig.settings.rateLimit);
    }
    
    // Update retry manager if settings changed
    if (newConfig.settings?.retryAttempts || newConfig.settings?.retryDelay) {
      this.retryManager = new RetryManager({
        maxAttempts: newConfig.settings?.retryAttempts || 3,
        baseDelay: newConfig.settings?.retryDelay || 1000,
        maxDelay: 30000,
        backoffMultiplier: 2
      });
    }
    
    this.emit('config.updated', { providerId: this.config.name });
  }

  // Utility methods
  protected buildUrl(endpoint: string): string {
    const baseUrl = this.config.credentials.baseUrl || this.getDefaultBaseUrl();
    return `${baseUrl.replace(/\/$/, '')}/${endpoint.replace(/^\//, '')}`;
  }

  protected buildHeaders(customHeaders: Record<string, string> = {}): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': 'DevAgency-Integration/1.0',
      ...customHeaders
    };

    // Add authentication headers
    if (this.config.credentials.accessToken) {
      headers['Authorization'] = `Bearer ${this.config.credentials.accessToken}`;
    } else if (this.config.credentials.apiKey) {
      headers['X-API-Key'] = this.config.credentials.apiKey;
    }

    return headers;
  }

  protected generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  protected generateEventId(): string {
    return `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  protected updateMetrics(success: boolean, duration: number): void {
    this.requestCount++;
    this.lastActivity = new Date();
    
    if (!success) {
      this.errorCount++;
    }
    
    // Update health status
    this.healthStatus.responseTime = (this.healthStatus.responseTime + duration) / 2;
    this.healthStatus.errorRate = this.calculateErrorRate();
  }

  protected calculateErrorRate(): number {
    if (this.requestCount === 0) return 0;
    return (this.errorCount / this.requestCount) * 100;
  }

  protected calculateUptimePercentage(): number {
    // This is a simplified calculation - in production, you'd want to track this more accurately
    const errorRate = this.calculateErrorRate();
    return Math.max(0, 100 - errorRate);
  }

  protected isRetryableError(error: any): boolean {
    // Define which errors are retryable
    const retryableStatuses = [408, 429, 500, 502, 503, 504];
    const statusCode = this.getErrorStatusCode(error);
    
    return retryableStatuses.includes(statusCode) || 
           (error.code === 'ECONNRESET') ||
           (error.code === 'ETIMEDOUT');
  }

  protected getErrorStatusCode(error: any): number {
    return error.response?.status || error.statusCode || 500;
  }

  protected formatError(error: any): string {
    if (error.response?.data?.message) {
      return error.response.data.message;
    }
    if (error.message) {
      return error.message;
    }
    return 'Unknown error occurred';
  }

  protected setupHealthChecks(): void {
    // Check health every 5 minutes
    setInterval(() => {
      this.checkHealth().catch(error => {
        console.error(`Health check failed for ${this.config.name}:`, error);
      });
    }, 5 * 60 * 1000);
  }

  // Abstract methods that should be implemented by specific integrations
  protected abstract getDefaultBaseUrl(): string;
  protected abstract executeRequest(
    method: string, 
    url: string, 
    data: any, 
    headers: Record<string, string>, 
    timeout: number
  ): Promise<any>;
  protected abstract extractRateLimitInfo(response: any): any;
  protected abstract updateRateLimitInfo(response: any): void;

  // Audit logging
  protected async logRequest(requestId: string, method: string, url: string, data?: any): Promise<void> {
    const auditLog: Partial<IntegrationAuditLog> = {
      tenantId: this.config.credentials.tenantId || 'default',
      providerId: this.config.name,
      action: `${method} ${url}`,
      userId: 'system',
      timestamp: new Date(),
      details: {
        method,
        endpoint: url,
        requestData: data ? JSON.stringify(data) : undefined,
        statusCode: 0,
        duration: 0,
        ipAddress: 'system',
        userAgent: 'DevAgency-Integration/1.0'
      }
    };

    // Store audit log (implement based on your audit system)
    await auditLogger.logEvent(
      {
        tenantId: auditLog.tenantId!,
        userId: auditLog.userId!,
        ipAddress: auditLog.details!.ipAddress,
        userAgent: auditLog.details!.userAgent,
        method: auditLog.details!.method,
        endpoint: auditLog.details!.endpoint
      },
      {
        eventType: 'api_request',
        category: 'integration',
        severity: 'info',
        description: `Integration API request: ${method} ${url}`,
        metadata: {
          requestId,
          providerId: this.config.name,
          requestData: data
        }
      }
    );
  }

  protected async logResponse(requestId: string, response: any): Promise<void> {
    await auditLogger.logEvent(
      {
        tenantId: this.config.credentials.tenantId || 'default',
        userId: 'system',
        ipAddress: 'system',
        userAgent: 'DevAgency-Integration/1.0',
        method: 'RESPONSE',
        endpoint: response.url || 'unknown'
      },
      {
        eventType: 'api_response',
        category: 'integration',
        severity: 'info',
        description: `Integration API response: ${response.status}`,
        metadata: {
          requestId,
          providerId: this.config.name,
          statusCode: response.status,
          responseHeaders: response.headers
        }
      }
    );
  }

  protected async logError(requestId: string, error: any): Promise<void> {
    await auditLogger.logEvent(
      {
        tenantId: this.config.credentials.tenantId || 'default',
        userId: 'system',
        ipAddress: 'system',
        userAgent: 'DevAgency-Integration/1.0',
        method: 'ERROR',
        endpoint: 'unknown'
      },
      {
        eventType: 'api_error',
        category: 'integration',
        severity: 'error',
        description: `Integration API error: ${this.formatError(error)}`,
        metadata: {
          requestId,
          providerId: this.config.name,
          error: error.message || 'Unknown error',
          statusCode: this.getErrorStatusCode(error)
        }
      }
    );
  }

  // Getters for status
  get isHealthy(): boolean {
    return this.healthStatus.isHealthy;
  }

  get isActive(): boolean {
    return this.config.isActive;
  }

  get name(): string {
    return this.config.name;
  }

  get type(): string {
    return this.config.type;
  }

  get lastSync(): Date | undefined {
    return this.config.lastSync;
  }

  get errorRate(): number {
    return this.healthStatus.errorRate;
  }

  get responseTime(): number {
    return this.healthStatus.responseTime;
  }
}

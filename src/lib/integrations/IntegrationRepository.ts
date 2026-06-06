// @ts-nocheck
// Integration Repository
// Database operations for integration configurations and analytics

import mongoose from 'mongoose';
import { 
  APIConnectionConfig, 
  APIProvider, 
  IntegrationEvent, 
  IntegrationAnalytics 
} from './types';

// Database schemas
const integrationConfigSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  type: { type: String, required: true },
  tenantId: { type: String, required: true },
  credentials: {
    apiKey: String,
    apiSecret: String,
    accessToken: String,
    refreshToken: String,
    clientId: String,
    clientSecret: String,
    webhookSecret: String,
    baseUrl: String,
    organizationId: String
  },
  settings: {
    timeout: { type: Number, default: 30000 },
    retryAttempts: { type: Number, default: 3 },
    retryDelay: { type: Number, default: 1000 },
    rateLimit: {
      maxRequests: { type: Number, default: 100 },
      windowMs: { type: Number, default: 60000 }
    },
    webhookUrl: String,
    syncEnabled: { type: Boolean, default: true },
    syncDirection: { type: String, enum: ['inbound', 'outbound', 'bidirectional'], default: 'bidirectional' },
    fieldMappings: { type: Map, of: String },
    filterRules: [{
      field: String,
      operator: { type: String, enum: ['equals', 'contains', 'startsWith', 'endsWith', 'regex'] },
      value: String,
      include: Boolean
    }]
  },
  isActive: { type: Boolean, default: true },
  lastSync: Date,
  syncInterval: { type: Number, default: 60 }, // minutes
  errorCount: { type: Number, default: 0 },
  lastError: String,
  metadata: { type: Map, of: mongoose.Schema.Types.Mixed },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const integrationEventSchema = new mongoose.Schema({
  type: { type: String, required: true },
  providerId: { type: String, required: true },
  tenantId: { type: String, required: true },
  data: { type: mongoose.Schema.Types.Mixed, required: true },
  timestamp: { type: Date, required: true },
  processed: { type: Boolean, default: false },
  error: String,
  retryCount: { type: Number, default: 0 },
  nextRetry: Date
});

const integrationAnalyticsSchema = new mongoose.Schema({
  providerId: { type: String, required: true },
  tenantId: { type: String, required: true },
  period: { type: String, enum: ['hour', 'day', 'week', 'month'], required: true },
  metrics: {
    totalRequests: { type: Number, default: 0 },
    successfulRequests: { type: Number, default: 0 },
    failedRequests: { type: Number, default: 0 },
    averageResponseTime: { type: Number, default: 0 },
    dataTransferred: { type: Number, default: 0 },
    webhooksReceived: { type: Number, default: 0 },
    syncOperations: { type: Number, default: 0 },
    rateLimitHits: { type: Number, default: 0 }
  },
  timestamp: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now }
});

// Add compound indexes for better performance
integrationConfigSchema.index({ tenantId: 1, type: 1 });
integrationEventSchema.index({ providerId: 1, timestamp: -1 });
integrationEventSchema.index({ processed: 1, nextRetry: 1 });
integrationAnalyticsSchema.index({ providerId: 1, period: 1, timestamp: -1 });

const IntegrationConfig = mongoose.models.IntegrationConfig || mongoose.model('IntegrationConfig', integrationConfigSchema);
const IntegrationEvent = mongoose.models.IntegrationEvent || mongoose.model('IntegrationEvent', integrationEventSchema);
const IntegrationAnalytics = mongoose.models.IntegrationAnalytics || mongoose.model('IntegrationAnalytics', integrationAnalyticsSchema);

export class IntegrationRepository {
  // Configuration management
  async saveIntegrationConfig(config: APIConnectionConfig): Promise<void> {
    const updateData = {
      ...config,
      updatedAt: new Date()
    };
    
    await IntegrationConfig.findOneAndUpdate(
      { name: config.name },
      updateData,
      { upsert: true, new: true }
    );
  }

  async getIntegrationConfig(name: string): Promise<APIConnectionConfig | null> {
    const config = await IntegrationConfig.findOne({ name });
    return config ? config.toObject() : null;
  }

  async getIntegrationConfigs(tenantId: string): Promise<APIConnectionConfig[]> {
    const configs = await IntegrationConfig.find({ tenantId });
    return configs.map(config => config.toObject());
  }

  async getIntegrationConfigsByType(tenantId: string, type: string): Promise<APIConnectionConfig[]> {
    const configs = await IntegrationConfig.find({ tenantId, type });
    return configs.map(config => config.toObject());
  }

  async deleteIntegrationConfig(name: string): Promise<void> {
    await IntegrationConfig.deleteOne({ name });
  }

  async updateIntegrationLastSync(name: string, lastSync: Date): Promise<void> {
    await IntegrationConfig.findOneAndUpdate(
      { name },
      { lastSync, updatedAt: new Date() }
    );
  }

  async incrementErrorCount(name: string, error: string): Promise<void> {
    await IntegrationConfig.findOneAndUpdate(
      { name },
      { 
        $inc: { errorCount: 1 },
        lastError: error,
        updatedAt: new Date()
      }
    );
  }

  async resetErrorCount(name: string): Promise<void> {
    await IntegrationConfig.findOneAndUpdate(
      { name },
      { 
        errorCount: 0,
        $unset: { lastError: 1 },
        updatedAt: new Date()
      }
    );
  }

  // Event management
  async saveIntegrationEvent(event: IntegrationEvent): Promise<void> {
    const eventDoc = new IntegrationEvent(event);
    await eventDoc.save();
  }

  async getIntegrationEvents(providerId?: string, limit: number = 100): Promise<IntegrationEvent[]> {
    const query = providerId ? { providerId } : {};
    const events = await IntegrationEvent.find(query)
      .sort({ timestamp: -1 })
      .limit(limit);
    
    return events.map(event => event.toObject());
  }

  async getUnprocessedEvents(limit: number = 100): Promise<IntegrationEvent[]> {
    const events = await IntegrationEvent.find({ processed: false })
      .sort({ timestamp: 1 })
      .limit(limit);
    
    return events.map(event => event.toObject());
  }

  async markEventProcessed(eventId: string): Promise<void> {
    await IntegrationEvent.findByIdAndUpdate(eventId, { processed: true });
  }

  async updateEventError(eventId: string, error: string, nextRetry?: Date): Promise<void> {
    await IntegrationEvent.findByIdAndUpdate(eventId, {
      error,
      $inc: { retryCount: 1 },
      nextRetry
    });
  }

  async getEventsToRetry(): Promise<IntegrationEvent[]> {
    const now = new Date();
    const events = await IntegrationEvent.find({
      processed: false,
      error: { $exists: true },
      nextRetry: { $lte: now },
      retryCount: { $lt: 3 }
    }).sort({ nextRetry: 1 });
    
    return events.map(event => event.toObject());
  }

  // Analytics
  async saveIntegrationAnalytics(analytics: IntegrationAnalytics): Promise<void> {
    await IntegrationAnalytics.findOneAndUpdate(
      {
        providerId: analytics.providerId,
        period: analytics.period,
        timestamp: analytics.timestamp
      },
      analytics,
      { upsert: true, new: true }
    );
  }

  async getIntegrationAnalytics(
    providerId: string,
    period: 'hour' | 'day' | 'week' | 'month'
  ): Promise<IntegrationAnalytics | null> {
    const analytics = await IntegrationAnalytics.findOne({
      providerId,
      period
    }).sort({ timestamp: -1 });
    
    return analytics ? analytics.toObject() : null;
  }

  async getIntegrationAnalyticsHistory(
    providerId: string,
    period: 'hour' | 'day' | 'week' | 'month',
    limit: number = 30
  ): Promise<IntegrationAnalytics[]> {
    const analytics = await IntegrationAnalytics.find({
      providerId,
      period
    })
      .sort({ timestamp: -1 })
      .limit(limit);
    
    return analytics.map(analytic => analytic.toObject());
  }

  async aggregateAnalytics(
    tenantId: string,
    period: 'hour' | 'day' | 'week' | 'month',
    startDate: Date,
    endDate: Date
  ): Promise<any> {
    const pipeline = [
      {
        $match: {
          tenantId,
          period,
          timestamp: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: null,
          totalRequests: { $sum: '$metrics.totalRequests' },
          successfulRequests: { $sum: '$metrics.successfulRequests' },
          failedRequests: { $sum: '$metrics.failedRequests' },
          averageResponseTime: { $avg: '$metrics.averageResponseTime' },
          dataTransferred: { $sum: '$metrics.dataTransferred' },
          webhooksReceived: { $sum: '$metrics.webhooksReceived' },
          syncOperations: { $sum: '$metrics.syncOperations' },
          rateLimitHits: { $sum: '$metrics.rateLimitHits' },
          providers: { $addToSet: '$providerId' }
        }
      }
    ];

    const result = await IntegrationAnalytics.aggregate(pipeline);
    return result[0] || {};
  }

  // Provider management
  async getAvailableProviders(): Promise<APIProvider[]> {
    // This would typically be stored in a database or configuration
    // For now, returning hardcoded providers
    return [
      // Project Management
      {
        id: 'jira',
        name: 'Jira',
        type: 'project_management',
        authType: 'oauth2',
        documentation: 'https://developer.atlassian.com/cloud/jira/platform/rest/v3/',
        rateLimit: { requests: 100, period: 60 },
        webhookSupport: true,
        requiredScopes: ['read:jira-user', 'read:jira-work', 'write:jira-work'],
        endpoints: {
          auth: 'https://auth.atlassian.com/authorize',
          token: 'https://auth.atlassian.com/oauth/token',
          webhook: 'https://api.atlassian.com/ex/jira/{cloudId}/rest/api/3/webhook'
        }
      },
      {
        id: 'asana',
        name: 'Asana',
        type: 'project_management',
        authType: 'oauth2',
        documentation: 'https://developers.asana.com/docs',
        rateLimit: { requests: 1500, period: 60 },
        webhookSupport: true,
        requiredScopes: ['default'],
        endpoints: {
          auth: 'https://app.asana.com/-/oauth_authorize',
          token: 'https://app.asana.com/-/oauth_token',
          webhook: 'https://app.asana.com/api/1.0/webhooks'
        }
      },
      // Communication
      {
        id: 'slack',
        name: 'Slack',
        type: 'communication',
        authType: 'oauth2',
        documentation: 'https://api.slack.com/',
        rateLimit: { requests: 50, period: 60 },
        webhookSupport: true,
        requiredScopes: ['chat:write', 'channels:read', 'users:read'],
        endpoints: {
          auth: 'https://slack.com/oauth/v2/authorize',
          token: 'https://slack.com/api/oauth.v2.access',
          webhook: 'https://slack.com/api/apps.event.authorizations.list'
        }
      },
      // Version Control
      {
        id: 'github',
        name: 'GitHub',
        type: 'version_control',
        authType: 'oauth2',
        documentation: 'https://docs.github.com/en/rest',
        rateLimit: { requests: 5000, period: 3600 },
        webhookSupport: true,
        requiredScopes: ['repo', 'user:email'],
        endpoints: {
          auth: 'https://github.com/login/oauth/authorize',
          token: 'https://github.com/login/oauth/access_token',
          webhook: 'https://api.github.com/repos/{owner}/{repo}/hooks'
        }
      },
      // Deployment
      {
        id: 'vercel',
        name: 'Vercel',
        type: 'deployment',
        authType: 'bearer',
        documentation: 'https://vercel.com/docs/rest-api',
        rateLimit: { requests: 3000, period: 3600 },
        webhookSupport: true,
        endpoints: {
          webhook: 'https://api.vercel.com/v1/integrations/webhooks'
        }
      },
      {
        id: 'netlify',
        name: 'Netlify',
        type: 'deployment',
        authType: 'bearer',
        documentation: 'https://docs.netlify.com/api/get-started/',
        rateLimit: { requests: 500, period: 3600 },
        webhookSupport: true,
        endpoints: {
          webhook: 'https://api.netlify.com/api/v1/hooks'
        }
      },
      // Cloud Services
      {
        id: 'aws',
        name: 'AWS',
        type: 'cloud_services',
        authType: 'api_key',
        documentation: 'https://docs.aws.amazon.com/general/latest/gr/aws-apis.html',
        rateLimit: { requests: 100, period: 1 },
        webhookSupport: true,
        endpoints: {}
      },
      {
        id: 'azure',
        name: 'Microsoft Azure',
        type: 'cloud_services',
        authType: 'oauth2',
        documentation: 'https://docs.microsoft.com/en-us/rest/api/azure/',
        rateLimit: { requests: 200, period: 60 },
        webhookSupport: true,
        requiredScopes: ['https://management.azure.com/user_impersonation'],
        endpoints: {
          auth: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
          token: 'https://login.microsoftonline.com/common/oauth2/v2.0/token'
        }
      }
    ];
  }

  // Cleanup old records
  async cleanupOldEvents(olderThan: Date): Promise<number> {
    const result = await IntegrationEvent.deleteMany({
      timestamp: { $lt: olderThan },
      processed: true
    });
    return result.deletedCount;
  }

  async cleanupOldAnalytics(olderThan: Date): Promise<number> {
    const result = await IntegrationAnalytics.deleteMany({
      timestamp: { $lt: olderThan }
    });
    return result.deletedCount;
  }

  // Health check
  async healthCheck(): Promise<boolean> {
    try {
      await IntegrationConfig.countDocuments();
      return true;
    } catch (error) {
      console.error('Integration repository health check failed:', error);
      return false;
    }
  }
}

export default IntegrationRepository;

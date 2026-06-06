// Third-party API Integration Types
// Comprehensive type definitions for all external service integrations

export interface APICredentials {
  apiKey?: string;
  apiSecret?: string;
  accessToken?: string;
  refreshToken?: string;
  clientId?: string;
  clientSecret?: string;
  webhookSecret?: string;
  baseUrl?: string;
  tenantId?: string;
  organizationId?: string;
}

export interface APIConnectionConfig {
  name: string;
  type: IntegrationType;
  credentials: APICredentials;
  settings: APISettings;
  isActive: boolean;
  lastSync?: Date;
  syncInterval?: number; // minutes
  errorCount: number;
  lastError?: string;
  metadata?: Record<string, any>;
}

export interface APISettings {
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
  rateLimit?: {
    maxRequests: number;
    windowMs: number;
  };
  webhookUrl?: string;
  syncEnabled?: boolean;
  syncDirection?: 'inbound' | 'outbound' | 'bidirectional';
  fieldMappings?: Record<string, string>;
  filterRules?: FilterRule[];
}

export interface FilterRule {
  field: string;
  operator: 'equals' | 'contains' | 'startsWith' | 'endsWith' | 'regex';
  value: string;
  include: boolean;
}

export type IntegrationType = 
  | 'project_management'
  | 'communication'
  | 'version_control'
  | 'deployment'
  | 'cloud_services'
  | 'design'
  | 'social_media'
  | 'analytics'
  | 'storage'
  | 'database';

export interface APIProvider {
  id: string;
  name: string;
  type: IntegrationType;
  authType: 'oauth2' | 'api_key' | 'bearer' | 'basic';
  documentation: string;
  rateLimit: {
    requests: number;
    period: number; // seconds
  };
  webhookSupport: boolean;
  requiredScopes?: string[];
  endpoints: {
    auth?: string;
    token?: string;
    revoke?: string;
    webhook?: string;
  };
}

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  statusCode?: number;
  headers?: Record<string, string>;
  rateLimit?: {
    limit: number;
    remaining: number;
    reset: number;
  };
}

export interface SyncResult {
  success: boolean;
  recordsProcessed: number;
  recordsCreated: number;
  recordsUpdated: number;
  recordsSkipped: number;
  errors: string[];
  duration: number;
  timestamp: Date;
}

export interface WebhookPayload {
  event: string;
  provider: string;
  data: any;
  timestamp: Date;
  signature?: string;
}

export interface IntegrationHealth {
  providerId: string;
  isHealthy: boolean;
  lastCheck: Date;
  responseTime: number;
  errorRate: number;
  uptimePercentage: number;
  issues: string[];
}

// Specific integration data types
export interface ProjectData {
  id: string;
  name: string;
  description?: string;
  status: string;
  assignees: string[];
  createdAt: Date;
  updatedAt: Date;
  dueDate?: Date;
  tags?: string[];
  priority?: 'low' | 'medium' | 'high' | 'urgent';
}

export interface TaskData {
  id: string;
  title: string;
  description?: string;
  status: string;
  assignee?: string;
  projectId: string;
  createdAt: Date;
  updatedAt: Date;
  dueDate?: Date;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  labels?: string[];
  comments?: CommentData[];
}

export interface CommentData {
  id: string;
  content: string;
  author: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface DeploymentData {
  id: string;
  projectId: string;
  environment: string;
  status: 'pending' | 'building' | 'deployed' | 'failed';
  commitHash?: string;
  branch?: string;
  url?: string;
  createdAt: Date;
  completedAt?: Date;
  logs?: string[];
}

export interface UserData {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role?: string;
  isActive: boolean;
  lastActive?: Date;
}

export interface NotificationData {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  recipient: string;
  read: boolean;
  createdAt: Date;
  actionUrl?: string;
}

// Integration event types
export type IntegrationEventType = 
  | 'project.created'
  | 'project.updated'
  | 'project.deleted'
  | 'task.created'
  | 'task.updated'
  | 'task.completed'
  | 'task.deleted'
  | 'deployment.started'
  | 'deployment.completed'
  | 'deployment.failed'
  | 'user.created'
  | 'user.updated'
  | 'user.deleted'
  | 'notification.created'
  | 'sync.started'
  | 'sync.completed'
  | 'sync.failed'
  | 'webhook.received'
  | 'rate_limit.exceeded'
  | 'auth.expired'
  | 'connection.lost'
  | 'connection.restored';

export interface IntegrationEvent {
  id: string;
  type: IntegrationEventType;
  providerId: string;
  tenantId: string;
  data: any;
  timestamp: Date;
  processed: boolean;
  error?: string;
  retryCount: number;
  nextRetry?: Date;
}

export interface IntegrationAnalytics {
  providerId: string;
  period: 'hour' | 'day' | 'week' | 'month';
  metrics: {
    totalRequests: number;
    successfulRequests: number;
    failedRequests: number;
    averageResponseTime: number;
    dataTransferred: number;
    webhooksReceived: number;
    syncOperations: number;
    rateLimitHits: number;
  };
  timestamp: Date;
}

export interface IntegrationAuditLog {
  id: string;
  tenantId: string;
  providerId: string;
  action: string;
  userId: string;
  timestamp: Date;
  details: {
    method: string;
    endpoint: string;
    requestData?: any;
    responseData?: any;
    statusCode: number;
    duration: number;
    ipAddress: string;
    userAgent: string;
  };
}
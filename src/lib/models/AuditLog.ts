// @ts-nocheck
import mongoose, { Schema, Document, Model } from 'mongoose';

export type AuditEventType = 
  // Authentication events
  | 'user_login' | 'user_logout' | 'user_login_failed' | 'password_reset' | 'password_changed'
  | 'mfa_enabled' | 'mfa_disabled' | 'mfa_verification_failed' | 'account_locked' | 'account_unlocked'
  
  // Authorization events  
  | 'access_granted' | 'access_denied' | 'permission_changed' | 'role_changed'
  
  // Data access events
  | 'data_created' | 'data_read' | 'data_updated' | 'data_deleted' | 'data_exported'
  | 'bulk_operation' | 'file_uploaded' | 'file_downloaded'
  
  // System events
  | 'api_key_created' | 'api_key_revoked' | 'integration_enabled' | 'integration_disabled'
  | 'system_config_changed' | 'backup_created' | 'backup_restored'
  
  // Security events
  | 'security_violation' | 'suspicious_activity' | 'rate_limit_exceeded' | 'ip_blocked'
  | 'device_registered' | 'device_unregistered' | 'trust_score_changed'
  
  // Tenant events
  | 'tenant_created' | 'tenant_updated' | 'tenant_suspended' | 'tenant_deleted'
  | 'subscription_changed' | 'billing_updated' | 'usage_threshold_exceeded'
  
  // Compliance events
  | 'gdpr_request' | 'data_retention_applied' | 'privacy_policy_accepted';

export type AuditCategory = 
  | 'authentication' | 'authorization' | 'data' | 'system' | 'security' | 'tenant' | 'compliance';

export type AuditSeverity = 'low' | 'medium' | 'high' | 'critical';

export type AuditRiskLevel = 'none' | 'low' | 'medium' | 'high' | 'critical';

export interface IAuditLog extends Document {
  _id: string;
  
  // Event identification
  eventType: AuditEventType;
  category: AuditCategory;
  severity: AuditSeverity;
  riskLevel: AuditRiskLevel;
  
  // Context information
  tenantId?: string;
  userId?: string;
  sessionId?: string;
  requestId?: string;
  correlationId?: string;
  
  // Request details
  ipAddress: string;
  userAgent: string;
  method?: string;
  endpoint?: string;
  statusCode?: number;
  
  // Event details
  description: string;
  resource?: string;
  resourceId?: string;
  resourceType?: string;
  
  // Data changes (for data modification events)
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  changedFields?: string[];
  
  // Additional metadata
  metadata: Record<string, any>;
  tags: string[];
  
  // Geolocation (if available)
  location?: {
    country?: string;
    region?: string;
    city?: string;
    coordinates?: [number, number]; // [longitude, latitude]
  };
  
  // Timing
  duration?: number; // milliseconds
  timestamp: Date;
  createdAt: Date;
  
  // Compliance and retention
  retainUntil?: Date;
  isArchived: boolean;
  complianceFlags: string[];
}

const AuditLogSchema = new Schema<IAuditLog>({
  // Event identification
  eventType: {
    type: String,
    required: true,
    index: true
  },
  category: {
    type: String,
    enum: ['authentication', 'authorization', 'data', 'system', 'security', 'tenant', 'compliance'],
    required: true,
    index: true
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    required: true,
    index: true
  },
  riskLevel: {
    type: String,
    enum: ['none', 'low', 'medium', 'high', 'critical'],
    required: true,
    index: true
  },
  
  // Context information
  tenantId: {
    type: String,
    index: true
  },
  userId: {
    type: String,
    index: true
  },
  sessionId: {
    type: String,
    index: true
  },
  requestId: {
    type: String,
    index: true
  },
  correlationId: {
    type: String,
    index: true
  },
  
  // Request details
  ipAddress: {
    type: String,
    required: true,
    index: true
  },
  userAgent: {
    type: String,
    required: true
  },
  method: {
    type: String,
    enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS']
  },
  endpoint: {
    type: String,
    index: true
  },
  statusCode: {
    type: Number
  },
  
  // Event details
  description: {
    type: String,
    required: true
  },
  resource: {
    type: String,
    index: true
  },
  resourceId: {
    type: String,
    index: true
  },
  resourceType: {
    type: String,
    index: true
  },
  
  // Data changes
  oldValues: {
    type: Schema.Types.Mixed
  },
  newValues: {
    type: Schema.Types.Mixed
  },
  changedFields: [{
    type: String
  }],
  
  // Additional metadata
  metadata: {
    type: Schema.Types.Mixed,
    default: {}
  },
  tags: [{
    type: String,
    index: true
  }],
  
  // Geolocation
  location: {
    country: String,
    region: String,
    city: String,
    coordinates: {
      type: [Number], // [longitude, latitude]
      index: '2dsphere'
    }
  },
  
  // Timing
  duration: {
    type: Number // milliseconds
  },
  timestamp: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  
  // Compliance and retention
  retainUntil: {
    type: Date,
    index: { expireAfterSeconds: 0 }
  },
  isArchived: {
    type: Boolean,
    default: false,
    index: true
  },
  complianceFlags: [{
    type: String,
    index: true
  }]
}, {
  timestamps: true,
  collection: 'audit_logs'
});

// Compound indexes for efficient querying
AuditLogSchema.index({ tenantId: 1, timestamp: -1 });
AuditLogSchema.index({ userId: 1, timestamp: -1 });
AuditLogSchema.index({ category: 1, severity: 1, timestamp: -1 });
AuditLogSchema.index({ eventType: 1, timestamp: -1 });
AuditLogSchema.index({ riskLevel: 1, timestamp: -1 });
AuditLogSchema.index({ ipAddress: 1, timestamp: -1 });

// Text index for searching descriptions and metadata
AuditLogSchema.index({ 
  description: 'text', 
  'metadata.message': 'text',
  resource: 'text',
  tags: 'text'
});

// Static methods
AuditLogSchema.statics.logEvent = async function(eventData: Partial<IAuditLog>): Promise<IAuditLog> {
  const auditLog = new this({
    ...eventData,
    timestamp: eventData.timestamp || new Date(),
    riskLevel: eventData.riskLevel || 'none',
    severity: eventData.severity || 'low',
    metadata: eventData.metadata || {},
    tags: eventData.tags || [],
    complianceFlags: eventData.complianceFlags || []
  });
  
  return await auditLog.save();
};

AuditLogSchema.statics.findByTenant = async function(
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
  const query: any = { tenantId };
  
  if (options.category) query.category = options.category;
  if (options.severity) query.severity = options.severity;
  
  if (options.startDate || options.endDate) {
    query.timestamp = {};
    if (options.startDate) query.timestamp.$gte = options.startDate;
    if (options.endDate) query.timestamp.$lte = options.endDate;
  }
  
  return this.find(query)
    .sort({ timestamp: -1 })
    .limit(options.limit || 100)
    .skip(options.skip || 0);
};

AuditLogSchema.statics.findByUser = async function(
  userId: string,
  options: {
    category?: AuditCategory;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    skip?: number;
  } = {}
): Promise<IAuditLog[]> {
  const query: any = { userId };
  
  if (options.category) query.category = options.category;
  
  if (options.startDate || options.endDate) {
    query.timestamp = {};
    if (options.startDate) query.timestamp.$gte = options.startDate;
    if (options.endDate) query.timestamp.$lte = options.endDate;
  }
  
  return this.find(query)
    .sort({ timestamp: -1 })
    .limit(options.limit || 100)
    .skip(options.skip || 0);
};

AuditLogSchema.statics.getSecurityEvents = async function(
  tenantId: string,
  hours: number = 24
): Promise<IAuditLog[]> {
  const startDate = new Date(Date.now() - hours * 60 * 60 * 1000);
  
  return this.find({
    tenantId,
    category: 'security',
    timestamp: { $gte: startDate }
  }).sort({ timestamp: -1 });
};

AuditLogSchema.statics.getFailedLoginAttempts = async function(
  ipAddress: string,
  minutes: number = 15
): Promise<number> {
  const startDate = new Date(Date.now() - minutes * 60 * 1000);
  
  return this.countDocuments({
    eventType: 'user_login_failed',
    ipAddress,
    timestamp: { $gte: startDate }
  });
};

AuditLogSchema.statics.getUserActivity = async function(
  userId: string,
  days: number = 30
): Promise<{
  loginCount: number;
  dataAccessCount: number;
  securityEvents: number;
  lastActivity: Date | null;
}> {
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  
  const [loginEvents, dataEvents, securityEvents, lastActivity] = await Promise.all([
    this.countDocuments({
      userId,
      eventType: 'user_login',
      timestamp: { $gte: startDate }
    }),
    this.countDocuments({
      userId,
      category: 'data',
      timestamp: { $gte: startDate }
    }),
    this.countDocuments({
      userId,
      category: 'security',
      severity: { $in: ['high', 'critical'] },
      timestamp: { $gte: startDate }
    }),
    this.findOne({ userId }, null, { sort: { timestamp: -1 } })
  ]);
  
  return {
    loginCount: loginEvents,
    dataAccessCount: dataEvents,
    securityEvents: securityEvents,
    lastActivity: lastActivity?.timestamp || null
  };
};

// Instance methods
AuditLogSchema.methods.archive = async function(): Promise<void> {
  this.isArchived = true;
  await this.save();
};

AuditLogSchema.methods.addComplianceFlag = async function(flag: string): Promise<void> {
  if (!this.complianceFlags.includes(flag)) {
    this.complianceFlags.push(flag);
    await this.save();
  }
};

// Ensure model is not re-compiled
const AuditLog: Model<IAuditLog> =
  (mongoose.models.AuditLog as Model<IAuditLog>) ||
  mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);

export { AuditLog };
export default AuditLog;

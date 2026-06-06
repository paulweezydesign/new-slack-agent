import mongoose, { Schema, Document } from 'mongoose';
import { TenantEventType } from '@/types/tenant';

export interface ITenantEvent extends Document {
  _id: mongoose.Types.ObjectId;
  tenantId: string;
  type: TenantEventType;
  category: 'billing' | 'usage' | 'security' | 'configuration' | 'user';
  description: string;
  metadata: Record<string, any>;
  userId?: string;
  ipAddress?: string;
  userAgent?: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  timestamp: Date;
  createdAt: Date;
  updatedAt: Date;
}

const TenantEventSchema = new Schema<ITenantEvent>({
  tenantId: {
    type: String,
    required: true,
    ref: 'Tenant',
    index: true,
  },
  type: {
    type: String,
    required: true,
    enum: [
      'tenant_created',
      'tenant_updated',
      'tenant_suspended',
      'tenant_reactivated',
      'plan_upgraded',
      'plan_downgraded',
      'billing_updated',
      'payment_succeeded',
      'payment_failed',
      'usage_threshold_exceeded',
      'user_added',
      'user_removed',
      'integration_added',
      'integration_removed',
      'security_violation',
      'data_export',
      'configuration_changed',
    ],
    index: true,
  },
  category: {
    type: String,
    required: true,
    enum: ['billing', 'usage', 'security', 'configuration', 'user'],
    index: true,
  },
  description: {
    type: String,
    required: true,
  },
  metadata: {
    type: Schema.Types.Mixed,
    default: {},
  },
  userId: {
    type: String,
    ref: 'User',
    index: true,
  },
  ipAddress: {
    type: String,
    index: true,
  },
  userAgent: {
    type: String,
  },
  severity: {
    type: String,
    required: true,
    enum: ['info', 'warning', 'error', 'critical'],
    default: 'info',
    index: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
}, {
  timestamps: true,
  collection: 'tenant_events',
});

// Indexes for performance
TenantEventSchema.index({ tenantId: 1, timestamp: -1 });
TenantEventSchema.index({ tenantId: 1, type: 1 });
TenantEventSchema.index({ tenantId: 1, category: 1 });
TenantEventSchema.index({ tenantId: 1, severity: 1 });
TenantEventSchema.index({ userId: 1, timestamp: -1 });
TenantEventSchema.index({ timestamp: -1 });

// Compound indexes for complex queries
TenantEventSchema.index({ tenantId: 1, category: 1, timestamp: -1 });
TenantEventSchema.index({ tenantId: 1, severity: 1, timestamp: -1 });

// TTL index to automatically delete old events (optional - keep for audit trail)
// TenantEventSchema.index({ timestamp: 1 }, { expireAfterSeconds: 31536000 }); // 1 year

// Static methods
TenantEventSchema.statics.createEvent = function(eventData: Partial<ITenantEvent>) {
  return this.create({
    ...eventData,
    timestamp: new Date(),
  });
};

TenantEventSchema.statics.findByTenant = function(tenantId: string, options: {
  category?: string;
  severity?: string;
  limit?: number;
  skip?: number;
} = {}) {
  const query: any = { tenantId };
  
  if (options.category) query.category = options.category;
  if (options.severity) query.severity = options.severity;
  
  return this.find(query)
    .sort({ timestamp: -1 })
    .limit(options.limit || 100)
    .skip(options.skip || 0);
};

TenantEventSchema.statics.getEventStats = function(tenantId: string, days: number = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  return this.aggregate([
    {
      $match: {
        tenantId,
        timestamp: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: {
          category: '$category',
          severity: '$severity'
        },
        count: { $sum: 1 }
      }
    },
    {
      $group: {
        _id: '$_id.category',
        severityBreakdown: {
          $push: {
            severity: '$_id.severity',
            count: '$count'
          }
        },
        totalCount: { $sum: '$count' }
      }
    }
  ]);
};

export const TenantEvent =
  (mongoose.models.TenantEvent as mongoose.Model<ITenantEvent>) ||
  mongoose.model<ITenantEvent>('TenantEvent', TenantEventSchema);

// @ts-nocheck
import mongoose, { Schema, Document } from 'mongoose';
import { TenantUsage, UsagePeriod, UsageMetric } from '@/types/tenant';

export interface ITenantUsage extends Document {
  _id: mongoose.Types.ObjectId;
  tenantId: string;
  period: UsagePeriod;
  apiCalls: UsageMetric;
  storage: UsageMetric;
  bandwidth: UsageMetric;
  activeUsers: UsageMetric;
  agents: UsageMetric;
  projects: UsageMetric;
  tasks: UsageMetric;
  workflows: UsageMetric;
  integrationCalls: UsageMetric;
  timestamp: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UsageMetricSchema = new Schema({
  current: {
    type: Number,
    required: true,
    default: 0,
  },
  limit: {
    type: Number,
    required: true,
  },
  unit: {
    type: String,
    required: true,
  },
  percentage: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
  },
  trend: {
    type: String,
    enum: ['up', 'down', 'stable'],
    default: 'stable',
  },
  previousPeriod: {
    type: Number,
  },
}, { _id: false });

const UsagePeriodSchema = new Schema({
  start: {
    type: Date,
    required: true,
  },
  end: {
    type: Date,
    required: true,
  },
  type: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'yearly'],
    required: true,
  },
}, { _id: false });

const TenantUsageSchema = new Schema<ITenantUsage>({
  tenantId: {
    type: String,
    required: true,
    ref: 'Tenant',
    index: true,
  },
  period: {
    type: UsagePeriodSchema,
    required: true,
  },
  apiCalls: {
    type: UsageMetricSchema,
    required: true,
  },
  storage: {
    type: UsageMetricSchema,
    required: true,
  },
  bandwidth: {
    type: UsageMetricSchema,
    required: true,
  },
  activeUsers: {
    type: UsageMetricSchema,
    required: true,
  },
  agents: {
    type: UsageMetricSchema,
    required: true,
  },
  projects: {
    type: UsageMetricSchema,
    required: true,
  },
  tasks: {
    type: UsageMetricSchema,
    required: true,
  },
  workflows: {
    type: UsageMetricSchema,
    required: true,
  },
  integrationCalls: {
    type: UsageMetricSchema,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
    // No `index: true` here — the TTL index declared below (with
    // expireAfterSeconds) already creates the {timestamp:1} index. Declaring
    // it twice produces a Mongoose "Duplicate schema index" warning.
  },
}, {
  timestamps: true,
  collection: 'tenant_usage',
});

// Indexes for performance
TenantUsageSchema.index({ tenantId: 1, timestamp: -1 });
TenantUsageSchema.index({ tenantId: 1, 'period.type': 1, timestamp: -1 });
TenantUsageSchema.index({ 'period.start': 1, 'period.end': 1 });

// Compound indexes for complex queries
TenantUsageSchema.index({ tenantId: 1, 'period.type': 1, 'period.start': 1 });

// TTL index to automatically delete old usage data
TenantUsageSchema.index({ timestamp: 1 }, { expireAfterSeconds: 94608000 }); // 3 years

// Instance methods
TenantUsageSchema.methods.calculateTrend = function(metric: string, previousValue?: number): 'up' | 'down' | 'stable' {
  const current = this[metric].current;
  const previous = previousValue || this[metric].previousPeriod;
  
  if (!previous || previous === 0) return 'stable';
  
  const change = ((current - previous) / previous) * 100;
  
  if (change > 5) return 'up';
  if (change < -5) return 'down';
  return 'stable';
};

TenantUsageSchema.methods.isOverThreshold = function(metric: string, threshold: number = 80): boolean {
  return this[metric].percentage >= threshold;
};

TenantUsageSchema.methods.getUtilizationSummary = function() {
  const metrics = ['apiCalls', 'storage', 'bandwidth', 'activeUsers', 'agents', 'projects', 'tasks', 'workflows', 'integrationCalls'];
  
  return metrics.map(metric => ({
    metric,
    current: this[metric].current,
    limit: this[metric].limit,
    percentage: this[metric].percentage,
    unit: this[metric].unit,
    trend: this[metric].trend,
    isOverThreshold: this.isOverThreshold(metric),
  }));
};

// Static methods
TenantUsageSchema.statics.recordUsage = async function(
  tenantId: string,
  periodType: 'daily' | 'weekly' | 'monthly' | 'yearly',
  usageData: Partial<TenantUsage>
) {
  const now = new Date();
  let periodStart: Date;
  let periodEnd: Date;
  
  switch (periodType) {
    case 'daily':
      periodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      periodEnd = new Date(periodStart.getTime() + 24 * 60 * 60 * 1000);
      break;
    case 'weekly':
      const dayOfWeek = now.getDay();
      periodStart = new Date(now.getTime() - dayOfWeek * 24 * 60 * 60 * 1000);
      periodStart.setHours(0, 0, 0, 0);
      periodEnd = new Date(periodStart.getTime() + 7 * 24 * 60 * 60 * 1000);
      break;
    case 'monthly':
      periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
      periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      break;
    case 'yearly':
      periodStart = new Date(now.getFullYear(), 0, 1);
      periodEnd = new Date(now.getFullYear() + 1, 0, 1);
      break;
  }
  
  const existingUsage = await this.findOne({
    tenantId,
    'period.type': periodType,
    'period.start': periodStart,
    'period.end': periodEnd,
  });
  
  if (existingUsage) {
    // Update existing usage record
    Object.keys(usageData).forEach(key => {
      if (key !== 'tenantId' && key !== 'period' && key !== 'timestamp') {
        existingUsage[key] = usageData[key];
      }
    });
    existingUsage.timestamp = now;
    return existingUsage.save();
  } else {
    // Create new usage record
    return this.create({
      tenantId,
      period: {
        start: periodStart,
        end: periodEnd,
        type: periodType,
      },
      timestamp: now,
      ...usageData,
    });
  }
};

TenantUsageSchema.statics.getUsageHistory = function(
  tenantId: string,
  periodType: 'daily' | 'weekly' | 'monthly' | 'yearly',
  limit: number = 30
) {
  return this.find({
    tenantId,
    'period.type': periodType,
  })
    .sort({ 'period.start': -1 })
    .limit(limit);
};

TenantUsageSchema.statics.getUsageTrends = function(tenantId: string, days: number = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  return this.aggregate([
    {
      $match: {
        tenantId,
        'period.start': { $gte: startDate },
        'period.type': 'daily'
      }
    },
    {
      $sort: { 'period.start': 1 }
    },
    {
      $project: {
        date: '$period.start',
        apiCalls: '$apiCalls.current',
        storage: '$storage.current',
        bandwidth: '$bandwidth.current',
        activeUsers: '$activeUsers.current',
        agents: '$agents.current',
        projects: '$projects.current',
        tasks: '$tasks.current',
        workflows: '$workflows.current',
        integrationCalls: '$integrationCalls.current',
      }
    }
  ]);
};

TenantUsageSchema.statics.getOverageAlerts = function(tenantId: string, threshold: number = 80) {
  return this.findOne({
    tenantId,
    'period.type': 'monthly',
    'period.start': {
      $lte: new Date(),
    },
    'period.end': {
      $gte: new Date(),
    },
    $or: [
      { 'apiCalls.percentage': { $gte: threshold } },
      { 'storage.percentage': { $gte: threshold } },
      { 'bandwidth.percentage': { $gte: threshold } },
      { 'agents.percentage': { $gte: threshold } },
      { 'projects.percentage': { $gte: threshold } },
    ]
  }).then(usage => {
    if (!usage) return [];
    
    const alerts = [];
    const metrics = ['apiCalls', 'storage', 'bandwidth', 'agents', 'projects'];
    
    metrics.forEach(metric => {
      if (usage[metric].percentage >= threshold) {
        alerts.push({
          metric,
          current: usage[metric].current,
          limit: usage[metric].limit,
          percentage: usage[metric].percentage,
          unit: usage[metric].unit,
        });
      }
    });
    
    return alerts;
  });
};

export const TenantUsage =
  (mongoose.models.TenantUsage as mongoose.Model<ITenantUsage>) ||
  mongoose.model<ITenantUsage>('TenantUsage', TenantUsageSchema);

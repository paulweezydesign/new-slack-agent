// @ts-nocheck
import mongoose, { Schema, Document } from 'mongoose';
import { PlanDefinition, PlanPricing, UsageBasedPricing, PricingTier, PlanDiscount, TenantLimits, BillingCycle } from '@/types/tenant';

export interface IPlanDefinition extends Document {
  _id: mongoose.Types.ObjectId;
  id: string;
  name: string;
  description: string;
  category: 'starter' | 'professional' | 'enterprise' | 'custom';
  pricing: PlanPricing;
  limits: TenantLimits;
  features: string[];
  isActive: boolean;
  isPublic: boolean;
  sortOrder: number;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const PricingTierSchema = new Schema({
  upTo: {
    type: Schema.Types.Mixed, // Can be number or 'unlimited'
    required: true,
  },
  pricePerUnit: {
    type: Number,
    required: true,
    min: 0,
  },
}, { _id: false });

const UsageBasedPricingSchema = new Schema({
  metric: {
    type: String,
    required: true,
  },
  tiers: {
    type: [PricingTierSchema],
    required: true,
  },
  unit: {
    type: String,
    required: true,
  },
}, { _id: false });

const PlanDiscountSchema = new Schema({
  type: {
    type: String,
    enum: ['percentage', 'fixed'],
    required: true,
  },
  value: {
    type: Number,
    required: true,
    min: 0,
  },
  duration: {
    type: Number, // Months
    min: 1,
  },
  conditions: {
    type: [String],
    default: [],
  },
}, { _id: false });

const PlanPricingSchema = new Schema({
  basePrice: {
    type: Number,
    required: true,
    min: 0,
  },
  currency: {
    type: String,
    required: true,
    default: 'USD',
  },
  billingCycle: {
    type: String,
    enum: ['monthly', 'quarterly', 'yearly'],
    required: true,
    default: 'monthly',
  },
  usageBased: {
    type: [UsageBasedPricingSchema],
    default: [],
  },
  setupFee: {
    type: Number,
    min: 0,
  },
  discount: {
    type: PlanDiscountSchema,
  },
  trialDays: {
    type: Number,
    min: 0,
    max: 365,
  },
}, { _id: false });

const TenantLimitsSchema = new Schema({
  maxAgents: {
    type: Number,
    required: true,
    min: 0,
  },
  maxConcurrentTasks: {
    type: Number,
    required: true,
    min: 0,
  },
  maxProjects: {
    type: Number,
    required: true,
    min: 0,
  },
  maxUsers: {
    type: Number,
    required: true,
    min: 0,
  },
  storageQuotaGB: {
    type: Number,
    required: true,
    min: 0,
  },
  bandwidthQuotaGB: {
    type: Number,
    required: true,
    min: 0,
  },
  apiCallsPerMonth: {
    type: Number,
    required: true,
    min: 0,
  },
  apiCallsPerMinute: {
    type: Number,
    required: true,
    min: 0,
  },
  fileUploadSizeMB: {
    type: Number,
    required: true,
    min: 0,
  },
  maxWorkflowsPerProject: {
    type: Number,
    required: true,
    min: 0,
  },
  maxIntegrations: {
    type: Number,
    required: true,
    min: 0,
  },
  customDomains: {
    type: Number,
    required: true,
    min: 0,
  },
  backupRetentionDays: {
    type: Number,
    required: true,
    min: 0,
  },
  concurrentConnections: {
    type: Number,
    required: true,
    min: 0,
  },
}, { _id: false });

const PlanDefinitionSchema = new Schema<IPlanDefinition>({
  id: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    required: true,
    trim: true,
  },
  category: {
    type: String,
    enum: ['starter', 'professional', 'enterprise', 'custom'],
    required: true,
    index: true,
  },
  pricing: {
    type: PlanPricingSchema,
    required: true,
  },
  limits: {
    type: TenantLimitsSchema,
    required: true,
  },
  features: {
    type: [String],
    default: [],
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true,
  },
  isPublic: {
    type: Boolean,
    default: true,
    index: true,
  },
  sortOrder: {
    type: Number,
    default: 0,
    index: true,
  },
  metadata: {
    type: Schema.Types.Mixed,
    default: {},
  },
}, {
  timestamps: true,
  collection: 'plan_definitions',
});

// Indexes for performance
PlanDefinitionSchema.index({ category: 1, isActive: 1 });
PlanDefinitionSchema.index({ isPublic: 1, isActive: 1, sortOrder: 1 });
PlanDefinitionSchema.index({ 'pricing.basePrice': 1 });
PlanDefinitionSchema.index({ 'pricing.billingCycle': 1 });

// Instance methods
PlanDefinitionSchema.methods.calculateMonthlyPrice = function(): number {
  const { basePrice, billingCycle } = this.pricing;
  
  switch (billingCycle) {
    case 'monthly':
      return basePrice;
    case 'quarterly':
      return basePrice / 3;
    case 'yearly':
      return basePrice / 12;
    default:
      return basePrice;
  }
};

PlanDefinitionSchema.methods.calculateUsagePrice = function(usageData: Record<string, number>): number {
  let totalUsagePrice = 0;
  
  this.pricing.usageBased.forEach((usage: any) => {
    const currentUsage = usageData[usage.metric] || 0;
    let usagePrice = 0;
    let remainingUsage = currentUsage;
    
    usage.tiers.forEach((tier: any) => {
      if (remainingUsage <= 0) return;
      
      const tierLimit = tier.upTo === 'unlimited' ? Infinity : tier.upTo;
      const tierUsage = Math.min(remainingUsage, tierLimit);
      
      usagePrice += tierUsage * tier.pricePerUnit;
      remainingUsage -= tierUsage;
    });
    
    totalUsagePrice += usagePrice;
  });
  
  return totalUsagePrice;
};

PlanDefinitionSchema.methods.calculateTotalPrice = function(usageData: Record<string, number> = {}): number {
  const basePrice = this.pricing.basePrice;
  const usagePrice = this.calculateUsagePrice(usageData);
  const setupFee = this.pricing.setupFee || 0;
  
  let totalPrice = basePrice + usagePrice + setupFee;
  
  // Apply discount if applicable
  if (this.pricing.discount) {
    const discount = this.pricing.discount;
    if (discount.type === 'percentage') {
      totalPrice *= (1 - discount.value / 100);
    } else if (discount.type === 'fixed') {
      totalPrice -= discount.value;
    }
  }
  
  return Math.max(0, totalPrice);
};

PlanDefinitionSchema.methods.hasFeature = function(feature: string): boolean {
  return this.features.includes(feature);
};

PlanDefinitionSchema.methods.compareWith = function(otherPlan: IPlanDefinition): {
  priceDifference: number;
  featureDifference: string[];
  limitComparison: Record<string, { current: number; other: number; difference: number }>;
} {
  const priceDifference = this.pricing.basePrice - otherPlan.pricing.basePrice;
  
  const currentFeatures = new Set(this.features);
  const otherFeatures = new Set(otherPlan.features);
  const featureDifference = [
    ...Array.from(currentFeatures).filter(f => !otherFeatures.has(f)).map(f => `+${f}`),
    ...Array.from(otherFeatures).filter(f => !currentFeatures.has(f)).map(f => `-${f}`),
  ];
  
  const limitComparison: Record<string, { current: number; other: number; difference: number }> = {};
  Object.keys(this.limits.toObject()).forEach(key => {
    limitComparison[key] = {
      current: this.limits[key],
      other: otherPlan.limits[key],
      difference: this.limits[key] - otherPlan.limits[key],
    };
  });
  
  return {
    priceDifference,
    featureDifference,
    limitComparison,
  };
};

// Static methods
PlanDefinitionSchema.statics.findPublicPlans = function() {
  return this.find({ isPublic: true, isActive: true }).sort({ sortOrder: 1, 'pricing.basePrice': 1 });
};

PlanDefinitionSchema.statics.findByCategory = function(category: string) {
  return this.find({ category, isActive: true }).sort({ sortOrder: 1 });
};

PlanDefinitionSchema.statics.findInPriceRange = function(minPrice: number, maxPrice: number) {
  return this.find({
    'pricing.basePrice': { $gte: minPrice, $lte: maxPrice },
    isActive: true,
  }).sort({ 'pricing.basePrice': 1 });
};

PlanDefinitionSchema.statics.createDefaultPlans = async function() {
  const defaultPlans = [
    {
      id: 'starter',
      name: 'Starter',
      description: 'Perfect for small teams getting started with AI agents',
      category: 'starter',
      pricing: {
        basePrice: 29,
        currency: 'USD',
        billingCycle: 'monthly',
        trialDays: 14,
      },
      limits: {
        maxAgents: 5,
        maxConcurrentTasks: 25,
        maxProjects: 5,
        maxUsers: 3,
        storageQuotaGB: 5,
        bandwidthQuotaGB: 50,
        apiCallsPerMonth: 5000,
        apiCallsPerMinute: 50,
        fileUploadSizeMB: 50,
        maxWorkflowsPerProject: 5,
        maxIntegrations: 3,
        customDomains: 0,
        backupRetentionDays: 30,
        concurrentConnections: 50,
      },
      features: [
        'AI Agents',
        'Basic Workflows',
        'Email Support',
        'Basic Analytics',
        'Standard Security',
      ],
      sortOrder: 1,
    },
    {
      id: 'professional',
      name: 'Professional',
      description: 'Advanced features for growing teams and businesses',
      category: 'professional',
      pricing: {
        basePrice: 99,
        currency: 'USD',
        billingCycle: 'monthly',
        trialDays: 14,
      },
      limits: {
        maxAgents: 25,
        maxConcurrentTasks: 100,
        maxProjects: 25,
        maxUsers: 10,
        storageQuotaGB: 50,
        bandwidthQuotaGB: 200,
        apiCallsPerMonth: 25000,
        apiCallsPerMinute: 200,
        fileUploadSizeMB: 200,
        maxWorkflowsPerProject: 20,
        maxIntegrations: 10,
        customDomains: 1,
        backupRetentionDays: 90,
        concurrentConnections: 200,
      },
      features: [
        'AI Agents',
        'Advanced Workflows',
        'Priority Support',
        'Advanced Analytics',
        'Enhanced Security',
        'Custom Branding',
        'API Access',
        'Webhooks',
      ],
      sortOrder: 2,
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      description: 'Full-featured solution for large organizations',
      category: 'enterprise',
      pricing: {
        basePrice: 299,
        currency: 'USD',
        billingCycle: 'monthly',
        trialDays: 30,
      },
      limits: {
        maxAgents: 100,
        maxConcurrentTasks: 500,
        maxProjects: 100,
        maxUsers: 50,
        storageQuotaGB: 500,
        bandwidthQuotaGB: 1000,
        apiCallsPerMonth: 100000,
        apiCallsPerMinute: 1000,
        fileUploadSizeMB: 1000,
        maxWorkflowsPerProject: 100,
        maxIntegrations: 50,
        customDomains: 5,
        backupRetentionDays: 365,
        concurrentConnections: 1000,
      },
      features: [
        'AI Agents',
        'Enterprise Workflows',
        'Dedicated Support',
        'Enterprise Analytics',
        'Advanced Security',
        'White Labeling',
        'Full API Access',
        'Custom Integrations',
        'SSO',
        'MFA',
        'Audit Logs',
        'Custom Fields',
        'Bulk Operations',
        'Scheduled Tasks',
      ],
      sortOrder: 3,
    },
  ];
  
  for (const planData of defaultPlans) {
    const existingPlan = await this.findOne({ id: planData.id });
    if (!existingPlan) {
      await this.create(planData);
    }
  }
  
  return this.findPublicPlans();
};

export const PlanDefinition =
  (mongoose.models.PlanDefinition as mongoose.Model<IPlanDefinition>) ||
  mongoose.model<IPlanDefinition>('PlanDefinition', PlanDefinitionSchema);

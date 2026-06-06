import mongoose, { Schema, Document } from 'mongoose';
import { 
  TenantPlan, 
  TenantStatus, 
  BillingCycle, 
  PaymentStatus,
  TenantSubscription,
  TenantBilling,
  TenantLimits,
  TenantConfiguration,
  TenantSecurity,
  TenantMetadata,
  PaymentMethod,
  BillingAddress,
  UsageThresholds,
  CustomBranding,
  FeatureToggles,
  TenantIntegrations,
  NotificationSettings,
  DataExportSettings,
  LocalizationSettings,
  PasswordPolicy,
  DataRetentionPolicy
} from '@/types/tenant';

export interface ITenant extends Document {
  _id: mongoose.Types.ObjectId;
  tenantId: string;
  name: string;
  slug: string;
  description?: string;
  website?: string;
  contactEmail: string;
  plan: TenantPlan;
  subscription: TenantSubscription;
  billing: TenantBilling;
  limits: TenantLimits;
  configuration: TenantConfiguration;
  security: TenantSecurity;
  status: TenantStatus;
  parentTenantId?: string;
  childTenants?: string[];
  metadata: TenantMetadata;
  createdAt: Date;
  updatedAt: Date;
}

const TenantSchema = new Schema<ITenant>({
  tenantId: {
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
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true,
  },
  description: {
    type: String,
    trim: true,
  },
  website: {
    type: String,
    trim: true,
  },
  contactEmail: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },
  plan: {
    type: String,
    enum: ['starter', 'professional', 'enterprise', 'custom'],
    default: 'starter',
    index: true,
  },
  subscription: {
    stripeCustomerId: String,
    stripeSubscriptionId: String,
    status: {
      type: String,
      enum: ['current', 'past_due', 'canceled', 'unpaid', 'incomplete'],
      default: 'current',
    },
    currentPeriodStart: {
      type: Date,
      default: Date.now,
    },
    currentPeriodEnd: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    },
    cancelAtPeriodEnd: {
      type: Boolean,
      default: false,
    },
    trialStart: Date,
    trialEnd: Date,
    billingCycle: {
      type: String,
      enum: ['monthly', 'quarterly', 'yearly'],
      default: 'monthly',
    },
    priceId: String,
    quantity: {
      type: Number,
      default: 1,
    },
    discountCoupon: String,
    nextBillingDate: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
    lastPaymentDate: Date,
    paymentMethod: {
      id: String,
      type: {
        type: String,
        enum: ['card', 'bank_account', 'paypal'],
      },
      last4: String,
      brand: String,
      expiryMonth: Number,
      expiryYear: Number,
      isDefault: {
        type: Boolean,
        default: false,
      },
    },
  },
  billing: {
    address: {
      line1: String,
      line2: String,
      city: String,
      state: String,
      postalCode: String,
      country: String,
    },
    taxId: String,
    currency: {
      type: String,
      default: 'USD',
    },
    invoiceEmail: String,
    autoCollection: {
      type: Boolean,
      default: true,
    },
    paymentTerms: {
      type: Number,
      default: 30,
    },
    creditBalance: {
      type: Number,
      default: 0,
    },
    pastDueBalance: {
      type: Number,
      default: 0,
    },
    totalSpent: {
      type: Number,
      default: 0,
    },
    lastInvoiceAmount: Number,
    lastInvoiceDate: Date,
    nextInvoiceAmount: Number,
    usageThresholds: {
      apiCalls: {
        warning: { type: Number, default: 8000 },
        limit: { type: Number, default: 10000 },
      },
      storage: {
        warning: { type: Number, default: 8 },
        limit: { type: Number, default: 10 },
      },
      bandwidth: {
        warning: { type: Number, default: 8 },
        limit: { type: Number, default: 10 },
      },
      agents: {
        warning: { type: Number, default: 8 },
        limit: { type: Number, default: 10 },
      },
    },
  },
  limits: {
    maxAgents: {
      type: Number,
      default: 10,
    },
    maxConcurrentTasks: {
      type: Number,
      default: 50,
    },
    maxProjects: {
      type: Number,
      default: 10,
    },
    maxUsers: {
      type: Number,
      default: 5,
    },
    storageQuotaGB: {
      type: Number,
      default: 10,
    },
    bandwidthQuotaGB: {
      type: Number,
      default: 100,
    },
    apiCallsPerMonth: {
      type: Number,
      default: 10000,
    },
    apiCallsPerMinute: {
      type: Number,
      default: 100,
    },
    fileUploadSizeMB: {
      type: Number,
      default: 100,
    },
    maxWorkflowsPerProject: {
      type: Number,
      default: 10,
    },
    maxIntegrations: {
      type: Number,
      default: 5,
    },
    customDomains: {
      type: Number,
      default: 0,
    },
    backupRetentionDays: {
      type: Number,
      default: 30,
    },
    concurrentConnections: {
      type: Number,
      default: 100,
    },
  },
  configuration: {
    retentionDays: {
      type: Number,
      default: 30,
    },
    enableRealTimeMonitoring: {
      type: Boolean,
      default: true,
    },
    enableAnalytics: {
      type: Boolean,
      default: true,
    },
    enableNotifications: {
      type: Boolean,
      default: true,
    },
    enableIntegrations: {
      type: Boolean,
      default: true,
    },
    enableCustomBranding: {
      type: Boolean,
      default: false,
    },
    enableWhiteLabeling: {
      type: Boolean,
      default: false,
    },
    customBranding: {
      logo: String,
      favicon: String,
      primaryColor: String,
      secondaryColor: String,
      accentColor: String,
      fontFamily: String,
      customCSS: String,
      loginPageBackground: String,
      emailLogo: String,
      companyName: String,
      supportEmail: String,
      supportPhone: String,
      customDomain: String,
    },
    features: {
      enableAI: { type: Boolean, default: true },
      enableWorkflowAutomation: { type: Boolean, default: true },
      enableReporting: { type: Boolean, default: true },
      enableAdvancedSecurity: { type: Boolean, default: false },
      enableAPIAccess: { type: Boolean, default: true },
      enableWebhooks: { type: Boolean, default: false },
      enableSSO: { type: Boolean, default: false },
      enableMFA: { type: Boolean, default: false },
      enableAuditLogs: { type: Boolean, default: false },
      enableCustomFields: { type: Boolean, default: false },
      enableBulkOperations: { type: Boolean, default: false },
      enableScheduledTasks: { type: Boolean, default: false },
    },
    integrations: {
      type: Schema.Types.Mixed,
      default: {},
    },
    notifications: {
      type: Schema.Types.Mixed,
      default: {
        email: { enabled: true, recipients: [], templates: {} },
        slack: { enabled: false, events: [] },
        webhook: { enabled: false, endpoints: [] },
        inApp: { enabled: true, showInDashboard: true, categories: [] },
      },
    },
    dataExport: {
      enabled: { type: Boolean, default: false },
      formats: { type: [String], default: ['json'] },
      scheduleEnabled: { type: Boolean, default: false },
      schedule: String,
      destination: String,
      retentionDays: { type: Number, default: 30 },
    },
    localization: {
      defaultLanguage: { type: String, default: 'en' },
      supportedLanguages: { type: [String], default: ['en'] },
      timezone: { type: String, default: 'UTC' },
      dateFormat: { type: String, default: 'YYYY-MM-DD' },
      timeFormat: { type: String, enum: ['12h', '24h'], default: '24h' },
      currency: { type: String, default: 'USD' },
      numberFormat: { type: String, default: 'en-US' },
    },
  },
  security: {
    encryptionEnabled: {
      type: Boolean,
      default: true,
    },
    encryptionAtRest: {
      type: Boolean,
      default: true,
    },
    encryptionInTransit: {
      type: Boolean,
      default: true,
    },
    accessControls: {
      type: [String],
      default: [],
    },
    dataResidency: {
      type: String,
      default: 'us-east-1',
    },
    dataClassification: {
      type: String,
      enum: ['public', 'internal', 'confidential', 'restricted'],
      default: 'internal',
    },
    mfaRequired: {
      type: Boolean,
      default: false,
    },
    mfaEnforced: {
      type: Boolean,
      default: false,
    },
    passwordPolicy: {
      minLength: { type: Number, default: 8 },
      requireUppercase: { type: Boolean, default: true },
      requireLowercase: { type: Boolean, default: true },
      requireNumbers: { type: Boolean, default: true },
      requireSpecialChars: { type: Boolean, default: true },
      preventReuse: { type: Number, default: 5 },
      maxAge: { type: Number, default: 90 },
      lockoutThreshold: { type: Number, default: 5 },
      lockoutDuration: { type: Number, default: 30 },
    },
    sessionTimeout: {
      type: Number,
      default: 480, // 8 hours in minutes
    },
    ipWhitelist: [String],
    ipBlacklist: [String],
    allowedCountries: [String],
    blockedCountries: [String],
    ssoEnabled: {
      type: Boolean,
      default: false,
    },
    auditLogging: {
      type: Boolean,
      default: false,
    },
    complianceFrameworks: {
      type: [String],
      default: [],
    },
    dataRetentionPolicy: {
      userDataDays: { type: Number, default: 365 },
      logDataDays: { type: Number, default: 90 },
      backupDataDays: { type: Number, default: 30 },
      inactiveUserDays: { type: Number, default: 180 },
      deletedUserDays: { type: Number, default: 30 },
      exportBeforeDeletion: { type: Boolean, default: true },
    },
  },
  status: {
    type: String,
    enum: ['active', 'suspended', 'trial', 'inactive', 'deleted'],
    default: 'trial',
    index: true,
  },
  parentTenantId: {
    type: String,
    ref: 'Tenant',
    index: true,
  },
  childTenants: {
    type: [String],
    default: [],
  },
  metadata: {
    industry: String,
    companySize: String,
    useCase: String,
    referralSource: String,
    salesRep: String,
    accountManager: String,
    tags: {
      type: [String],
      default: [],
    },
    customFields: {
      type: Schema.Types.Mixed,
      default: {},
    },
    notes: String,
    onboardingCompleted: {
      type: Boolean,
      default: false,
    },
    lastActivityDate: Date,
    healthScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    churnRisk: {
      type: String,
      enum: ['low', 'medium', 'high'],
    },
  },
}, {
  timestamps: true,
  collection: 'tenants',
});

// Indexes for performance and querying
// NOTE: single-field indexes for tenantId, slug, plan, status, parentTenantId
// are declared inline at the field level (`unique: true` / `index: true`) above,
// so they are intentionally omitted here to avoid Mongoose "Duplicate schema
// index" warnings. Compound indexes that reference these fields are kept below.
TenantSchema.index({ contactEmail: 1 });
TenantSchema.index({ 'subscription.stripeCustomerId': 1 });
TenantSchema.index({ 'subscription.stripeSubscriptionId': 1 });
TenantSchema.index({ 'subscription.status': 1 });
TenantSchema.index({ 'subscription.nextBillingDate': 1 });
TenantSchema.index({ 'metadata.industry': 1 });
TenantSchema.index({ 'metadata.companySize': 1 });
TenantSchema.index({ 'metadata.tags': 1 });
TenantSchema.index({ 'metadata.healthScore': 1 });
TenantSchema.index({ 'metadata.churnRisk': 1 });
TenantSchema.index({ 'metadata.lastActivityDate': -1 });
TenantSchema.index({ createdAt: -1 });
TenantSchema.index({ updatedAt: -1 });

// Compound indexes for complex queries
TenantSchema.index({ status: 1, plan: 1 });
TenantSchema.index({ 'subscription.status': 1, 'subscription.nextBillingDate': 1 });
TenantSchema.index({ parentTenantId: 1, status: 1 });

// Text search index for searching tenants
TenantSchema.index({
  name: 'text',
  description: 'text',
  'metadata.notes': 'text',
  'metadata.industry': 'text',
});

// Pre-save middleware to auto-generate slug
TenantSchema.pre('save', function(next) {
  if (this.isNew || this.isModified('name')) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    
    // Ensure unique slug
    if (this.isNew) {
      this.slug = `${this.slug}-${Date.now()}`;
    }
  }
  next();
});

// Pre-save middleware to update metadata
TenantSchema.pre('save', function(next) {
  if (!this.isNew) {
    this.metadata.lastActivityDate = new Date();
  }
  next();
});

// Instance methods
TenantSchema.methods.isTrialExpired = function(): boolean {
  if (!this.subscription.trialEnd) return false;
  return new Date() > this.subscription.trialEnd;
};

TenantSchema.methods.isSubscriptionActive = function(): boolean {
  return ['current', 'incomplete'].includes(this.subscription.status);
};

TenantSchema.methods.canAccess = function(feature: string): boolean {
  const features = this.configuration.features;
  return features[feature] || false;
};

TenantSchema.methods.isWithinLimits = function(resource: string, currentUsage: number): boolean {
  const limit = this.limits[resource];
  return currentUsage <= limit;
};

TenantSchema.methods.getRemainingQuota = function(resource: string, currentUsage: number): number {
  const limit = this.limits[resource];
  return Math.max(0, limit - currentUsage);
};

TenantSchema.methods.calculateHealthScore = function(): number {
  let score = 100;
  
  // Subscription health (40% weight)
  if (this.subscription.status === 'past_due') score -= 20;
  if (this.subscription.status === 'canceled') score -= 40;
  if (this.subscription.status === 'unpaid') score -= 30;
  
  // Activity health (30% weight)
  if (this.metadata.lastActivityDate) {
    const daysSinceActivity = Math.floor((Date.now() - this.metadata.lastActivityDate.getTime()) / (1000 * 60 * 60 * 24));
    if (daysSinceActivity > 30) score -= 15;
    if (daysSinceActivity > 60) score -= 20;
    if (daysSinceActivity > 90) score -= 25;
  }
  
  // Onboarding completion (20% weight)
  if (!this.metadata.onboardingCompleted) score -= 20;
  
  // Billing health (10% weight)
  if (this.billing.pastDueBalance > 0) score -= 10;
  
  return Math.max(0, Math.min(100, score));
};

TenantSchema.methods.updateChurnRisk = function(): void {
  const healthScore = this.calculateHealthScore();
  
  if (healthScore >= 80) {
    this.metadata.churnRisk = 'low';
  } else if (healthScore >= 50) {
    this.metadata.churnRisk = 'medium';
  } else {
    this.metadata.churnRisk = 'high';
  }
};

// Static methods
TenantSchema.statics.findBySlug = function(slug: string) {
  return this.findOne({ slug });
};

TenantSchema.statics.findActiveByPlan = function(plan: string) {
  return this.find({ plan, status: 'active' });
};

TenantSchema.statics.findExpiredTrials = function() {
  return this.find({
    status: 'trial',
    'subscription.trialEnd': { $lt: new Date() }
  });
};

TenantSchema.statics.findUpcomingRenewals = function(days: number = 7) {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + days);
  
  return this.find({
    'subscription.nextBillingDate': { 
      $gte: new Date(),
      $lte: futureDate 
    },
    'subscription.status': 'current'
  });
};

export const Tenant =
  (mongoose.models.Tenant as mongoose.Model<ITenant>) ||
  mongoose.model<ITenant>('Tenant', TenantSchema);

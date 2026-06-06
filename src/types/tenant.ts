export interface Tenant {
  id: string;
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
  parentTenantId?: string; // For hierarchical organization
  childTenants?: string[]; // Child tenant IDs
  metadata: TenantMetadata;
  createdAt: Date;
  updatedAt: Date;
}

export type TenantPlan = 'starter' | 'professional' | 'enterprise' | 'custom';
export type TenantStatus = 'active' | 'suspended' | 'trial' | 'inactive' | 'deleted';
export type BillingCycle = 'monthly' | 'quarterly' | 'yearly';
export type PaymentStatus = 'current' | 'past_due' | 'canceled' | 'unpaid' | 'incomplete';

export interface TenantSubscription {
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  status: PaymentStatus;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  trialStart?: Date;
  trialEnd?: Date;
  billingCycle: BillingCycle;
  priceId?: string; // Stripe price ID
  quantity: number;
  discountCoupon?: string;
  nextBillingDate: Date;
  lastPaymentDate?: Date;
  paymentMethod?: PaymentMethod;
}

export interface PaymentMethod {
  id: string;
  type: 'card' | 'bank_account' | 'paypal';
  last4?: string;
  brand?: string;
  expiryMonth?: number;
  expiryYear?: number;
  isDefault: boolean;
}

export interface TenantBilling {
  address: BillingAddress;
  taxId?: string;
  currency: string;
  invoiceEmail?: string;
  autoCollection: boolean;
  paymentTerms: number; // Days
  creditBalance: number;
  pastDueBalance: number;
  totalSpent: number;
  lastInvoiceAmount?: number;
  lastInvoiceDate?: Date;
  nextInvoiceAmount?: number;
  usageThresholds: UsageThresholds;
}

export interface BillingAddress {
  line1: string;
  line2?: string;
  city: string;
  state?: string;
  postalCode: string;
  country: string;
}

export interface UsageThresholds {
  apiCalls: { warning: number; limit: number };
  storage: { warning: number; limit: number };
  bandwidth: { warning: number; limit: number };
  agents: { warning: number; limit: number };
}

export interface TenantLimits {
  maxAgents: number;
  maxConcurrentTasks: number;
  maxProjects: number;
  maxUsers: number;
  storageQuotaGB: number;
  bandwidthQuotaGB: number;
  apiCallsPerMonth: number;
  apiCallsPerMinute: number;
  fileUploadSizeMB: number;
  maxWorkflowsPerProject: number;
  maxIntegrations: number;
  customDomains: number;
  backupRetentionDays: number;
  concurrentConnections: number;
}

export interface TenantConfiguration {
  retentionDays: number;
  enableRealTimeMonitoring: boolean;
  enableAnalytics: boolean;
  enableNotifications: boolean;
  enableIntegrations: boolean;
  enableCustomBranding: boolean;
  enableWhiteLabeling: boolean;
  customBranding: CustomBranding;
  features: FeatureToggles;
  integrations: TenantIntegrations;
  notifications: NotificationSettings;
  dataExport: DataExportSettings;
  localization: LocalizationSettings;
}

export interface CustomBranding {
  logo?: string;
  favicon?: string;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  fontFamily?: string;
  customCSS?: string;
  loginPageBackground?: string;
  emailLogo?: string;
  companyName?: string;
  supportEmail?: string;
  supportPhone?: string;
  customDomain?: string;
}

export interface FeatureToggles {
  enableAI: boolean;
  enableWorkflowAutomation: boolean;
  enableReporting: boolean;
  enableAdvancedSecurity: boolean;
  enableAPIAccess: boolean;
  enableWebhooks: boolean;
  enableSSO: boolean;
  enableMFA: boolean;
  enableAuditLogs: boolean;
  enableCustomFields: boolean;
  enableBulkOperations: boolean;
  enableScheduledTasks: boolean;
}

export interface TenantIntegrations {
  slack?: SlackIntegration;
  jira?: JiraIntegration;
  github?: GitHubIntegration;
  google?: GoogleIntegration;
  microsoft?: MicrosoftIntegration;
  zapier?: ZapierIntegration;
  webhooks?: WebhookIntegration[];
  sso?: SSOIntegration;
}

export interface NotificationSettings {
  email: EmailNotifications;
  slack: SlackNotifications;
  webhook: WebhookNotifications;
  inApp: InAppNotifications;
}

export interface EmailNotifications {
  enabled: boolean;
  recipients: string[];
  templates: Record<string, EmailTemplate>;
}

export interface EmailTemplate {
  subject: string;
  body: string;
  enabled: boolean;
}

export interface SlackNotifications {
  enabled: boolean;
  channelId?: string;
  botToken?: string;
  events: string[];
}

export interface WebhookNotifications {
  enabled: boolean;
  endpoints: WebhookEndpoint[];
}

export interface WebhookEndpoint {
  url: string;
  secret: string;
  events: string[];
  active: boolean;
}

export interface InAppNotifications {
  enabled: boolean;
  showInDashboard: boolean;
  categories: string[];
}

export interface DataExportSettings {
  enabled: boolean;
  formats: ('json' | 'csv' | 'xlsx')[];
  scheduleEnabled: boolean;
  schedule?: string; // Cron expression
  destination?: 's3' | 'ftp' | 'email';
  retentionDays: number;
}

export interface LocalizationSettings {
  defaultLanguage: string;
  supportedLanguages: string[];
  timezone: string;
  dateFormat: string;
  timeFormat: '12h' | '24h';
  currency: string;
  numberFormat: string;
}

export interface TenantSecurity {
  encryptionEnabled: boolean;
  encryptionAtRest: boolean;
  encryptionInTransit: boolean;
  accessControls: string[];
  dataResidency: string;
  dataClassification: 'public' | 'internal' | 'confidential' | 'restricted';
  mfaRequired: boolean;
  mfaEnforced: boolean;
  passwordPolicy: PasswordPolicy;
  sessionTimeout: number; // Minutes
  ipWhitelist?: string[];
  ipBlacklist?: string[];
  allowedCountries?: string[];
  blockedCountries?: string[];
  ssoEnabled: boolean;
  auditLogging: boolean;
  complianceFrameworks: string[]; // GDPR, HIPAA, SOC2, etc.
  dataRetentionPolicy: DataRetentionPolicy;
}

export interface PasswordPolicy {
  minLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumbers: boolean;
  requireSpecialChars: boolean;
  preventReuse: number;
  maxAge: number; // Days
  lockoutThreshold: number;
  lockoutDuration: number; // Minutes
}

export interface DataRetentionPolicy {
  userDataDays: number;
  logDataDays: number;
  backupDataDays: number;
  inactiveUserDays: number;
  deletedUserDays: number;
  exportBeforeDeletion: boolean;
}

export interface TenantMetadata {
  industry?: string;
  companySize?: string;
  useCase?: string;
  referralSource?: string;
  salesRep?: string;
  accountManager?: string;
  tags: string[];
  customFields: Record<string, any>;
  notes?: string;
  onboardingCompleted: boolean;
  lastActivityDate?: Date;
  healthScore?: number; // 0-100
  churnRisk?: 'low' | 'medium' | 'high';
}

// Usage and Analytics Interfaces
export interface TenantUsage {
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
}

export interface UsagePeriod {
  start: Date;
  end: Date;
  type: 'daily' | 'weekly' | 'monthly' | 'yearly';
}

export interface UsageMetric {
  current: number;
  limit: number;
  unit: string;
  percentage: number;
  trend: 'up' | 'down' | 'stable';
  previousPeriod?: number;
}

// Event and Activity Interfaces
export interface TenantEvent {
  id: string;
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
}

export type TenantEventType = 
  | 'tenant_created'
  | 'tenant_updated'
  | 'tenant_suspended'
  | 'tenant_reactivated'
  | 'plan_upgraded'
  | 'plan_downgraded'
  | 'billing_updated'
  | 'payment_succeeded'
  | 'payment_failed'
  | 'usage_threshold_exceeded'
  | 'user_added'
  | 'user_removed'
  | 'integration_added'
  | 'integration_removed'
  | 'security_violation'
  | 'data_export'
  | 'configuration_changed';

// Plan and Pricing Interfaces
export interface PlanDefinition {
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
}

export interface PlanPricing {
  basePrice: number;
  currency: string;
  billingCycle: BillingCycle;
  usageBased: UsageBasedPricing[];
  setupFee?: number;
  discount?: PlanDiscount;
  trialDays?: number;
}

export interface UsageBasedPricing {
  metric: string;
  tiers: PricingTier[];
  unit: string;
}

export interface PricingTier {
  upTo: number | 'unlimited';
  pricePerUnit: number;
}

export interface PlanDiscount {
  type: 'percentage' | 'fixed';
  value: number;
  duration?: number; // Months
  conditions?: string[];
}

export interface SlackIntegration {
  workspaceId: string;
  botToken: string;
  channels: string[];
  enabled: boolean;
  createdAt: Date;
  lastSync?: Date;
}

export interface JiraIntegration {
  host: string;
  username: string;
  apiToken: string;
  projectKey: string;
  enabled: boolean;
  createdAt: Date;
  lastSync?: Date;
}

export interface GitHubIntegration {
  owner: string;
  repos: string[];
  accessToken: string;
  webhookSecret?: string;
  enabled: boolean;
  createdAt: Date;
  lastSync?: Date;
}

export interface GoogleIntegration {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  services: ('drive' | 'calendar' | 'gmail' | 'analytics')[];
  enabled: boolean;
  createdAt: Date;
  lastSync?: Date;
}

export interface MicrosoftIntegration {
  tenantId: string;
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  services: ('outlook' | 'teams' | 'onedrive' | 'sharepoint')[];
  enabled: boolean;
  createdAt: Date;
  lastSync?: Date;
}

export interface ZapierIntegration {
  apiKey: string;
  webhooks: ZapierWebhook[];
  enabled: boolean;
  createdAt: Date;
  lastSync?: Date;
}

export interface ZapierWebhook {
  id: string;
  url: string;
  events: string[];
  active: boolean;
}

export interface WebhookIntegration {
  id: string;
  name: string;
  url: string;
  secret: string;
  events: string[];
  headers?: Record<string, string>;
  retryCount: number;
  timeoutMs: number;
  active: boolean;
  createdAt: Date;
  lastTriggered?: Date;
}

export interface SSOIntegration {
  provider: 'saml' | 'oidc' | 'oauth2';
  entityId?: string;
  ssoUrl: string;
  x509Certificate?: string;
  clientId?: string;
  clientSecret?: string;
  issuer?: string;
  jwksUri?: string;
  attributeMapping: Record<string, string>;
  enabled: boolean;
  createdAt: Date;
  lastSync?: Date;
}

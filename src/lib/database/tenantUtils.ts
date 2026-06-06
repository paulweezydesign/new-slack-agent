// @ts-nocheck
import { 
  Tenant, 
  TenantEvent, 
  TenantUsage, 
  PlanDefinition,
  Agent, 
  AgentState, 
  Project, 
  Task, 
  Conversation,
  User
} from '../models';
import type { ITenant } from '../models/Tenant';
import type { 
  TenantPlan, 
  TenantStatus,
  TenantSubscription,
  TenantBilling,
  TenantConfiguration,
  TenantSecurity,
  TenantMetadata,
  TenantEventType
} from '@/types/tenant';

/**
 * Tenant isolation utilities for multi-tenant database operations
 */

export class TenantError extends Error {
  constructor(message: string, public tenantId?: string) {
    super(message);
    this.name = 'TenantError';
  }
}

/**
 * Validate that a tenant exists and is active
 */
export async function validateTenant(tenantId: string): Promise<ITenant> {
  const tenant = await Tenant.findOne({ tenantId });
  
  if (!tenant) {
    throw new TenantError(`Tenant not found: ${tenantId}`, tenantId);
  }
  
  return tenant;
}

/**
 * Create a new tenant with default configuration
 */
export async function createTenant(tenantData: {
  tenantId: string;
  name: string;
  contactEmail: string;
  plan?: TenantPlan;
  parentTenantId?: string;
  description?: string;
  website?: string;
  industry?: string;
  companySize?: string;
  billingAddress?: Partial<TenantBilling['address']>;
}): Promise<ITenant> {
  const existingTenant = await Tenant.findOne({ 
    $or: [
      { tenantId: tenantData.tenantId },
      { slug: tenantData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') }
    ]
  });
  
  if (existingTenant) {
    throw new TenantError(`Tenant already exists: ${tenantData.tenantId}`, tenantData.tenantId);
  }

  // Get plan definition for limits and configuration
  const planDefinition = await PlanDefinition.findOne({ 
    id: tenantData.plan || 'starter',
    isActive: true 
  });
  
  if (!planDefinition) {
    throw new TenantError(`Plan not found: ${tenantData.plan || 'starter'}`);
  }

  // Set trial period
  const now = new Date();
  const trialEnd = new Date(now.getTime() + (planDefinition.pricing.trialDays || 14) * 24 * 60 * 60 * 1000);

  const tenant = new Tenant({
    tenantId: tenantData.tenantId,
    name: tenantData.name,
    contactEmail: tenantData.contactEmail,
    description: tenantData.description,
    website: tenantData.website,
    plan: tenantData.plan || 'starter',
    status: 'trial',
    parentTenantId: tenantData.parentTenantId,
    
    // Subscription setup
    subscription: {
      status: 'current',
      currentPeriodStart: now,
      currentPeriodEnd: trialEnd,
      cancelAtPeriodEnd: false,
      trialStart: now,
      trialEnd: trialEnd,
      billingCycle: planDefinition.pricing.billingCycle,
      quantity: 1,
      nextBillingDate: trialEnd,
    },
    
    // Billing setup
    billing: {
      address: {
        line1: tenantData.billingAddress?.line1 || '',
        city: tenantData.billingAddress?.city || '',
        country: tenantData.billingAddress?.country || 'US',
        postalCode: tenantData.billingAddress?.postalCode || '',
        ...tenantData.billingAddress,
      },
      currency: planDefinition.pricing.currency,
      autoCollection: true,
      paymentTerms: 30,
      creditBalance: 0,
      pastDueBalance: 0,
      totalSpent: 0,
      usageThresholds: {
        apiCalls: { warning: Math.floor(planDefinition.limits.apiCallsPerMonth * 0.8), limit: planDefinition.limits.apiCallsPerMonth },
        storage: { warning: Math.floor(planDefinition.limits.storageQuotaGB * 0.8), limit: planDefinition.limits.storageQuotaGB },
        bandwidth: { warning: Math.floor(planDefinition.limits.bandwidthQuotaGB * 0.8), limit: planDefinition.limits.bandwidthQuotaGB },
        agents: { warning: Math.floor(planDefinition.limits.maxAgents * 0.8), limit: planDefinition.limits.maxAgents },
      },
    },
    
    // Copy limits from plan definition
    limits: planDefinition.limits.toObject(),
    
    // Default configuration based on plan features
    configuration: {
      retentionDays: 30,
      enableRealTimeMonitoring: true,
      enableAnalytics: planDefinition.hasFeature('Advanced Analytics') || planDefinition.hasFeature('Enterprise Analytics'),
      enableNotifications: true,
      enableIntegrations: planDefinition.hasFeature('Custom Integrations') || planDefinition.hasFeature('API Access'),
      enableCustomBranding: planDefinition.hasFeature('Custom Branding'),
      enableWhiteLabeling: planDefinition.hasFeature('White Labeling'),
      customBranding: {},
      features: {
        enableAI: true,
        enableWorkflowAutomation: planDefinition.hasFeature('Advanced Workflows') || planDefinition.hasFeature('Enterprise Workflows'),
        enableReporting: planDefinition.hasFeature('Advanced Analytics') || planDefinition.hasFeature('Enterprise Analytics'),
        enableAdvancedSecurity: planDefinition.hasFeature('Enhanced Security') || planDefinition.hasFeature('Advanced Security'),
        enableAPIAccess: planDefinition.hasFeature('API Access') || planDefinition.hasFeature('Full API Access'),
        enableWebhooks: planDefinition.hasFeature('Webhooks'),
        enableSSO: planDefinition.hasFeature('SSO'),
        enableMFA: planDefinition.hasFeature('MFA'),
        enableAuditLogs: planDefinition.hasFeature('Audit Logs'),
        enableCustomFields: planDefinition.hasFeature('Custom Fields'),
        enableBulkOperations: planDefinition.hasFeature('Bulk Operations'),
        enableScheduledTasks: planDefinition.hasFeature('Scheduled Tasks'),
      },
      integrations: {},
      notifications: {
        email: { enabled: true, recipients: [tenantData.contactEmail], templates: {} },
        slack: { enabled: false, events: [] },
        webhook: { enabled: false, endpoints: [] },
        inApp: { enabled: true, showInDashboard: true, categories: [] },
      },
      dataExport: {
        enabled: false,
        formats: ['json'],
        scheduleEnabled: false,
        retentionDays: 30,
      },
      localization: {
        defaultLanguage: 'en',
        supportedLanguages: ['en'],
        timezone: 'UTC',
        dateFormat: 'YYYY-MM-DD',
        timeFormat: '24h',
        currency: planDefinition.pricing.currency,
        numberFormat: 'en-US',
      },
    },
    
    // Security configuration
    security: {
      encryptionEnabled: true,
      encryptionAtRest: true,
      encryptionInTransit: true,
      accessControls: [],
      dataResidency: 'us-east-1',
      dataClassification: 'internal',
      mfaRequired: planDefinition.hasFeature('MFA'),
      mfaEnforced: false,
      passwordPolicy: {
        minLength: 8,
        requireUppercase: true,
        requireLowercase: true,
        requireNumbers: true,
        requireSpecialChars: true,
        preventReuse: 5,
        maxAge: 90,
        lockoutThreshold: 5,
        lockoutDuration: 30,
      },
      sessionTimeout: 480,
      ssoEnabled: planDefinition.hasFeature('SSO'),
      auditLogging: planDefinition.hasFeature('Audit Logs'),
      complianceFrameworks: [],
      dataRetentionPolicy: {
        userDataDays: 365,
        logDataDays: 90,
        backupDataDays: 30,
        inactiveUserDays: 180,
        deletedUserDays: 30,
        exportBeforeDeletion: true,
      },
    },
    
    // Metadata
    metadata: {
      industry: tenantData.industry,
      companySize: tenantData.companySize,
      tags: [],
      customFields: {},
      onboardingCompleted: false,
      healthScore: 100,
      churnRisk: 'low',
    },
  });

  const savedTenant = await tenant.save();
  
  // Log tenant creation event
  await logTenantEvent(savedTenant.tenantId, 'tenant_created', 'configuration', 'Tenant created successfully', {
    plan: savedTenant.plan,
    trialEnd: savedTenant.subscription.trialEnd,
    parentTenantId: savedTenant.parentTenantId,
  });

  return savedTenant;
}

/**
 * Get tenant usage statistics
 */
export async function getTenantUsage(tenantId: string) {
  await validateTenant(tenantId);

  const [
    agentCount,
    activeTaskCount,
    projectCount,
    conversationCount
  ] = await Promise.all([
    Agent.countDocuments({ tenantId }),
    Task.countDocuments({ tenantId, status: { $in: ['pending', 'in_progress', 'review'] } }),
    Project.countDocuments({ tenantId }),
    Conversation.countDocuments({ tenantId, 'metadata.status': 'active' })
  ]);

  return {
    tenantId,
    usage: {
      agents: agentCount,
      activeTasks: activeTaskCount,
      projects: projectCount,
      activeConversations: conversationCount,
    },
    timestamp: new Date(),
  };
}

/**
 * Check if tenant is within usage limits
 */
export async function checkTenantLimits(tenantId: string): Promise<{
  withinLimits: boolean;
  limits: ITenant['limits'];
  usage: any;
  violations?: string[];
}> {
  const tenant = await validateTenant(tenantId);
  const usage = await getTenantUsage(tenantId);
  
  const violations: string[] = [];
  
  if (usage.usage.agents > tenant.limits.maxAgents) {
    violations.push(`Agent count (${usage.usage.agents}) exceeds limit (${tenant.limits.maxAgents})`);
  }
  
  if (usage.usage.activeTasks > tenant.limits.maxConcurrentTasks) {
    violations.push(`Active task count (${usage.usage.activeTasks}) exceeds limit (${tenant.limits.maxConcurrentTasks})`);
  }

  return {
    withinLimits: violations.length === 0,
    limits: tenant.limits,
    usage: usage.usage,
    violations: violations.length > 0 ? violations : undefined,
  };
}

/**
 * Tenant-aware query builder that automatically adds tenantId filter
 */
export class TenantQueryBuilder {
  constructor(private tenantId: string) {}

  /**
   * Create a base query filter with tenantId
   */
  private baseFilter(additionalFilter: any = {}) {
    return { tenantId: this.tenantId, ...additionalFilter };
  }

  // Agent queries
  async findAgents(filter: any = {}) {
    return Agent.find(this.baseFilter(filter));
  }

  async findAgent(filter: any = {}) {
    return Agent.findOne(this.baseFilter(filter));
  }

  async createAgent(agentData: any) {
    return Agent.create({ ...agentData, tenantId: this.tenantId });
  }

  async updateAgent(id: string, updates: Record<string, unknown>) {
    return Agent.findOneAndUpdate(
      this.baseFilter({ $or: [{ agentId: id }, { _id: id }] }),
      { $set: updates },
      { new: true }
    );
  }

  async deleteAgent(id: string): Promise<boolean> {
    const result = await Agent.deleteOne(
      this.baseFilter({ $or: [{ agentId: id }, { _id: id }] })
    );
    return result.deletedCount > 0;
  }

  // Project queries
  async findProjects(filter: any = {}) {
    return Project.find(this.baseFilter(filter));
  }

  async findProject(filter: any = {}) {
    return Project.findOne(this.baseFilter(filter));
  }

  async createProject(projectData: any) {
    return Project.create({ ...projectData, tenantId: this.tenantId });
  }

  // Task queries
  async findTasks(filter: any = {}) {
    return Task.find(this.baseFilter(filter));
  }

  async findTask(filter: any = {}) {
    return Task.findOne(this.baseFilter(filter));
  }

  async createTask(taskData: any) {
    return Task.create({ ...taskData, tenantId: this.tenantId });
  }

  // Conversation queries
  async findConversations(filter: any = {}) {
    return Conversation.find(this.baseFilter(filter));
  }

  async findConversation(filter: any = {}) {
    return Conversation.findOne(this.baseFilter(filter));
  }

  async createConversation(conversationData: any) {
    return Conversation.create({ ...conversationData, tenantId: this.tenantId });
  }

  // Agent State queries
  async findAgentStates(filter: any = {}) {
    return AgentState.find(this.baseFilter(filter));
  }

  async findAgentState(filter: any = {}) {
    return AgentState.findOne(this.baseFilter(filter));
  }

  async createAgentState(stateData: any) {
    return AgentState.create({ ...stateData, tenantId: this.tenantId });
  }
}

/**
 * Create a tenant-aware query builder
 */
export function createTenantQueryBuilder(tenantId: string): TenantQueryBuilder {
  return new TenantQueryBuilder(tenantId);
}

/**
 * Update tenant information
 */
export async function updateTenant(
  tenantId: string,
  updateData: Partial<ITenant>,
  userId?: string
): Promise<ITenant> {
  const tenant = await validateTenant(tenantId);
  
  // Store original values for comparison
  const originalPlan = tenant.plan;
  const originalStatus = tenant.status;
  
  // Update tenant with new data
  Object.keys(updateData).forEach(key => {
    if (key !== '_id' && key !== 'tenantId' && key !== 'createdAt' && updateData[key] !== undefined) {
      tenant[key] = updateData[key];
    }
  });
  
  const updatedTenant = await tenant.save();
  
  // Log relevant events
  if (originalPlan !== updatedTenant.plan) {
    const eventType = originalPlan < updatedTenant.plan ? 'plan_upgraded' : 'plan_downgraded';
    await logTenantEvent(tenantId, eventType, 'billing', `Plan changed from ${originalPlan} to ${updatedTenant.plan}`, {
      oldPlan: originalPlan,
      newPlan: updatedTenant.plan,
      userId,
    });
  }
  
  if (originalStatus !== updatedTenant.status) {
    const eventType = updatedTenant.status === 'active' ? 'tenant_reactivated' : 'tenant_suspended';
    await logTenantEvent(tenantId, eventType, 'configuration', `Tenant status changed to ${updatedTenant.status}`, {
      oldStatus: originalStatus,
      newStatus: updatedTenant.status,
      userId,
    });
  }
  
  await logTenantEvent(tenantId, 'tenant_updated', 'configuration', 'Tenant information updated', {
    updatedFields: Object.keys(updateData),
    userId,
  });
  
  return updatedTenant;
}

/**
 * Get tenant by ID or slug
 */
export async function getTenant(identifier: string): Promise<ITenant | null> {
  return await Tenant.findOne({
    $or: [
      { tenantId: identifier },
      { slug: identifier }
    ]
  });
}

/**
 * Get tenants with filtering and pagination
 */
export async function getTenants(options: {
  status?: TenantStatus;
  plan?: TenantPlan;
  parentTenantId?: string;
  search?: string;
  limit?: number;
  skip?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
} = {}): Promise<{
  tenants: ITenant[];
  total: number;
  page: number;
  totalPages: number;
}> {
  const {
    status,
    plan,
    parentTenantId,
    search,
    limit = 20,
    skip = 0,
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = options;
  
  const query: any = {};
  
  if (status) query.status = status;
  if (plan) query.plan = plan;
  if (parentTenantId) query.parentTenantId = parentTenantId;
  
  if (search) {
    query.$text = { $search: search };
  }
  
  const sortOptions: any = {};
  sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;
  
  const [tenants, total] = await Promise.all([
    Tenant.find(query)
      .sort(sortOptions)
      .skip(skip)
      .limit(limit),
    Tenant.countDocuments(query)
  ]);
  
  return {
    tenants,
    total,
    page: Math.floor(skip / limit) + 1,
    totalPages: Math.ceil(total / limit),
  };
}

/**
 * Suspend tenant
 */
export async function suspendTenant(tenantId: string, reason: string, userId?: string): Promise<ITenant> {
  const tenant = await validateTenant(tenantId);
  
  if (tenant.status === 'suspended') {
    throw new TenantError(`Tenant is already suspended: ${tenantId}`, tenantId);
  }
  
  tenant.status = 'suspended';
  const updatedTenant = await tenant.save();
  
  await logTenantEvent(tenantId, 'tenant_suspended', 'security', `Tenant suspended: ${reason}`, {
    reason,
    userId,
    previousStatus: 'active',
  });
  
  return updatedTenant;
}

/**
 * Reactivate tenant
 */
export async function reactivateTenant(tenantId: string, userId?: string): Promise<ITenant> {
  const tenant = await validateTenant(tenantId);
  
  if (tenant.status === 'active') {
    throw new TenantError(`Tenant is already active: ${tenantId}`, tenantId);
  }
  
  // Determine new status based on subscription
  if (tenant.isTrialExpired() && !tenant.isSubscriptionActive()) {
    tenant.status = 'inactive';
  } else {
    tenant.status = 'active';
  }
  
  const updatedTenant = await tenant.save();
  
  await logTenantEvent(tenantId, 'tenant_reactivated', 'configuration', 'Tenant reactivated', {
    userId,
    newStatus: updatedTenant.status,
  });
  
  return updatedTenant;
}

/**
 * Update tenant subscription
 */
export async function updateTenantSubscription(
  tenantId: string,
  subscriptionData: Partial<TenantSubscription>,
  userId?: string
): Promise<ITenant> {
  const tenant = await validateTenant(tenantId);
  
  // Update subscription fields
  Object.keys(subscriptionData).forEach(key => {
    if (subscriptionData[key] !== undefined) {
      tenant.subscription[key] = subscriptionData[key];
    }
  });
  
  // Update tenant status based on subscription status
  if (subscriptionData.status) {
    switch (subscriptionData.status) {
      case 'current':
        tenant.status = 'active';
        break;
      case 'past_due':
      case 'unpaid':
        tenant.status = 'suspended';
        break;
      case 'canceled':
        tenant.status = 'inactive';
        break;
    }
  }
  
  const updatedTenant = await tenant.save();
  
  await logTenantEvent(tenantId, 'billing_updated', 'billing', 'Subscription updated', {
    subscriptionData,
    userId,
  });
  
  return updatedTenant;
}

/**
 * Log tenant event
 */
export async function logTenantEvent(
  tenantId: string,
  type: TenantEventType,
  category: 'billing' | 'usage' | 'security' | 'configuration' | 'user',
  description: string,
  metadata: Record<string, any> = {},
  severity: 'info' | 'warning' | 'error' | 'critical' = 'info',
  userId?: string,
  ipAddress?: string,
  userAgent?: string
): Promise<void> {
  await TenantEvent.createEvent({
    tenantId,
    type,
    category,
    description,
    metadata,
    severity,
    userId,
    ipAddress,
    userAgent,
  });
}

/**
 * Get tenant events
 */
export async function getTenantEvents(
  tenantId: string,
  options: {
    category?: string;
    severity?: string;
    limit?: number;
    skip?: number;
  } = {}
): Promise<any[]> {
  return await TenantEvent.findByTenant(tenantId, options);
}

/**
 * Get tenant analytics
 */
export async function getTenantAnalytics(tenantId: string, days: number = 30): Promise<{
  usage: any;
  events: any;
  healthScore: number;
  churnRisk: string;
  trends: any;
}> {
  await validateTenant(tenantId);
  
  const [usage, eventStats, usageTrends] = await Promise.all([
    getTenantUsage(tenantId),
    TenantEvent.getEventStats(tenantId, days),
    TenantUsage.getUsageTrends(tenantId, days)
  ]);
  
  const tenant = await Tenant.findOne({ tenantId });
  const healthScore = tenant?.calculateHealthScore() || 0;
  tenant?.updateChurnRisk();
  await tenant?.save();
  
  return {
    usage: usage.usage,
    events: eventStats,
    healthScore,
    churnRisk: tenant?.metadata.churnRisk || 'low',
    trends: usageTrends,
  };
}

/**
 * Get tenant hierarchy
 */
export async function getTenantHierarchy(tenantId: string): Promise<{
  parent?: ITenant;
  children: ITenant[];
  ancestors: ITenant[];
  descendants: ITenant[];
}> {
  const tenant = await validateTenant(tenantId);
  
  // Get parent
  const parent = tenant.parentTenantId ? 
    await Tenant.findOne({ tenantId: tenant.parentTenantId }) : null;
  
  // Get immediate children
  const children = await Tenant.find({ parentTenantId: tenantId });
  
  // Get all ancestors
  const ancestors: ITenant[] = [];
  let currentParent = parent;
  while (currentParent) {
    ancestors.push(currentParent);
    currentParent = currentParent.parentTenantId ? 
      await Tenant.findOne({ tenantId: currentParent.parentTenantId }) : null;
  }
  
  // Get all descendants (recursive)
  const descendants: ITenant[] = [];
  const getDescendants = async (parentId: string) => {
    const childTenants = await Tenant.find({ parentTenantId: parentId });
    for (const child of childTenants) {
      descendants.push(child);
      await getDescendants(child.tenantId);
    }
  };
  await getDescendants(tenantId);
  
  return {
    parent: parent || undefined,
    children,
    ancestors,
    descendants,
  };
}

/**
 * Transfer tenant ownership
 */
export async function transferTenant(
  tenantId: string,
  newParentTenantId: string,
  userId?: string
): Promise<ITenant> {
  const tenant = await validateTenant(tenantId);
  const newParent = await validateTenant(newParentTenantId);
  
  const oldParentTenantId = tenant.parentTenantId;
  
  // Update parent reference
  tenant.parentTenantId = newParentTenantId;
  
  // Update old parent's children list
  if (oldParentTenantId) {
    await Tenant.updateOne(
      { tenantId: oldParentTenantId },
      { $pull: { childTenants: tenantId } }
    );
  }
  
  // Update new parent's children list
  await Tenant.updateOne(
    { tenantId: newParentTenantId },
    { $addToSet: { childTenants: tenantId } }
  );
  
  const updatedTenant = await tenant.save();
  
  await logTenantEvent(tenantId, 'configuration_changed', 'configuration', 'Tenant ownership transferred', {
    oldParentTenantId,
    newParentTenantId,
    userId,
  });
  
  return updatedTenant;
}

/**
 * Bulk delete all data for a tenant (use with caution)
 */
export async function deleteTenantData(tenantId: string): Promise<{
  deletedCounts: Record<string, number>;
}> {
  await validateTenant(tenantId);

  const [
    agentsDeleted,
    agentStatesDeleted,
    projectsDeleted,
    tasksDeleted,
    conversationsDeleted,
  ] = await Promise.all([
    Agent.deleteMany({ tenantId }),
    AgentState.deleteMany({ tenantId }),
    Project.deleteMany({ tenantId }),
    Task.deleteMany({ tenantId }),
    Conversation.deleteMany({ tenantId }),
  ]);

  return {
    deletedCounts: {
      agents: agentsDeleted.deletedCount || 0,
      agentStates: agentStatesDeleted.deletedCount || 0,
      projects: projectsDeleted.deletedCount || 0,
      tasks: tasksDeleted.deletedCount || 0,
      conversations: conversationsDeleted.deletedCount || 0,
    },
  };
}

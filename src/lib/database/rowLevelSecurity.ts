// @ts-nocheck
import mongoose, { Schema, Document, Query } from 'mongoose';
import { encryptionManager } from '../encryption/EncryptionManager';

/**
 * Row-Level Security (RLS) Implementation for Multi-Tenant Database Operations
 * 
 * This module provides tenant isolation at the database level by automatically
 * filtering queries based on tenant context and user permissions.
 */

export interface SecurityContext {
  tenantId: string;
  userId?: string;
  userRoles?: string[];
  permissions?: string[];
  accessLevel?: 'read' | 'write' | 'admin' | 'owner';
  ipAddress?: string;
  sessionId?: string;
}

export interface RLSPolicy {
  name: string;
  collection: string;
  operation: 'find' | 'findOne' | 'save' | 'update' | 'delete' | 'aggregate' | '*';
  condition: (context: SecurityContext, doc?: any) => boolean | Promise<boolean>;
  effect: 'allow' | 'deny';
  priority: number;
  description?: string;
}

export interface AuditEntry {
  timestamp: Date;
  tenantId: string;
  userId?: string;
  operation: string;
  collection: string;
  documentId?: string;
  result: 'allowed' | 'denied';
  policy?: string;
  reason?: string;
  metadata?: any;
}

class RowLevelSecurityManager {
  private static instance: RowLevelSecurityManager;
  private policies: Map<string, RLSPolicy[]> = new Map();
  private auditLog: AuditEntry[] = [];
  private securityContext: SecurityContext | null = null;

  private constructor() {
    this.initializeDefaultPolicies();
  }

  static getInstance(): RowLevelSecurityManager {
    if (!RowLevelSecurityManager.instance) {
      RowLevelSecurityManager.instance = new RowLevelSecurityManager();
    }
    return RowLevelSecurityManager.instance;
  }

  /**
   * Set the current security context for all operations
   */
  setSecurityContext(context: SecurityContext): void {
    this.securityContext = context;
  }

  /**
   * Get the current security context
   */
  getSecurityContext(): SecurityContext | null {
    return this.securityContext;
  }

  /**
   * Clear the current security context
   */
  clearSecurityContext(): void {
    this.securityContext = null;
  }

  /**
   * Register a new RLS policy
   */
  registerPolicy(policy: RLSPolicy): void {
    const collection = policy.collection;
    if (!this.policies.has(collection)) {
      this.policies.set(collection, []);
    }
    
    const collectionPolicies = this.policies.get(collection)!;
    collectionPolicies.push(policy);
    
    // Sort by priority (higher priority first)
    collectionPolicies.sort((a, b) => b.priority - a.priority);
    
    console.log(`🔒 RLS Policy registered: ${policy.name} for ${collection}`);
  }

  /**
   * Remove a policy by name
   */
  removePolicy(name: string, collection: string): boolean {
    const collectionPolicies = this.policies.get(collection);
    if (!collectionPolicies) return false;
    
    const index = collectionPolicies.findIndex(p => p.name === name);
    if (index === -1) return false;
    
    collectionPolicies.splice(index, 1);
    console.log(`🔒 RLS Policy removed: ${name} from ${collection}`);
    return true;
  }

  /**
   * Evaluate all policies for a given operation
   */
  async evaluateAccess(
    collection: string,
    operation: string,
    document?: any,
    context?: SecurityContext
  ): Promise<{ allowed: boolean; policy?: string; reason?: string }> {
    const effectiveContext = context || this.securityContext;
    
    if (!effectiveContext) {
      await this.auditAccess(collection, operation, document?._id, 'denied', undefined, 'No security context');
      return { allowed: false, reason: 'No security context provided' };
    }

    const collectionPolicies = this.policies.get(collection) || [];
    const applicablePolicies = collectionPolicies.filter(
      p => p.operation === operation || p.operation === '*'
    );

    // If no policies exist, default to tenant isolation only
    if (applicablePolicies.length === 0) {
      const allowed = this.defaultTenantIsolation(document, effectiveContext);
      const result = allowed ? 'allowed' : 'denied';
      const reason = allowed ? 'Default tenant isolation' : 'Tenant mismatch';
      
      await this.auditAccess(collection, operation, document?._id, result, 'default_tenant_isolation', reason);
      return { allowed, policy: 'default_tenant_isolation', reason };
    }

    // Evaluate policies in priority order
    for (const policy of applicablePolicies) {
      try {
        const result = await policy.condition(effectiveContext, document);
        
        if (policy.effect === 'deny' && result) {
          await this.auditAccess(collection, operation, document?._id, 'denied', policy.name, policy.description);
          return { allowed: false, policy: policy.name, reason: policy.description };
        }
        
        if (policy.effect === 'allow' && result) {
          await this.auditAccess(collection, operation, document?._id, 'allowed', policy.name, policy.description);
          return { allowed: true, policy: policy.name, reason: policy.description };
        }
      } catch (error) {
        console.error(`Error evaluating policy ${policy.name}:`, error);
        await this.auditAccess(collection, operation, document?._id, 'denied', policy.name, `Policy evaluation error: ${error.message}`);
        return { allowed: false, policy: policy.name, reason: `Policy evaluation error: ${error.message}` };
      }
    }

    // If no explicit allow/deny, fall back to default tenant isolation
    const allowed = this.defaultTenantIsolation(document, effectiveContext);
    const result = allowed ? 'allowed' : 'denied';
    const reason = allowed ? 'Default tenant isolation (fallback)' : 'Tenant mismatch (fallback)';
    
    await this.auditAccess(collection, operation, document?._id, result, 'default_fallback', reason);
    return { allowed, policy: 'default_fallback', reason };
  }

  /**
   * Default tenant isolation check
   */
  private defaultTenantIsolation(document: any, context: SecurityContext): boolean {
    if (!document) return true; // Allow if no document to check
    
    // For documents with tenantId field
    if (document.tenantId) {
      return document.tenantId === context.tenantId;
    }
    
    // For queries without document context, assume tenant filtering will be applied
    return true;
  }

  /**
   * Apply tenant filter to query
   */
  applyTenantFilter(filter: any, context?: SecurityContext): any {
    const effectiveContext = context || this.securityContext;
    
    if (!effectiveContext) {
      throw new Error('No security context for tenant filtering');
    }

    return {
      ...filter,
      tenantId: effectiveContext.tenantId
    };
  }

  /**
   * Initialize default RLS policies
   */
  private initializeDefaultPolicies(): void {
    // Tenant isolation policy - highest priority
    this.registerPolicy({
      name: 'tenant_isolation',
      collection: '*',
      operation: '*',
      effect: 'deny',
      priority: 1000,
      description: 'Deny access to documents from different tenants',
      condition: (context, doc) => {
        if (!doc || !doc.tenantId) return false;
        return doc.tenantId !== context.tenantId;
      }
    });

    // Admin access policy
    this.registerPolicy({
      name: 'admin_access',
      collection: '*',
      operation: '*',
      effect: 'allow',
      priority: 900,
      description: 'Allow admin users full access within their tenant',
      condition: (context) => {
        return context.accessLevel === 'admin' || context.accessLevel === 'owner';
      }
    });

    // User data access policy
    this.registerPolicy({
      name: 'user_data_access',
      collection: 'users',
      operation: '*',
      effect: 'allow',
      priority: 800,
      description: 'Allow users to access their own data',
      condition: (context, doc) => {
        if (!doc || !context.userId) return false;
        return doc.userId === context.userId || doc._id?.toString() === context.userId;
      }
    });

    // Project member access policy
    this.registerPolicy({
      name: 'project_member_access',
      collection: 'projects',
      operation: 'find',
      effect: 'allow',
      priority: 700,
      description: 'Allow project members to access projects they belong to',
      condition: (context, doc) => {
        if (!doc || !context.userId) return false;
        return doc.members?.includes(context.userId) || doc.ownerId === context.userId;
      }
    });

    // Task assignment access policy
    this.registerPolicy({
      name: 'task_assignment_access',
      collection: 'tasks',
      operation: '*',
      effect: 'allow',
      priority: 700,
      description: 'Allow users to access tasks assigned to them',
      condition: (context, doc) => {
        if (!doc || !context.userId) return false;
        return doc.assigneeId === context.userId || doc.createdBy === context.userId;
      }
    });

    // Sensitive data encryption policy
    this.registerPolicy({
      name: 'sensitive_data_encryption',
      collection: '*',
      operation: 'save',
      effect: 'allow',
      priority: 600,
      description: 'Ensure sensitive data is encrypted before saving',
      condition: async (context, doc) => {
        if (!doc) return true;
        
        // Check if document contains sensitive fields that need encryption
        const sensitiveFields = ['email', 'phone', 'ssn', 'creditCard', 'paymentInfo'];
        for (const field of sensitiveFields) {
          if (doc[field] && typeof doc[field] === 'string') {
            // If field is not encrypted, encrypt it
            try {
              doc[field] = await encryptionManager.encryptField(doc[field], field);
            } catch (error) {
              console.error(`Failed to encrypt ${field}:`, error);
              return false;
            }
          }
        }
        return true;
      }
    });

    console.log('🔒 Default RLS policies initialized');
  }

  /**
   * Audit access attempt
   */
  private async auditAccess(
    collection: string,
    operation: string,
    documentId?: string,
    result: 'allowed' | 'denied' = 'allowed',
    policy?: string,
    reason?: string
  ): Promise<void> {
    const context = this.securityContext;
    
    const auditEntry: AuditEntry = {
      timestamp: new Date(),
      tenantId: context?.tenantId || 'unknown',
      userId: context?.userId,
      operation,
      collection,
      documentId: documentId?.toString(),
      result,
      policy,
      reason,
      metadata: {
        sessionId: context?.sessionId,
        ipAddress: context?.ipAddress,
        userRoles: context?.userRoles,
        accessLevel: context?.accessLevel
      }
    };

    this.auditLog.push(auditEntry);
    
    // Keep only last 10000 entries in memory
    if (this.auditLog.length > 10000) {
      this.auditLog = this.auditLog.slice(-5000);
    }

    // Log security violations
    if (result === 'denied') {
      console.warn(`🔒 Access denied: ${collection}.${operation} for user ${context?.userId} in tenant ${context?.tenantId}. Policy: ${policy}, Reason: ${reason}`);
    }
  }

  /**
   * Get audit log entries
   */
  getAuditLog(filters?: {
    tenantId?: string;
    userId?: string;
    collection?: string;
    result?: 'allowed' | 'denied';
    limit?: number;
  }): AuditEntry[] {
    let filteredLog = this.auditLog;

    if (filters) {
      if (filters.tenantId) {
        filteredLog = filteredLog.filter(entry => entry.tenantId === filters.tenantId);
      }
      if (filters.userId) {
        filteredLog = filteredLog.filter(entry => entry.userId === filters.userId);
      }
      if (filters.collection) {
        filteredLog = filteredLog.filter(entry => entry.collection === filters.collection);
      }
      if (filters.result) {
        filteredLog = filteredLog.filter(entry => entry.result === filters.result);
      }
      if (filters.limit) {
        filteredLog = filteredLog.slice(-filters.limit);
      }
    }

    return filteredLog.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * Get security statistics
   */
  getSecurityStats(tenantId?: string): {
    totalAttempts: number;
    allowedAttempts: number;
    deniedAttempts: number;
    denialRate: number;
    topDenialReasons: Array<{ reason: string; count: number }>;
    collectionStats: Array<{ collection: string; attempts: number; denials: number }>;
  } {
    let relevantLog = this.auditLog;
    
    if (tenantId) {
      relevantLog = relevantLog.filter(entry => entry.tenantId === tenantId);
    }

    const totalAttempts = relevantLog.length;
    const allowedAttempts = relevantLog.filter(entry => entry.result === 'allowed').length;
    const deniedAttempts = relevantLog.filter(entry => entry.result === 'denied').length;
    const denialRate = totalAttempts > 0 ? (deniedAttempts / totalAttempts) * 100 : 0;

    // Top denial reasons
    const denialReasons = new Map<string, number>();
    relevantLog.filter(entry => entry.result === 'denied').forEach(entry => {
      const reason = entry.reason || 'Unknown';
      denialReasons.set(reason, (denialReasons.get(reason) || 0) + 1);
    });
    
    const topDenialReasons = Array.from(denialReasons.entries())
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Collection statistics
    const collectionStats = new Map<string, { attempts: number; denials: number }>();
    relevantLog.forEach(entry => {
      const stats = collectionStats.get(entry.collection) || { attempts: 0, denials: 0 };
      stats.attempts++;
      if (entry.result === 'denied') stats.denials++;
      collectionStats.set(entry.collection, stats);
    });

    const collectionStatsArray = Array.from(collectionStats.entries())
      .map(([collection, stats]) => ({ collection, ...stats }))
      .sort((a, b) => b.attempts - a.attempts);

    return {
      totalAttempts,
      allowedAttempts,
      deniedAttempts,
      denialRate,
      topDenialReasons,
      collectionStats: collectionStatsArray
    };
  }
}

/**
 * Mongoose plugin to automatically apply RLS policies
 */
export function mongooseRLSPlugin(schema: Schema, options: { collection?: string } = {}) {
  const rls = RowLevelSecurityManager.getInstance();
  const collectionName = options.collection || schema.get('collection') || 'unknown';

  // Pre-save hook for RLS validation
  schema.pre('save', async function(next) {
    try {
      const evaluation = await rls.evaluateAccess(collectionName, 'save', this);
      if (!evaluation.allowed) {
        const error = new Error(`Access denied: ${evaluation.reason}`);
        (error as any).code = 'RLS_ACCESS_DENIED';
        (error as any).policy = evaluation.policy;
        return next(error);
      }
      next();
    } catch (error) {
      next(error);
    }
  });

  // Pre-remove hook for RLS validation
  schema.pre('remove', async function(next) {
    try {
      const evaluation = await rls.evaluateAccess(collectionName, 'delete', this);
      if (!evaluation.allowed) {
        const error = new Error(`Access denied: ${evaluation.reason}`);
        (error as any).code = 'RLS_ACCESS_DENIED';
        (error as any).policy = evaluation.policy;
        return next(error);
      }
      next();
    } catch (error) {
      next(error);
    }
  });

  // Pre-find hooks to apply tenant filtering
  schema.pre(['find', 'findOne', 'findOneAndUpdate', 'findOneAndDelete'], function() {
    const context = rls.getSecurityContext();
    if (context) {
      // Apply tenant filter to the query
      const filter = rls.applyTenantFilter(this.getQuery(), context);
      this.setQuery(filter);
    }
  });

  // Post-find hooks to validate access to returned documents
  schema.post(['find', 'findOne'], async function(docs) {
    if (!docs) return;
    
    const docsArray = Array.isArray(docs) ? docs : [docs];
    
    for (const doc of docsArray) {
      if (doc) {
        const evaluation = await rls.evaluateAccess(collectionName, 'find', doc);
        if (!evaluation.allowed) {
          console.warn(`🔒 Post-query access denied for document ${doc._id}: ${evaluation.reason}`);
          // In production, you might want to remove the document from results
          // or throw an error depending on your security requirements
        }
      }
    }
  });
}

/**
 * Middleware function to set security context from request
 */
export function createSecurityContextMiddleware() {
  return (req: any, res: any, next: any) => {
    const rls = RowLevelSecurityManager.getInstance();
    
    // Extract security context from request
    const context: SecurityContext = {
      tenantId: req.headers['x-tenant-id'] || req.user?.tenantId || 'default',
      userId: req.user?.id || req.user?._id?.toString(),
      userRoles: req.user?.roles || [],
      permissions: req.user?.permissions || [],
      accessLevel: req.user?.accessLevel || 'read',
      ipAddress: req.ip || req.connection?.remoteAddress,
      sessionId: req.sessionID || req.headers['x-session-id']
    };

    rls.setSecurityContext(context);
    
    // Clear context after request
    res.on('finish', () => {
      rls.clearSecurityContext();
    });
    
    next();
  };
}

/**
 * Utility function to check access programmatically
 */
export async function checkAccess(
  collection: string,
  operation: string,
  document?: any,
  context?: SecurityContext
): Promise<{ allowed: boolean; policy?: string; reason?: string }> {
  const rls = RowLevelSecurityManager.getInstance();
  return await rls.evaluateAccess(collection, operation, document, context);
}

/**
 * Utility function to create tenant-aware queries
 */
export function createSecureQuery(baseQuery: any = {}, context?: SecurityContext): any {
  const rls = RowLevelSecurityManager.getInstance();
  return rls.applyTenantFilter(baseQuery, context);
}

// Singleton export
export const rowLevelSecurity = RowLevelSecurityManager.getInstance();
export default rowLevelSecurity;

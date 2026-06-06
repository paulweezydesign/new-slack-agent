// @ts-nocheck
import mongoose, { Model, FilterQuery, UpdateQuery, QueryOptions } from 'mongoose';
import { validateTenant, logTenantEvent } from './tenantUtils';

/**
 * Security violation error for database operations
 */
export class DatabaseIsolationError extends Error {
  constructor(
    message: string,
    public tenantId?: string,
    public operation?: string,
    public model?: string
  ) {
    super(message);
    this.name = 'DatabaseIsolationError';
  }
}

/**
 * Interface for models that support tenant isolation
 */
export interface TenantAwareModel {
  tenantId: string;
}

/**
 * Isolated query builder that enforces tenant separation
 */
export class IsolatedQueryBuilder<T extends TenantAwareModel> {
  private model: Model<T>;
  private tenantId: string;
  private userId?: string;
  private strictMode: boolean;
  private auditLog: boolean;

  constructor(
    model: Model<T>,
    tenantId: string,
    options: {
      userId?: string;
      strictMode?: boolean;
      auditLog?: boolean;
    } = {}
  ) {
    this.model = model;
    this.tenantId = tenantId;
    this.userId = options.userId;
    this.strictMode = options.strictMode ?? true;
    this.auditLog = options.auditLog ?? true;
  }

  /**
   * Validate tenant before any operation
   */
  private async validateTenantAccess(): Promise<void> {
    if (this.strictMode) {
      await validateTenant(this.tenantId);
    }
  }

  /**
   * Add tenant filter to query
   */
  private addTenantFilter<Q>(filter: Q): Q & { tenantId: string } {
    return { ...filter, tenantId: this.tenantId };
  }

  /**
   * Log database operation for audit trail
   */
  private async logOperation(
    operation: string,
    details: Record<string, any> = {}
  ): Promise<void> {
    if (this.auditLog) {
      try {
        await logTenantEvent(
          this.tenantId,
          'configuration_changed' as any,
          'security',
          `Database operation: ${operation} on ${this.model.modelName}`,
          {
            operation,
            model: this.model.modelName,
            userId: this.userId,
            ...details,
          },
          'info',
          this.userId
        );
      } catch (error) {
        console.error('Failed to log database operation:', error);
      }
    }
  }

  /**
   * Find documents with tenant isolation
   */
  async find(
    filter: FilterQuery<T> = {},
    projection?: any,
    options?: QueryOptions
  ): Promise<T[]> {
    await this.validateTenantAccess();
    
    const isolatedFilter = this.addTenantFilter(filter);
    
    await this.logOperation('find', {
      filter: isolatedFilter,
      projection,
      options,
    });
    
    return this.model.find(isolatedFilter, projection, options);
  }

  /**
   * Find one document with tenant isolation
   */
  async findOne(
    filter: FilterQuery<T> = {},
    projection?: any,
    options?: QueryOptions
  ): Promise<T | null> {
    await this.validateTenantAccess();
    
    const isolatedFilter = this.addTenantFilter(filter);
    
    await this.logOperation('findOne', {
      filter: isolatedFilter,
      projection,
      options,
    });
    
    return this.model.findOne(isolatedFilter, projection, options);
  }

  /**
   * Find by ID with tenant validation
   */
  async findById(
    id: string,
    projection?: any,
    options?: QueryOptions
  ): Promise<T | null> {
    await this.validateTenantAccess();
    
    const document = await this.model.findById(id, projection, options);
    
    if (document && (document as any).tenantId !== this.tenantId) {
      await this.logOperation('security_violation', {
        operation: 'findById',
        documentId: id,
        documentTenantId: (document as any).tenantId,
        requestedTenantId: this.tenantId,
        severity: 'critical',
      });
      
      throw new DatabaseIsolationError(
        `Document ${id} belongs to different tenant`,
        this.tenantId,
        'findById',
        this.model.modelName
      );
    }
    
    await this.logOperation('findById', { documentId: id });
    
    return document;
  }

  /**
   * Create document with tenant assignment
   */
  async create(doc: Partial<T> | Partial<T>[]): Promise<T | T[]> {
    await this.validateTenantAccess();
    
    // Ensure tenant ID is set for all documents
    if (Array.isArray(doc)) {
      doc = doc.map(d => ({ ...d, tenantId: this.tenantId }));
    } else {
      doc = { ...doc, tenantId: this.tenantId };
    }
    
    await this.logOperation('create', {
      documentCount: Array.isArray(doc) ? doc.length : 1,
    });
    
    return this.model.create(doc as any);
  }

  /**
   * Update documents with tenant isolation
   */
  async updateOne(
    filter: FilterQuery<T>,
    update: UpdateQuery<T>,
    options?: QueryOptions
  ): Promise<any> {
    await this.validateTenantAccess();
    
    const isolatedFilter = this.addTenantFilter(filter);
    
    await this.logOperation('updateOne', {
      filter: isolatedFilter,
      update,
      options,
    });
    
    return this.model.updateOne(isolatedFilter, update, options);
  }

  /**
   * Update multiple documents with tenant isolation
   */
  async updateMany(
    filter: FilterQuery<T>,
    update: UpdateQuery<T>,
    options?: QueryOptions
  ): Promise<any> {
    await this.validateTenantAccess();
    
    const isolatedFilter = this.addTenantFilter(filter);
    
    await this.logOperation('updateMany', {
      filter: isolatedFilter,
      update,
      options,
    });
    
    return this.model.updateMany(isolatedFilter, update, options);
  }

  /**
   * Find and update with tenant isolation
   */
  async findOneAndUpdate(
    filter: FilterQuery<T>,
    update: UpdateQuery<T>,
    options?: QueryOptions
  ): Promise<T | null> {
    await this.validateTenantAccess();
    
    const isolatedFilter = this.addTenantFilter(filter);
    
    await this.logOperation('findOneAndUpdate', {
      filter: isolatedFilter,
      update,
      options,
    });
    
    return this.model.findOneAndUpdate(isolatedFilter, update, options);
  }

  /**
   * Delete documents with tenant isolation
   */
  async deleteOne(filter: FilterQuery<T>, options?: QueryOptions): Promise<any> {
    await this.validateTenantAccess();
    
    const isolatedFilter = this.addTenantFilter(filter);
    
    await this.logOperation('deleteOne', {
      filter: isolatedFilter,
      options,
    });
    
    return this.model.deleteOne(isolatedFilter, options);
  }

  /**
   * Delete multiple documents with tenant isolation
   */
  async deleteMany(filter: FilterQuery<T>, options?: QueryOptions): Promise<any> {
    await this.validateTenantAccess();
    
    const isolatedFilter = this.addTenantFilter(filter);
    
    await this.logOperation('deleteMany', {
      filter: isolatedFilter,
      options,
    });
    
    return this.model.deleteMany(isolatedFilter, options);
  }

  /**
   * Count documents with tenant isolation
   */
  async countDocuments(filter: FilterQuery<T> = {}): Promise<number> {
    await this.validateTenantAccess();
    
    const isolatedFilter = this.addTenantFilter(filter);
    
    await this.logOperation('countDocuments', {
      filter: isolatedFilter,
    });
    
    return this.model.countDocuments(isolatedFilter);
  }

  /**
   * Aggregate with tenant isolation
   */
  async aggregate(pipeline: any[]): Promise<any[]> {
    await this.validateTenantAccess();
    
    // Add tenant filter as first stage in pipeline
    const isolatedPipeline = [
      { $match: { tenantId: this.tenantId } },
      ...pipeline,
    ];
    
    await this.logOperation('aggregate', {
      pipelineStages: isolatedPipeline.length,
    });
    
    return this.model.aggregate(isolatedPipeline);
  }

  /**
   * Check if documents exist with tenant isolation
   */
  async exists(filter: FilterQuery<T> = {}): Promise<boolean> {
    await this.validateTenantAccess();
    
    const isolatedFilter = this.addTenantFilter(filter);
    
    await this.logOperation('exists', {
      filter: isolatedFilter,
    });
    
    const result = await this.model.exists(isolatedFilter);
    return !!result;
  }

  /**
   * Get distinct values with tenant isolation
   */
  async distinct(field: string, filter: FilterQuery<T> = {}): Promise<any[]> {
    await this.validateTenantAccess();
    
    const isolatedFilter = this.addTenantFilter(filter);
    
    await this.logOperation('distinct', {
      field,
      filter: isolatedFilter,
    });
    
    return this.model.distinct(field, isolatedFilter);
  }
}

/**
 * Factory function to create isolated query builder
 */
export function createIsolatedQuery<T extends TenantAwareModel>(
  model: Model<T>,
  tenantId: string,
  options: {
    userId?: string;
    strictMode?: boolean;
    auditLog?: boolean;
  } = {}
): IsolatedQueryBuilder<T> {
  return new IsolatedQueryBuilder(model, tenantId, options);
}

/**
 * Decorator to ensure tenant isolation on model methods
 */
export function withTenantIsolation<T extends TenantAwareModel>(
  target: any,
  propertyName: string,
  descriptor: PropertyDescriptor
) {
  const method = descriptor.value;
  
  descriptor.value = async function(this: any, tenantId: string, ...args: any[]) {
    if (!tenantId) {
      throw new DatabaseIsolationError(
        'Tenant ID is required for isolated operations',
        undefined,
        propertyName,
        target.constructor.name
      );
    }
    
    // Validate tenant access
    await validateTenant(tenantId);
    
    // Call original method with tenant validation
    return method.apply(this, [tenantId, ...args]);
  };
  
  return descriptor;
}

/**
 * Bulk operations with tenant isolation
 */
export class IsolatedBulkOperations<T extends TenantAwareModel> {
  private model: Model<T>;
  private tenantId: string;
  private operations: any[] = [];

  constructor(model: Model<T>, tenantId: string) {
    this.model = model;
    this.tenantId = tenantId;
  }

  /**
   * Add insert operation
   */
  insert(doc: Partial<T>): this {
    this.operations.push({
      insertOne: {
        document: { ...doc, tenantId: this.tenantId },
      },
    });
    return this;
  }

  /**
   * Add update operation
   */
  update(filter: FilterQuery<T>, update: UpdateQuery<T>): this {
    this.operations.push({
      updateOne: {
        filter: { ...filter, tenantId: this.tenantId },
        update,
      },
    });
    return this;
  }

  /**
   * Add delete operation
   */
  delete(filter: FilterQuery<T>): this {
    this.operations.push({
      deleteOne: {
        filter: { ...filter, tenantId: this.tenantId },
      },
    });
    return this;
  }

  /**
   * Execute all operations
   */
  async execute(): Promise<any> {
    await validateTenant(this.tenantId);
    
    if (this.operations.length === 0) {
      throw new DatabaseIsolationError(
        'No operations to execute',
        this.tenantId,
        'bulkWrite',
        this.model.modelName
      );
    }
    
    await logTenantEvent(
      this.tenantId,
      'configuration_changed' as any,
      'configuration',
      `Bulk operation executed: ${this.operations.length} operations`,
      {
        operationCount: this.operations.length,
        model: this.model.modelName,
      }
    );
    
    return this.model.bulkWrite(this.operations);
  }
}

/**
 * Create isolated bulk operations
 */
export function createIsolatedBulkOps<T extends TenantAwareModel>(
  model: Model<T>,
  tenantId: string
): IsolatedBulkOperations<T> {
  return new IsolatedBulkOperations(model, tenantId);
}

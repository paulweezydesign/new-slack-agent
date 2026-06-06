/**
 * @jest-environment node
 */

import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createTenant, validateTenant, getTenantUsage, createTenantQueryBuilder } from '../database/tenantUtils';
import { Tenant, Agent, Project } from '../models';

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  // Start in-memory MongoDB instance for testing
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  
  // Connect mongoose to the in-memory database
  await mongoose.connect(mongoUri);
});

afterAll(async () => {
  // Clean up
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  // Clear all collections before each test
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    const collection = collections[key];
    await collection.deleteMany({});
  }
});

describe('MongoDB Integration Tests', () => {
  describe('Tenant Management', () => {
    test('should create a new tenant', async () => {
      const tenantData = {
        tenantId: 'test-tenant-001',
        name: 'Test Tenant',
        plan: 'professional' as const,
      };

      const tenant = await createTenant(tenantData);

      expect(tenant.tenantId).toBe(tenantData.tenantId);
      expect(tenant.name).toBe(tenantData.name);
      expect(tenant.plan).toBe(tenantData.plan);
      expect(tenant.limits.maxAgents).toBe(50); // Professional plan limit
    });

    test('should not create duplicate tenants', async () => {
      const tenantData = {
        tenantId: 'duplicate-tenant',
        name: 'Duplicate Tenant',
      };

      await createTenant(tenantData);
      
      await expect(createTenant(tenantData)).rejects.toThrow('Tenant already exists');
    });

    test('should validate existing tenant', async () => {
      const tenantData = {
        tenantId: 'validation-test',
        name: 'Validation Test Tenant',
      };

      await createTenant(tenantData);
      const validatedTenant = await validateTenant(tenantData.tenantId);

      expect(validatedTenant.tenantId).toBe(tenantData.tenantId);
    });

    test('should throw error for non-existent tenant', async () => {
      await expect(validateTenant('non-existent-tenant')).rejects.toThrow('Tenant not found');
    });
  });

  describe('Multi-Tenant Data Isolation', () => {
    test('should isolate agent data by tenant', async () => {
      // Create two tenants
      const tenant1 = await createTenant({
        tenantId: 'tenant-1',
        name: 'Tenant One',
      });

      const tenant2 = await createTenant({
        tenantId: 'tenant-2',
        name: 'Tenant Two',
      });

      // Create agents for each tenant
      const queryBuilder1 = createTenantQueryBuilder(tenant1.tenantId);
      const queryBuilder2 = createTenantQueryBuilder(tenant2.tenantId);

      await queryBuilder1.createAgent({
        agentId: 'agent-1-tenant-1',
        name: 'Agent 1 for Tenant 1',
        type: 'frontend',
        capabilities: ['react_development'],
        configuration: {
          maxConcurrentTasks: 5,
          timeoutMinutes: 30,
          retryPolicy: { maxRetries: 3, backoffMs: 1000 },
        },
        metadata: {
          version: '1.0.0',
          createdAt: new Date(),
          lastUpdated: new Date(),
          performanceMetrics: {
            tasksCompleted: 0,
            averageExecutionTime: 0,
            successRate: 1.0,
          },
        },
      });

      await queryBuilder2.createAgent({
        agentId: 'agent-1-tenant-2',
        name: 'Agent 1 for Tenant 2',
        type: 'backend',
        capabilities: ['api_development'],
        configuration: {
          maxConcurrentTasks: 5,
          timeoutMinutes: 30,
          retryPolicy: { maxRetries: 3, backoffMs: 1000 },
        },
        metadata: {
          version: '1.0.0',
          createdAt: new Date(),
          lastUpdated: new Date(),
          performanceMetrics: {
            tasksCompleted: 0,
            averageExecutionTime: 0,
            successRate: 1.0,
          },
        },
      });

      // Query agents for each tenant
      const tenant1Agents = await queryBuilder1.findAgents();
      const tenant2Agents = await queryBuilder2.findAgents();

      expect(tenant1Agents).toHaveLength(1);
      expect(tenant2Agents).toHaveLength(1);
      expect(tenant1Agents[0].agentId).toBe('agent-1-tenant-1');
      expect(tenant2Agents[0].agentId).toBe('agent-1-tenant-2');
      expect(tenant1Agents[0].tenantId).toBe(tenant1.tenantId);
      expect(tenant2Agents[0].tenantId).toBe(tenant2.tenantId);
    });

    test('should track tenant usage correctly', async () => {
      const tenant = await createTenant({
        tenantId: 'usage-test-tenant',
        name: 'Usage Test Tenant',
      });

      const queryBuilder = createTenantQueryBuilder(tenant.tenantId);

      // Create some test data
      await queryBuilder.createAgent({
        agentId: 'usage-agent-1',
        name: 'Usage Test Agent',
        type: 'designer',
        capabilities: ['ui_design'],
        configuration: {
          maxConcurrentTasks: 5,
          timeoutMinutes: 30,
          retryPolicy: { maxRetries: 3, backoffMs: 1000 },
        },
        metadata: {
          version: '1.0.0',
          createdAt: new Date(),
          lastUpdated: new Date(),
          performanceMetrics: {
            tasksCompleted: 0,
            averageExecutionTime: 0,
            successRate: 1.0,
          },
        },
      });

      await queryBuilder.createProject({
        projectId: 'usage-project-1',
        name: 'Usage Test Project',
        description: 'Test project for usage tracking',
        status: 'in_progress',
        assignedAgents: ['usage-agent-1'],
        timeline: {
          startDate: new Date(),
          expectedEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
          phases: [],
        },
        budget: {
          allocated: 10000,
          spent: 0,
          breakdown: [],
        },
        requirements: [],
        deliverables: [],
      });

      const usage = await getTenantUsage(tenant.tenantId);

      expect(usage.tenantId).toBe(tenant.tenantId);
      expect(usage.usage.agents).toBe(1);
      expect(usage.usage.projects).toBe(1);
      expect(usage.usage.activeTasks).toBe(0);
      expect(usage.usage.activeConversations).toBe(0);
    });
  });

  describe('Database Indexes', () => {
    test('should have proper indexes on Agent collection', async () => {
      const indexes = await Agent.collection.indexes();
      
      // Check that we have the expected compound indexes
      const indexNames = indexes.map(index => 
        Object.keys(index.key).join('_')
      );

      expect(indexNames).toContain('tenantId_status_metadata.lastUpdated');
      expect(indexNames).toContain('tenantId_type');
      expect(indexNames).toContain('agentId');
    });

    test('should have proper indexes on Tenant collection', async () => {
      const indexes = await Tenant.collection.indexes();
      
      const indexNames = indexes.map(index => 
        Object.keys(index.key).join('_')
      );

      expect(indexNames).toContain('tenantId');
    });
  });

  describe('Query Performance', () => {
    test('should efficiently query agents by tenant', async () => {
      // Create a tenant and multiple agents
      const tenant = await createTenant({
        tenantId: 'performance-test',
        name: 'Performance Test Tenant',
      });

      const queryBuilder = createTenantQueryBuilder(tenant.tenantId);

      // Create multiple agents
      const agentPromises = [];
      for (let i = 0; i < 10; i++) {
        agentPromises.push(
          queryBuilder.createAgent({
            agentId: `perf-agent-${i}`,
            name: `Performance Agent ${i}`,
            type: 'frontend',
            capabilities: ['react_development'],
            configuration: {
              maxConcurrentTasks: 5,
              timeoutMinutes: 30,
              retryPolicy: { maxRetries: 3, backoffMs: 1000 },
            },
            metadata: {
              version: '1.0.0',
              createdAt: new Date(),
              lastUpdated: new Date(),
              performanceMetrics: {
                tasksCompleted: 0,
                averageExecutionTime: 0,
                successRate: 1.0,
              },
            },
          })
        );
      }

      await Promise.all(agentPromises);

      // Test query performance
      const startTime = Date.now();
      const agents = await queryBuilder.findAgents({ type: 'frontend' });
      const queryTime = Date.now() - startTime;

      expect(agents).toHaveLength(10);
      expect(queryTime).toBeLessThan(100); // Should be fast with proper indexing
    });
  });
});
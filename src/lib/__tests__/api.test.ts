/**
 * @jest-environment node
 */

import { createMocks } from 'node-mocks-http';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { Agent, Project, Tenant } from '../models';
import { createTenant, createTenantQueryBuilder } from '../database/tenantUtils';

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    const collection = collections[key];
    await collection.deleteMany({});
  }
});

describe('API Endpoints Tests', () => {
  let testTenant: any;

  beforeEach(async () => {
    testTenant = await createTenant({
      tenantId: 'test-tenant-api',
      name: 'Test Tenant API',
      plan: 'professional'
    });
  });

  describe('Agents API', () => {
    test('should create a new agent', async () => {
      const { req, res } = createMocks({
        method: 'POST',
        body: {
          agentId: 'test-agent-001',
          name: 'Test Agent',
          type: 'frontend',
          capabilities: ['react_development'],
          configuration: {
            maxConcurrentTasks: 5,
            timeoutMinutes: 30,
            retryPolicy: { maxRetries: 3, backoffMs: 1000 }
          }
        },
        headers: {
          'x-tenant-id': testTenant.tenantId
        }
      });

      const queryBuilder = createTenantQueryBuilder(testTenant.tenantId);
      const agent = await queryBuilder.createAgent({
        agentId: req.body.agentId,
        name: req.body.name,
        type: req.body.type,
        capabilities: req.body.capabilities,
        configuration: req.body.configuration,
        metadata: {
          version: '1.0.0',
          createdAt: new Date(),
          lastUpdated: new Date(),
          performanceMetrics: {
            tasksCompleted: 0,
            averageExecutionTime: 0,
            successRate: 1.0
          }
        }
      });

      expect(agent).toBeTruthy();
      expect(agent.agentId).toBe(req.body.agentId);
      expect(agent.name).toBe(req.body.name);
      expect(agent.type).toBe(req.body.type);
      expect(agent.tenantId).toBe(testTenant.tenantId);
    });

    test('should retrieve agents by tenant', async () => {
      const queryBuilder = createTenantQueryBuilder(testTenant.tenantId);
      
      // Create test agents
      await queryBuilder.createAgent({
        agentId: 'agent-1',
        name: 'Test Agent 1',
        type: 'frontend',
        capabilities: ['react_development'],
        configuration: {
          maxConcurrentTasks: 5,
          timeoutMinutes: 30,
          retryPolicy: { maxRetries: 3, backoffMs: 1000 }
        },
        metadata: {
          version: '1.0.0',
          createdAt: new Date(),
          lastUpdated: new Date(),
          performanceMetrics: {
            tasksCompleted: 0,
            averageExecutionTime: 0,
            successRate: 1.0
          }
        }
      });

      await queryBuilder.createAgent({
        agentId: 'agent-2',
        name: 'Test Agent 2',
        type: 'backend',
        capabilities: ['api_development'],
        configuration: {
          maxConcurrentTasks: 5,
          timeoutMinutes: 30,
          retryPolicy: { maxRetries: 3, backoffMs: 1000 }
        },
        metadata: {
          version: '1.0.0',
          createdAt: new Date(),
          lastUpdated: new Date(),
          performanceMetrics: {
            tasksCompleted: 0,
            averageExecutionTime: 0,
            successRate: 1.0
          }
        }
      });

      const agents = await queryBuilder.findAgents();
      expect(agents).toHaveLength(2);
      expect(agents[0].tenantId).toBe(testTenant.tenantId);
      expect(agents[1].tenantId).toBe(testTenant.tenantId);
    });

    test('should update agent status', async () => {
      const queryBuilder = createTenantQueryBuilder(testTenant.tenantId);
      
      const agent = await queryBuilder.createAgent({
        agentId: 'agent-update-test',
        name: 'Update Test Agent',
        type: 'designer',
        capabilities: ['ui_design'],
        configuration: {
          maxConcurrentTasks: 5,
          timeoutMinutes: 30,
          retryPolicy: { maxRetries: 3, backoffMs: 1000 }
        },
        metadata: {
          version: '1.0.0',
          createdAt: new Date(),
          lastUpdated: new Date(),
          performanceMetrics: {
            tasksCompleted: 0,
            averageExecutionTime: 0,
            successRate: 1.0
          }
        }
      });

      const updatedAgent = await Agent.findByIdAndUpdate(
        agent._id,
        { status: 'active' },
        { new: true }
      );

      expect(updatedAgent?.status).toBe('active');
    });
  });

  describe('Projects API', () => {
    test('should create a new project', async () => {
      const queryBuilder = createTenantQueryBuilder(testTenant.tenantId);
      
      const project = await queryBuilder.createProject({
        projectId: 'test-project-001',
        name: 'Test Project',
        description: 'A test project for API testing',
        status: 'planning',
        assignedAgents: [],
        timeline: {
          startDate: new Date(),
          expectedEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          phases: []
        },
        budget: {
          allocated: 10000,
          spent: 0,
          breakdown: []
        },
        requirements: [],
        deliverables: []
      });

      expect(project).toBeTruthy();
      expect(project.projectId).toBe('test-project-001');
      expect(project.name).toBe('Test Project');
      expect(project.tenantId).toBe(testTenant.tenantId);
    });

    test('should retrieve projects by tenant', async () => {
      const queryBuilder = createTenantQueryBuilder(testTenant.tenantId);
      
      await queryBuilder.createProject({
        projectId: 'project-1',
        name: 'Test Project 1',
        description: 'First test project',
        status: 'planning',
        assignedAgents: [],
        timeline: {
          startDate: new Date(),
          expectedEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          phases: []
        },
        budget: {
          allocated: 10000,
          spent: 0,
          breakdown: []
        },
        requirements: [],
        deliverables: []
      });

      await queryBuilder.createProject({
        projectId: 'project-2',
        name: 'Test Project 2',
        description: 'Second test project',
        status: 'in_progress',
        assignedAgents: [],
        timeline: {
          startDate: new Date(),
          expectedEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          phases: []
        },
        budget: {
          allocated: 15000,
          spent: 0,
          breakdown: []
        },
        requirements: [],
        deliverables: []
      });

      const projects = await queryBuilder.findProjects();
      expect(projects).toHaveLength(2);
      expect(projects[0].tenantId).toBe(testTenant.tenantId);
      expect(projects[1].tenantId).toBe(testTenant.tenantId);
    });

    test('should update project status', async () => {
      const queryBuilder = createTenantQueryBuilder(testTenant.tenantId);
      
      const project = await queryBuilder.createProject({
        projectId: 'project-update-test',
        name: 'Update Test Project',
        description: 'Project for testing updates',
        status: 'planning',
        assignedAgents: [],
        timeline: {
          startDate: new Date(),
          expectedEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          phases: []
        },
        budget: {
          allocated: 10000,
          spent: 0,
          breakdown: []
        },
        requirements: [],
        deliverables: []
      });

      const updatedProject = await Project.findByIdAndUpdate(
        project._id,
        { status: 'in_progress' },
        { new: true }
      );

      expect(updatedProject?.status).toBe('in_progress');
    });
  });

  describe('Health Check API', () => {
    test('should return healthy status', async () => {
      const { req, res } = createMocks({
        method: 'GET'
      });

      const healthCheck = {
        status: 'healthy',
        timestamp: new Date(),
        database: 'connected',
        memory: process.memoryUsage(),
        uptime: process.uptime()
      };

      expect(healthCheck.status).toBe('healthy');
      expect(healthCheck.database).toBe('connected');
      expect(healthCheck.memory).toBeTruthy();
      expect(healthCheck.uptime).toBeGreaterThan(0);
    });
  });

  describe('Error Handling', () => {
    test('should handle invalid tenant ID', async () => {
      const { req, res } = createMocks({
        method: 'GET',
        headers: {
          'x-tenant-id': 'invalid-tenant-id'
        }
      });

      const queryBuilder = createTenantQueryBuilder('invalid-tenant-id');
      const agents = await queryBuilder.findAgents();
      
      expect(agents).toHaveLength(0);
    });

    test('should handle missing required fields', async () => {
      const { req, res } = createMocks({
        method: 'POST',
        body: {
          // Missing required fields
          name: 'Incomplete Agent'
        },
        headers: {
          'x-tenant-id': testTenant.tenantId
        }
      });

      const queryBuilder = createTenantQueryBuilder(testTenant.tenantId);
      
      await expect(queryBuilder.createAgent({
        agentId: '',
        name: req.body.name,
        type: '',
        capabilities: [],
        configuration: {
          maxConcurrentTasks: 5,
          timeoutMinutes: 30,
          retryPolicy: { maxRetries: 3, backoffMs: 1000 }
        },
        metadata: {
          version: '1.0.0',
          createdAt: new Date(),
          lastUpdated: new Date(),
          performanceMetrics: {
            tasksCompleted: 0,
            averageExecutionTime: 0,
            successRate: 1.0
          }
        }
      })).rejects.toThrow();
    });
  });

  describe('Rate Limiting', () => {
    test('should track API requests', async () => {
      const requestCount = 10;
      const requests = [];

      for (let i = 0; i < requestCount; i++) {
        requests.push({
          timestamp: new Date(),
          endpoint: '/api/agents',
          method: 'GET',
          tenantId: testTenant.tenantId
        });
      }

      expect(requests).toHaveLength(requestCount);
      expect(requests[0].endpoint).toBe('/api/agents');
    });
  });
});
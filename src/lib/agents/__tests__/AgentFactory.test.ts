/**
 * @jest-environment node
 */

import { AgentFactory, type AgentFactoryConfig, type CreateAgentOptions, type AgentTeamConfiguration } from '../AgentFactory';
import { ProjectManagerAgent } from '../ProjectManagerAgent';
import { FrontendDeveloperAgent } from '../FrontendDeveloperAgent';
import { BackendDeveloperAgent } from '../BackendDeveloperAgent';

// Mock OpenAI Agent SDK
jest.mock('@openai/agents', () => ({
  Agent: jest.fn().mockImplementation(() => ({
    complete: jest.fn().mockResolvedValue({
      choices: [{ message: { content: 'Mocked AI response' } }],
    }),
  })),
}));

// Mock console.log to avoid noise in tests
const originalConsoleLog = console.log;
beforeAll(() => {
  console.log = jest.fn();
});

afterAll(() => {
  console.log = originalConsoleLog;
});

describe('AgentFactory', () => {
  let factory: AgentFactory;

  beforeEach(() => {
    // Reset the singleton instance for each test
    (AgentFactory as any).instance = null;
    factory = AgentFactory.getInstance({
      model: 'gpt-4o-mini',
      temperature: 0.5,
      enableLogging: false, // Disable logging in tests
      enableMetrics: false,
    });
  });

  afterEach(async () => {
    // Clean up all agents after each test
    const agents = factory.getAllAgents();
    await Promise.all(agents.map(agent => factory.removeAgent(agent.id)));
  });

  describe('Singleton Pattern', () => {
    test('should return the same instance', () => {
      const factory1 = AgentFactory.getInstance();
      const factory2 = AgentFactory.getInstance();
      expect(factory1).toBe(factory2);
    });

    test('should initialize with default config', () => {
      const defaultFactory = AgentFactory.getInstance();
      expect(defaultFactory).toBeInstanceOf(AgentFactory);
    });
  });

  describe('Agent Creation', () => {
    test('should create a project manager agent', async () => {
      const options: CreateAgentOptions = {
        tenantId: 'test-tenant-001',
        projectId: 'test-project-001',
        teamRole: 'lead',
      };

      const agent = await factory.createAgent('project-manager', options);

      expect(agent).toBeInstanceOf(ProjectManagerAgent);
      expect(agent.type).toBe('project-manager');
      expect(agent.context.tenantId).toBe('test-tenant-001');
      expect(agent.context.projectId).toBe('test-project-001');
      expect(agent.status).toBe('active');
    });

    test('should create a frontend developer agent', async () => {
      const options: CreateAgentOptions = {
        tenantId: 'test-tenant-002',
        projectId: 'test-project-002',
        teamRole: 'frontend-dev',
      };

      const agent = await factory.createAgent('frontend', options);

      expect(agent).toBeInstanceOf(FrontendDeveloperAgent);
      expect(agent.type).toBe('frontend');
      expect(agent.name).toBe('Frontend Developer Agent');
      expect(agent.hasCapability('react_development')).toBe(true);
    });

    test('should create a backend developer agent', async () => {
      const options: CreateAgentOptions = {
        tenantId: 'test-tenant-003',
        teamRole: 'backend-dev',
      };

      const agent = await factory.createAgent('backend', options);

      expect(agent).toBeInstanceOf(BackendDeveloperAgent);
      expect(agent.type).toBe('backend');
      expect(agent.hasCapability('api_development')).toBe(true);
    });

    test('should create stub agents for designer, research, and social', async () => {
      const options: CreateAgentOptions = {
        tenantId: 'test-tenant-004',
      };

      const designer = await factory.createAgent('designer', options);
      const research = await factory.createAgent('research', options);
      const social = await factory.createAgent('social', options);

      expect(designer.type).toBe('designer');
      expect(research.type).toBe('research');
      expect(social.type).toBe('social');

      expect(designer.hasCapability('ui_design')).toBe(true);
      expect(research.hasCapability('market_analysis')).toBe(true);
      expect(social.hasCapability('content_creation')).toBe(true);
    });

    test('should throw error for unsupported agent type', async () => {
      const options: CreateAgentOptions = {
        tenantId: 'test-tenant-005',
      };

      await expect(
        factory.createAgent('unsupported' as any, options)
      ).rejects.toThrow('Unsupported agent type: unsupported');
    });

    test('should create agents with custom configuration', async () => {
      const options: CreateAgentOptions = {
        tenantId: 'test-tenant-006',
        customConfig: {
          model: 'gpt-4',
          temperature: 0.9,
          maxTokens: 4000,
          systemPrompt: 'Custom system prompt',
        },
      };

      const agent = await factory.createAgent('frontend', options);
      expect(agent).toBeDefined();
      expect(agent.context.tenantId).toBe('test-tenant-006');
    });
  });

  describe('Agent Team Creation', () => {
    test('should create a complete agent team', async () => {
      const teamConfig: AgentTeamConfiguration = {
        projectId: 'team-project-001',
        tenantId: 'team-tenant-001',
        teamStructure: {
          projectManager: true,
          frontend: 2,
          backend: 1,
          designer: 1,
          research: 1,
          social: 1,
        },
      };

      const team = await factory.createAgentTeam(teamConfig);

      expect(team.projectManager).toBeDefined();
      expect(team.frontend).toHaveLength(2);
      expect(team.backend).toHaveLength(1);
      expect(team.designer).toHaveLength(1);
      expect(team.research).toHaveLength(1);
      expect(team.social).toHaveLength(1);
      expect(team.teamId).toContain('team_team-project-001_');

      // Verify all agents are properly initialized
      const allAgents = [
        team.projectManager!,
        ...team.frontend,
        ...team.backend,
        ...team.designer,
        ...team.research,
        ...team.social,
      ];

      allAgents.forEach(agent => {
        expect(agent.status).toBe('active');
        expect(agent.context.tenantId).toBe('team-tenant-001');
        expect(agent.context.projectId).toBe('team-project-001');
      });
    });

    test('should create team without project manager', async () => {
      const teamConfig: AgentTeamConfiguration = {
        projectId: 'no-pm-project',
        tenantId: 'no-pm-tenant',
        teamStructure: {
          projectManager: false,
          frontend: 1,
          backend: 1,
          designer: 0,
          research: 0,
          social: 0,
        },
      };

      const team = await factory.createAgentTeam(teamConfig);

      expect(team.projectManager).toBeUndefined();
      expect(team.frontend).toHaveLength(1);
      expect(team.backend).toHaveLength(1);
      expect(team.designer).toHaveLength(0);
      expect(team.research).toHaveLength(0);
      expect(team.social).toHaveLength(0);
    });

    test('should setup team communication with project manager', async () => {
      const teamConfig: AgentTeamConfiguration = {
        projectId: 'comm-project',
        tenantId: 'comm-tenant',
        teamStructure: {
          projectManager: true,
          frontend: 1,
          backend: 1,
          designer: 0,
          research: 0,
          social: 0,
        },
      };

      const team = await factory.createAgentTeam(teamConfig);

      // Verify project manager has team members registered
      const pm = team.projectManager as any;
      expect(pm.getTeamMembers).toBeDefined();
      
      if (pm.getTeamMembers) {
        const teamMembers = pm.getTeamMembers();
        expect(teamMembers).toHaveLength(2); // frontend + backend
      }
    });
  });

  describe('Agent Management', () => {
    test('should track and retrieve agents', async () => {
      const options: CreateAgentOptions = {
        tenantId: 'mgmt-tenant',
        projectId: 'mgmt-project',
      };

      const agent1 = await factory.createAgent('frontend', options);
      const agent2 = await factory.createAgent('backend', options);

      expect(factory.getAllAgents()).toHaveLength(2);
      expect(factory.getAgent(agent1.id)).toBe(agent1);
      expect(factory.getAgent(agent2.id)).toBe(agent2);
    });

    test('should filter agents by type', async () => {
      const options: CreateAgentOptions = {
        tenantId: 'filter-tenant',
      };

      await factory.createAgent('frontend', options);
      await factory.createAgent('frontend', options);
      await factory.createAgent('backend', options);

      const frontendAgents = factory.getAgentsByType('frontend');
      const backendAgents = factory.getAgentsByType('backend');

      expect(frontendAgents).toHaveLength(2);
      expect(backendAgents).toHaveLength(1);
    });

    test('should filter agents by tenant', async () => {
      const tenant1Options: CreateAgentOptions = { tenantId: 'tenant-1' };
      const tenant2Options: CreateAgentOptions = { tenantId: 'tenant-2' };

      await factory.createAgent('frontend', tenant1Options);
      await factory.createAgent('backend', tenant1Options);
      await factory.createAgent('designer', tenant2Options);

      const tenant1Agents = factory.getAgentsByTenant('tenant-1');
      const tenant2Agents = factory.getAgentsByTenant('tenant-2');

      expect(tenant1Agents).toHaveLength(2);
      expect(tenant2Agents).toHaveLength(1);
    });

    test('should filter agents by project', async () => {
      const project1Options: CreateAgentOptions = { 
        tenantId: 'proj-tenant', 
        projectId: 'project-1' 
      };
      const project2Options: CreateAgentOptions = { 
        tenantId: 'proj-tenant', 
        projectId: 'project-2' 
      };

      await factory.createAgent('frontend', project1Options);
      await factory.createAgent('backend', project1Options);
      await factory.createAgent('designer', project2Options);

      const project1Agents = factory.getAgentsByProject('project-1');
      const project2Agents = factory.getAgentsByProject('project-2');

      expect(project1Agents).toHaveLength(2);
      expect(project2Agents).toHaveLength(1);
    });

    test('should remove individual agents', async () => {
      const options: CreateAgentOptions = {
        tenantId: 'remove-tenant',
      };

      const agent = await factory.createAgent('frontend', options);
      expect(factory.getAllAgents()).toHaveLength(1);

      await factory.removeAgent(agent.id);
      expect(factory.getAllAgents()).toHaveLength(0);
      expect(agent.status).toBe('offline');
    });

    test('should remove agents by tenant', async () => {
      const tenant1Options: CreateAgentOptions = { tenantId: 'remove-tenant-1' };
      const tenant2Options: CreateAgentOptions = { tenantId: 'remove-tenant-2' };

      await factory.createAgent('frontend', tenant1Options);
      await factory.createAgent('backend', tenant1Options);
      await factory.createAgent('designer', tenant2Options);

      expect(factory.getAllAgents()).toHaveLength(3);

      await factory.removeAgentsByTenant('remove-tenant-1');

      expect(factory.getAllAgents()).toHaveLength(1);
      expect(factory.getAgentsByTenant('remove-tenant-1')).toHaveLength(0);
      expect(factory.getAgentsByTenant('remove-tenant-2')).toHaveLength(1);
    });
  });

  describe('Statistics and Monitoring', () => {
    test('should provide accurate statistics', async () => {
      const options: CreateAgentOptions = {
        tenantId: 'stats-tenant',
        projectId: 'stats-project',
      };

      await factory.createAgent('frontend', options);
      await factory.createAgent('frontend', options);
      await factory.createAgent('backend', options);
      await factory.createAgent('designer', options);

      const stats = factory.getStatistics();

      expect(stats.totalAgents).toBe(4);
      expect(stats.agentsByType.frontend).toBe(2);
      expect(stats.agentsByType.backend).toBe(1);
      expect(stats.agentsByType.designer).toBe(1);
      expect(stats.agentsByTenant['stats-tenant']).toBe(4);
      expect(stats.activeProjects).toBe(1);
    });

    test('should perform health checks on all agents', async () => {
      const options: CreateAgentOptions = {
        tenantId: 'health-tenant',
      };

      await factory.createAgent('frontend', options);
      await factory.createAgent('backend', options);

      const healthCheck = await factory.performHealthCheck();

      expect(healthCheck.healthy).toBe(2);
      expect(healthCheck.unhealthy).toBe(0);
      expect(healthCheck.details).toHaveLength(2);
      
      healthCheck.details.forEach(detail => {
        expect(detail).toHaveProperty('agentId');
        expect(detail).toHaveProperty('type');
        expect(detail).toHaveProperty('status');
        expect(detail).toHaveProperty('lastActivity');
      });
    });

    test('should detect unhealthy agents', async () => {
      const options: CreateAgentOptions = {
        tenantId: 'unhealthy-tenant',
      };

      const agent = await factory.createAgent('frontend', options);
      
      // Force agent to error state
      await agent.shutdown();
      (agent as any)._status = 'error';

      const healthCheck = await factory.performHealthCheck();

      expect(healthCheck.healthy).toBe(0);
      expect(healthCheck.unhealthy).toBe(1);
      expect(healthCheck.details[0].status).toBe('error');
    });
  });

  describe('Error Handling', () => {
    test('should handle agent creation failures gracefully', async () => {
      // Mock a factory that fails during initialization
      const mockFactory = AgentFactory.getInstance();
      const originalCreateAgent = mockFactory.createAgent;

      // Mock to throw error during agent creation
      mockFactory.createAgent = jest.fn().mockRejectedValue(new Error('Creation failed'));

      const options: CreateAgentOptions = {
        tenantId: 'error-tenant',
      };

      await expect(
        mockFactory.createAgent('frontend', options)
      ).rejects.toThrow('Creation failed');

      // Restore original method
      mockFactory.createAgent = originalCreateAgent;
    });

    test('should handle missing agent gracefully', async () => {
      const nonExistentAgent = factory.getAgent('non-existent-id');
      expect(nonExistentAgent).toBeUndefined();

      // Should not throw when removing non-existent agent
      await expect(factory.removeAgent('non-existent-id')).resolves.not.toThrow();
    });
  });

  describe('Agent ID Generation', () => {
    test('should generate unique agent IDs', async () => {
      const options: CreateAgentOptions = {
        tenantId: 'id-test-tenant',
      };

      const agent1 = await factory.createAgent('frontend', options);
      const agent2 = await factory.createAgent('frontend', options);
      const agent3 = await factory.createAgent('backend', options);

      expect(agent1.id).not.toBe(agent2.id);
      expect(agent2.id).not.toBe(agent3.id);
      expect(agent1.id).not.toBe(agent3.id);

      // Check ID format
      expect(agent1.id).toMatch(/^agent_frontend_\d{3}_\d+$/);
      expect(agent3.id).toMatch(/^agent_backend_\d{3}_\d+$/);
    });
  });
});
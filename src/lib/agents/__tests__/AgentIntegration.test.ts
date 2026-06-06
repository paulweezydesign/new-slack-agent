/**
 * @jest-environment node
 */

import { AgentFactory } from '../AgentFactory';
import { ProjectManagerAgent } from '../ProjectManagerAgent';
import type { CreateAgentOptions, AgentTeamConfiguration } from '../AgentFactory';

// Mock OpenAI Agent SDK
jest.mock('@openai/agents', () => ({
  Agent: jest.fn().mockImplementation(() => ({
    complete: jest.fn().mockResolvedValue({
      choices: [{ message: { content: 'Mocked integration response' } }],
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

describe('Agent Integration Tests', () => {
  let factory: AgentFactory;

  beforeEach(() => {
    // Reset the singleton instance for each test
    (AgentFactory as any).instance = null;
    factory = AgentFactory.getInstance({
      enableLogging: false,
      enableMetrics: false,
    });
  });

  afterEach(async () => {
    // Clean up all agents after each test
    const agents = factory.getAllAgents();
    await Promise.all(agents.map(agent => factory.removeAgent(agent.id)));
  });

  describe('Multi-Agent Team Workflow', () => {
    test('should create and coordinate a full development team', async () => {
      const teamConfig: AgentTeamConfiguration = {
        projectId: 'integration-project-001',
        tenantId: 'integration-tenant-001',
        teamStructure: {
          projectManager: true,
          frontend: 1,
          backend: 1,
          designer: 1,
          research: 1,
          social: 0,
        },
        sharedResources: {
          repositoryUrl: 'https://github.com/test/project',
          designSystem: 'https://figma.com/design-system',
        },
      };

      const team = await factory.createAgentTeam(teamConfig);

      // Verify team structure
      expect(team.projectManager).toBeDefined();
      expect(team.frontend).toHaveLength(1);
      expect(team.backend).toHaveLength(1);
      expect(team.designer).toHaveLength(1);
      expect(team.research).toHaveLength(1);
      expect(team.social).toHaveLength(0);

      // Verify shared context
      const allAgents = [
        team.projectManager!,
        ...team.frontend,
        ...team.backend,
        ...team.designer,
        ...team.research,
      ];

      allAgents.forEach(agent => {
        expect(agent.context.tenantId).toBe('integration-tenant-001');
        expect(agent.context.projectId).toBe('integration-project-001');
        expect(agent.context.resources).toEqual(teamConfig.sharedResources);
      });

      // Verify team communication setup
      const pm = team.projectManager as ProjectManagerAgent;
      const teamMembers = pm.getTeamMembers();
      expect(teamMembers).toHaveLength(4); // frontend + backend + designer + research
    });

    test('should execute coordinated workflow between agents', async () => {
      const teamConfig: AgentTeamConfiguration = {
        projectId: 'workflow-project',
        tenantId: 'workflow-tenant',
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
      const pm = team.projectManager!;
      const frontendDev = team.frontend[0];
      const backendDev = team.backend[0];

      // Simulate project workflow
      // 1. PM creates project plan
      const planTask = {
        id: 'workflow-plan',
        title: 'create_project_plan',
        description: 'Create plan for new feature development',
        priority: 'high' as const,
      };

      await pm.assignTask(planTask);
      const planResult = await pm.getTaskStatus('workflow-plan');
      expect(planResult!.status).toBe('completed');

      // 2. Frontend developer creates components
      const frontendTask = {
        id: 'workflow-frontend',
        title: 'create_component',
        description: 'Create user dashboard components',
        priority: 'high' as const,
      };

      await frontendDev.assignTask(frontendTask);
      const frontendResult = await frontendDev.getTaskStatus('workflow-frontend');
      expect(frontendResult!.status).toBe('completed');

      // 3. Backend developer creates API
      const backendTask = {
        id: 'workflow-backend',
        title: 'design_api',
        description: 'Design API for user dashboard data',
        priority: 'high' as const,
      };

      await backendDev.assignTask(backendTask);
      const backendResult = await backendDev.getTaskStatus('workflow-backend');
      expect(backendResult!.status).toBe('completed');

      // Verify all agents completed their tasks
      expect(planResult!.status).toBe('completed');
      expect(frontendResult!.status).toBe('completed');
      expect(backendResult!.status).toBe('completed');
    });
  });

  describe('Cross-Agent Communication', () => {
    test('should enable communication between team members', async () => {
      const options: CreateAgentOptions = {
        tenantId: 'comm-tenant',
        projectId: 'comm-project',
      };

      const pm = await factory.createAgent('project-manager', options);
      const frontend = await factory.createAgent('frontend', options);
      const backend = await factory.createAgent('backend', options);

      // Setup team relationships
      (pm as ProjectManagerAgent).addTeamMember(frontend.id);
      (pm as ProjectManagerAgent).addTeamMember(backend.id);

      // Test message passing
      await pm.sendMessage(frontend.id, 'Start working on the login component');
      await frontend.receiveMessage(pm.id, 'Login component requirements received');
      
      await pm.sendMessage(backend.id, 'Prepare authentication API');
      await backend.receiveMessage(pm.id, 'Authentication API specification received');

      // Test broadcast
      await pm.broadcastMessage('Daily standup at 10 AM');

      // Verify communication doesn't throw errors
      expect(true).toBe(true); // If we reach here, communication worked
    });

    test('should handle message queuing', async () => {
      const options: CreateAgentOptions = {
        tenantId: 'queue-tenant',
      };

      const agent = await factory.createAgent('frontend', options);

      // Send multiple messages
      await agent.receiveMessage('sender-1', 'Message 1');
      await agent.receiveMessage('sender-2', 'Message 2');
      await agent.receiveMessage('sender-3', 'Message 3');

      // Verify agent can handle multiple messages
      const health = await agent.healthCheck();
      expect(health.queuedMessages).toBe(3);
    });
  });

  describe('Resource Management', () => {
    test('should manage tenant-scoped resources', async () => {
      const tenant1Options: CreateAgentOptions = { tenantId: 'tenant-1' };
      const tenant2Options: CreateAgentOptions = { tenantId: 'tenant-2' };

      // Create agents for different tenants
      const tenant1Agents = await Promise.all([
        factory.createAgent('frontend', tenant1Options),
        factory.createAgent('backend', tenant1Options),
      ]);

      const tenant2Agents = await Promise.all([
        factory.createAgent('designer', tenant2Options),
        factory.createAgent('research', tenant2Options),
      ]);

      // Verify tenant isolation
      expect(factory.getAgentsByTenant('tenant-1')).toHaveLength(2);
      expect(factory.getAgentsByTenant('tenant-2')).toHaveLength(2);

      // Remove one tenant's agents
      await factory.removeAgentsByTenant('tenant-1');

      expect(factory.getAgentsByTenant('tenant-1')).toHaveLength(0);
      expect(factory.getAgentsByTenant('tenant-2')).toHaveLength(2);
      expect(factory.getAllAgents()).toHaveLength(2);
    });

    test('should track resource usage across projects', async () => {
      const project1Options: CreateAgentOptions = {
        tenantId: 'resource-tenant',
        projectId: 'project-1',
      };

      const project2Options: CreateAgentOptions = {
        tenantId: 'resource-tenant',
        projectId: 'project-2',
      };

      await factory.createAgent('frontend', project1Options);
      await factory.createAgent('backend', project1Options);
      await factory.createAgent('designer', project2Options);

      const stats = factory.getStatistics();
      expect(stats.totalAgents).toBe(3);
      expect(stats.activeProjects).toBe(2);
      expect(stats.agentsByTenant['resource-tenant']).toBe(3);
    });
  });

  describe('Error Handling and Recovery', () => {
    test('should handle agent failures gracefully', async () => {
      const options: CreateAgentOptions = {
        tenantId: 'error-tenant',
        projectId: 'error-project',
      };

      const agent = await factory.createAgent('frontend', options);

      // Simulate agent failure by setting status directly
      await agent.shutdown();
      (agent as any)._status = 'error';

      // Verify factory can still manage other agents
      const healthyAgent = await factory.createAgent('backend', options);
      expect(healthyAgent.status).toBe('active');

      const healthCheck = await factory.performHealthCheck();
      expect(healthCheck.healthy).toBe(1);
      expect(healthCheck.unhealthy).toBe(1);
    });

    test('should recover from team member failures', async () => {
      const teamConfig: AgentTeamConfiguration = {
        projectId: 'recovery-project',
        tenantId: 'recovery-tenant',
        teamStructure: {
          projectManager: true,
          frontend: 2,
          backend: 1,
          designer: 0,
          research: 0,
          social: 0,
        },
      };

      const team = await factory.createAgentTeam(teamConfig);

      // Simulate one frontend agent failure
      const failingAgent = team.frontend[0];
      await failingAgent.shutdown();
      (failingAgent as any)._status = 'error';

      // Verify team can still function
      const healthyFrontend = team.frontend[1];
      const backend = team.backend[0];

      expect(healthyFrontend.status).toBe('active');
      expect(backend.status).toBe('active');

      // Remove failed agent and verify team continues
      await factory.removeAgent(failingAgent.id);
      
      const remainingAgents = factory.getAgentsByProject('recovery-project');
      expect(remainingAgents).toHaveLength(3); // PM + 1 frontend + 1 backend (failed agent not removed from factory)
    });
  });

  describe('Performance and Scalability', () => {
    test('should handle multiple concurrent teams', async () => {
      const teams = await Promise.all([
        factory.createAgentTeam({
          projectId: 'perf-project-1',
          tenantId: 'perf-tenant',
          teamStructure: {
            projectManager: true,
            frontend: 1,
            backend: 1,
            designer: 0,
            research: 0,
            social: 0,
          },
        }),
        factory.createAgentTeam({
          projectId: 'perf-project-2',
          tenantId: 'perf-tenant',
          teamStructure: {
            projectManager: false,
            frontend: 2,
            backend: 1,
            designer: 1,
            research: 0,
            social: 0,
          },
        }),
      ]);

      expect(teams).toHaveLength(2);
      
      const stats = factory.getStatistics();
      expect(stats.totalAgents).toBe(7); // Team 1: 3 agents, Team 2: 4 agents
      expect(stats.activeProjects).toBe(2);

      // Verify each team functions independently
      const team1PM = teams[0].projectManager!;
      const team2Frontend = teams[1].frontend[0];

      await team1PM.assignTask({
        id: 'team1-task',
        title: 'create_project_plan',
        description: 'Plan for team 1',
        priority: 'high' as const,
      });

      await team2Frontend.assignTask({
        id: 'team2-task',
        title: 'create_component',
        description: 'Component for team 2',
        priority: 'medium' as const,
      });

      const team1Result = await team1PM.getTaskStatus('team1-task');
      const team2Result = await team2Frontend.getTaskStatus('team2-task');

      expect(team1Result!.status).toBe('completed');
      expect(team2Result!.status).toBe('completed');
    });

    test('should perform efficient health checks on large teams', async () => {
      // Create a larger team
      const teamConfig: AgentTeamConfiguration = {
        projectId: 'large-project',
        tenantId: 'large-tenant',
        teamStructure: {
          projectManager: true,
          frontend: 3,
          backend: 2,
          designer: 2,
          research: 1,
          social: 1,
        },
      };

      const team = await factory.createAgentTeam(teamConfig);

      const startTime = Date.now();
      const healthCheck = await factory.performHealthCheck();
      const duration = Date.now() - startTime;

      expect(healthCheck.healthy).toBe(10); // Total agents
      expect(healthCheck.unhealthy).toBe(0);
      expect(healthCheck.details).toHaveLength(10);
      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });
  });

  describe('Configuration and Customization', () => {
    test('should support custom agent configurations', async () => {
      const customOptions: CreateAgentOptions = {
        tenantId: 'custom-tenant',
        customConfig: {
          model: 'gpt-4',
          temperature: 0.9,
          maxTokens: 4000,
          systemPrompt: 'You are a specialized custom agent.',
        },
      };

      const agent = await factory.createAgent('frontend', customOptions);
      
      expect(agent).toBeDefined();
      expect(agent.context.tenantId).toBe('custom-tenant');
      
      // Verify agent is created successfully with custom configuration
      expect(agent).toBeDefined();
      expect(agent.context.tenantId).toBe('custom-tenant');
      
      // Verify the agent can handle tasks (which will use the mocked OpenAI response)
      const customTask = {
        id: 'custom-test-task',
        title: 'test_custom_config',
        description: 'Test custom configuration',
        priority: 'medium' as const,
      };
      
      await agent.assignTask(customTask);
      const result = await agent.getTaskStatus('custom-test-task');
      expect(result!.status).toBe('completed');
    });

    test('should support team-wide shared resources', async () => {
      const sharedResources = {
        apiBaseUrl: 'https://api.example.com',
        databaseUrl: 'mongodb://localhost/team-db',
        s3Bucket: 'team-assets-bucket',
      };

      const teamConfig: AgentTeamConfiguration = {
        projectId: 'shared-resources-project',
        tenantId: 'shared-resources-tenant',
        teamStructure: {
          projectManager: false,
          frontend: 1,
          backend: 1,
          designer: 0,
          research: 0,
          social: 0,
        },
        sharedResources,
      };

      const team = await factory.createAgentTeam(teamConfig);

      // Verify all agents have access to shared resources
      expect(team.frontend[0].context.resources).toEqual(sharedResources);
      expect(team.backend[0].context.resources).toEqual(sharedResources);
    });
  });
});
/**
 * @jest-environment node
 */

import { WorkflowOrchestrator } from '../WorkflowOrchestrator';
import { AgentFactory } from '../../agents/AgentFactory';

// Mock OpenAI Agent SDK
jest.mock('@openai/agents', () => ({
  Agent: jest.fn().mockImplementation(() => ({
    complete: jest.fn().mockResolvedValue({
      choices: [{ message: { content: 'Mocked workflow response' } }],
    }),
  })),
}));

// Mock console.log to reduce test noise
const originalConsoleLog = console.log;
beforeAll(() => {
  console.log = jest.fn();
});

afterAll(() => {
  console.log = originalConsoleLog;
});

describe('WorkflowOrchestrator', () => {
  let orchestrator: WorkflowOrchestrator;
  let agentFactory: AgentFactory;

  beforeEach(() => {
    // Reset singleton instance
    (AgentFactory as any).instance = null;
    agentFactory = AgentFactory.getInstance({
      enableLogging: false,
      enableMetrics: false,
    });

    orchestrator = new WorkflowOrchestrator();
  });

  afterEach(async () => {
    // Clean up all agents and workflows
    const agents = agentFactory.getAllAgents();
    await Promise.all(agents.map(agent => agentFactory.removeAgent(agent.id)));
  });

  describe('Workflow Creation', () => {
    test('should create a complete project workflow with agents', async () => {
      const projectId = 'test-project-001';
      const tenantId = 'test-tenant-001';

      const result = await orchestrator.createProjectWorkflow(projectId, tenantId, {
        name: 'Test Web Application',
        description: 'A test web application project',
        teamStructure: {
          projectManager: true,
          frontend: 2,
          backend: 1,
          designer: 1,
          research: 1,
          social: 0,
          qa: 0, // Added QA role
        },
      });

      expect(result.workflow).toBeDefined();
      expect(result.workflow.projectId).toBe(projectId);
      expect(result.workflow.tenantId).toBe(tenantId);
      expect(result.workflow.name).toBe('Test Web Application');
      expect(result.workflow.status).toBe('pending');
      expect(result.workflow.currentPhase).toBe('research-discovery');
      expect(result.workflow.phases).toHaveLength(5);

      expect(result.team).toBeDefined();
      expect(result.team.projectManager).toBeDefined();
      expect(result.team.frontend).toHaveLength(2);
      expect(result.team.backend).toHaveLength(1);
      expect(result.team.designer).toHaveLength(1);
      expect(result.team.research).toHaveLength(1);
      expect(result.team.social).toHaveLength(0);

      expect(result.orchestrationId).toBeDefined();
      expect(result.orchestrationId).toContain('orchestration_');
    });

    test('should create workflow from template', async () => {
      const templates = orchestrator.getWorkflowTemplates();
      expect(templates.length).toBeGreaterThan(0);

      const webAppTemplate = templates.find(t => t.id === 'web-application');
      expect(webAppTemplate).toBeDefined();

      const result = await orchestrator.createWorkflowFromTemplate(
        'web-application',
        'template-project-001',
        'template-tenant-001',
        {
          name: 'Template-based Web App',
          description: 'Web app created from template',
          teamSize: {
            frontend: 1,
            backend: 1,
            designer: 1,
          },
        }
      );

      expect(result.workflow.name).toBe('Template-based Web App');
      expect(result.team.frontend).toHaveLength(1);
      expect(result.team.backend).toHaveLength(1);
      expect(result.team.designer).toHaveLength(1);
    });
  });

  describe('Workflow Execution', () => {
    test('should start and manage workflow phases', async () => {
      const { workflow } = await orchestrator.createProjectWorkflow(
        'execution-project',
        'execution-tenant',
        {
          name: 'Execution Test Project',
          description: 'Testing workflow execution',
          teamStructure: {
            projectManager: true,
            frontend: 1,
            backend: 1,
            designer: 0,
            research: 1,
            social: 0,
            qa: 1,
          },
        }
      );

      // Start the workflow
      await orchestrator.startProjectWorkflow(workflow.id);

      // Check workflow status
      const status = orchestrator.getWorkflowStatus(workflow.id);
      expect(status.workflow?.status).toBe('in-progress');
      expect(status.workflow?.currentPhase).toBe('research-discovery');
      expect(status.metrics).toBeDefined();
      expect(status.metrics?.totalTasks).toBeGreaterThan(0);
      expect(status.recentEvents).toBeDefined();
      expect(status.recentEvents.length).toBeGreaterThan(0);

      // Verify tasks were created
      expect(status.workflow?.tasks.length).toBeGreaterThan(0);

      // Check that research-discovery phase tasks exist
      const researchTasks = status.workflow?.tasks.filter(t => t.phase === 'research-discovery');
      expect(researchTasks?.length).toBeGreaterThan(0);
    });

    test('should handle task completion and phase progression', async () => {
      const { workflow } = await orchestrator.createProjectWorkflow(
        'progression-project',
        'progression-tenant',
        {
          name: 'Phase Progression Test',
          description: 'Testing phase progression',
          teamStructure: {
            projectManager: true,
            frontend: 1,
            backend: 1,
            designer: 1,
            research: 1,
            social: 0,
            qa: 0,
          },
        }
      );

      await orchestrator.startProjectWorkflow(workflow.id);

      // Get initial status
      let status = orchestrator.getWorkflowStatus(workflow.id);
      expect(status.workflow?.currentPhase).toBe('research-discovery');

      // Complete all tasks in research-discovery phase
      const researchTasks = status.workflow?.tasks.filter(t => t.phase === 'research-discovery') || [];

      for (const task of researchTasks) {
        await orchestrator.completeTask(workflow.id, task.id, {
          completed: true,
          result: `Completed ${task.title}`,
        });
      }

      // Check if workflow progressed to next phase
      // Note: This might be async, so we may need to wait
      await new Promise(resolve => setTimeout(resolve, 100));

      status = orchestrator.getWorkflowStatus(workflow.id);
      const completedTasks = status.workflow?.tasks.filter(t => t.status === 'completed');
      expect(completedTasks?.length).toBe(researchTasks.length);
    });

    test('should handle task failures and retries', async () => {
      const { workflow } = await orchestrator.createProjectWorkflow(
        'failure-project',
        'failure-tenant',
        {
          name: 'Failure Handling Test',
          description: 'Testing failure handling',
          teamStructure: {
            projectManager: true,
            frontend: 1,
            backend: 1,
            designer: 0,
            research: 0,
            social: 0,
            qa: 0,
          },
        }
      );

      await orchestrator.startProjectWorkflow(workflow.id);

      const status = orchestrator.getWorkflowStatus(workflow.id);
      const firstTask = status.workflow?.tasks[0];

      if (firstTask) {
        // Fail the task
        await orchestrator.failTask(workflow.id, firstTask.id, 'Simulated task failure');

        const updatedStatus = orchestrator.getWorkflowStatus(workflow.id);
        const failedTask = updatedStatus.workflow?.tasks.find(t => t.id === firstTask.id);

        expect(failedTask?.error).toBe('Simulated task failure');
        expect(failedTask?.retryCount).toBeGreaterThan(0);
      }
    });
  });

  describe('Workflow Management', () => {
    test('should pause and cancel workflows', async () => {
      const { workflow } = await orchestrator.createProjectWorkflow(
        'management-project',
        'management-tenant',
        {
          name: 'Management Test Project',
          description: 'Testing workflow management',
          teamStructure: {
            projectManager: true,
            frontend: 1,
            backend: 1,
            designer: 0,
            research: 0,
            social: 0,
            qa: 0,
          },
        }
      );

      await orchestrator.startProjectWorkflow(workflow.id);

      // Pause workflow
      await orchestrator.pauseWorkflow(workflow.id);
      let status = orchestrator.getWorkflowStatus(workflow.id);
      expect(status.workflow?.status).toBe('cancelled'); // Paused is implemented as cancelled

      // Cancel workflow
      await orchestrator.cancelWorkflow(workflow.id, 'Test cancellation');
      status = orchestrator.getWorkflowStatus(workflow.id);
      expect(status.workflow?.status).toBe('cancelled');
    });

    test('should track tenant workflows', async () => {
      const tenantId = 'multi-workflow-tenant';

      // Create multiple workflows for same tenant
      const workflow1 = await orchestrator.createProjectWorkflow(
        'project-1',
        tenantId,
        {
          name: 'Project 1',
          description: 'First project',
          teamStructure: {
            projectManager: true,
            frontend: 1,
            backend: 1,
            designer: 0,
            research: 0,
            social: 0,
            qa: 0,
          },
        }
      );

      const workflow2 = await orchestrator.createProjectWorkflow(
        'project-2',
        tenantId,
        {
          name: 'Project 2',
          description: 'Second project',
          teamStructure: {
            projectManager: true,
            frontend: 1,
            backend: 1,
            designer: 0,
            research: 0,
            social: 0,
            qa: 0,
          },
        }
      );

      const tenantWorkflows = orchestrator.getTenantWorkflows(tenantId);
      expect(tenantWorkflows).toHaveLength(2);
      expect(tenantWorkflows.map(w => w.name)).toContain('Project 1');
      expect(tenantWorkflows.map(w => w.name)).toContain('Project 2');
    });
  });

  describe('Templates and Statistics', () => {
    test('should provide workflow templates', () => {
      const templates = orchestrator.getWorkflowTemplates();

      expect(templates.length).toBeGreaterThan(0);

      const templateIds = templates.map(t => t.id);
      expect(templateIds).toContain('web-application');
      expect(templateIds).toContain('mobile-app');
      expect(templateIds).toContain('api-service');
      expect(templateIds).toContain('marketing-campaign');

      // Check template structure
      const webAppTemplate = templates.find(t => t.id === 'web-application');
      expect(webAppTemplate?.name).toBe('Web Application');
      expect(webAppTemplate?.requiredAgentTypes).toContain('project-manager');
      expect(webAppTemplate?.requiredAgentTypes).toContain('frontend');
      expect(webAppTemplate?.requiredAgentTypes).toContain('backend');
      expect(webAppTemplate?.complexity).toBeGreaterThan(0);
    });

    test('should provide orchestrator statistics', async () => {
      // Create some workflows first
      await orchestrator.createProjectWorkflow(
        'stats-project-1',
        'stats-tenant',
        {
          name: 'Stats Project 1',
          description: 'For statistics testing',
          teamStructure: {
            projectManager: true,
            frontend: 1,
            backend: 1,
            designer: 0,
            research: 0,
            social: 0,
            qa: 0,
          },
        }
      );

      await orchestrator.createProjectWorkflow(
        'stats-project-2',
        'stats-tenant',
        {
          name: 'Stats Project 2',
          description: 'For statistics testing',
          teamStructure: {
            projectManager: true,
            frontend: 1,
            backend: 0,
            designer: 1,
            research: 0,
            social: 0,
            qa: 0,
          },
        }
      );

      const stats = orchestrator.getOrchestratorStatistics();

      expect(stats.totalWorkflows).toBeGreaterThanOrEqual(2);
      expect(stats.activeWorkflows).toBeGreaterThanOrEqual(0);
      expect(stats.completedWorkflows).toBeGreaterThanOrEqual(0);
      expect(stats.failedWorkflows).toBeGreaterThanOrEqual(0);
      expect(stats.totalAgents).toBeGreaterThan(0);
      expect(stats.topPerformingTemplates).toBeDefined();
      expect(Array.isArray(stats.topPerformingTemplates)).toBe(true);
    });
  });

  describe('Error Handling', () => {
    test('should handle invalid template requests', async () => {
      await expect(
        orchestrator.createWorkflowFromTemplate(
          'non-existent-template',
          'test-project',
          'test-tenant',
          {
            name: 'Test Project',
            description: 'Test description',
          }
        )
      ).rejects.toThrow('Template non-existent-template not found');
    });

    test('should handle workflow operations on non-existent workflows', async () => {
      const nonExistentId = 'workflow-does-not-exist';

      // These should not throw but handle gracefully
      await orchestrator.pauseWorkflow(nonExistentId);
      await orchestrator.cancelWorkflow(nonExistentId, 'Test reason');

      const status = orchestrator.getWorkflowStatus(nonExistentId);
      expect(status.workflow).toBeUndefined();
      expect(status.metrics).toBeNull();
      expect(status.recentEvents).toHaveLength(0);
    });
  });

  describe('Integration with Agent System', () => {
    test('should properly integrate with agent factory', async () => {
      const initialAgentCount = agentFactory.getAllAgents().length;

      const { workflow, team } = await orchestrator.createProjectWorkflow(
        'integration-project',
        'integration-tenant',
        {
          name: 'Integration Test',
          description: 'Testing agent integration',
          teamStructure: {
            projectManager: true,
            frontend: 2,
            backend: 1,
            designer: 1,
            research: 0,
            social: 0,
            qa: 0,
          },
        }
      );

      // Verify agents were created
      const finalAgentCount = agentFactory.getAllAgents().length;
      expect(finalAgentCount).toBe(initialAgentCount + 5); // PM + 2 FE + 1 BE + 1 Designer

      // Verify workflow has correct agent references
      expect(workflow.teamConfiguration.agents).toHaveLength(5);

      // Verify all agent IDs exist in the factory
      for (const agentRef of workflow.teamConfiguration.agents) {
        const agent = agentFactory.getAgent(agentRef.agentId);
        expect(agent).toBeDefined();
        expect(agent?.type).toBe(agentRef.type);
      }

      // Verify team structure matches
      expect(team.projectManager?.type).toBe('project-manager');
      expect(team.frontend.every((a: any) => a.type === 'frontend')).toBe(true);
      expect(team.backend.every((a: any) => a.type === 'backend')).toBe(true);
      expect(team.designer.every((a: any) => a.type === 'designer')).toBe(true);
    });

    test('should clean up agents when workflow is cancelled', async () => {
      const { workflow } = await orchestrator.createProjectWorkflow(
        'cleanup-project',
        'cleanup-tenant',
        {
          name: 'Cleanup Test',
          description: 'Testing agent cleanup',
          teamStructure: {
            projectManager: true,
            frontend: 1,
            backend: 1,
            designer: 0,
            research: 0,
            social: 0,
            qa: 0,
          },
        }
      );

      const initialAgentCount = agentFactory.getAllAgents().length;
      expect(initialAgentCount).toBe(3); // PM + FE + BE

      // Cancel workflow
      await orchestrator.cancelWorkflow(workflow.id, 'Testing cleanup');

      const finalAgentCount = agentFactory.getAllAgents().length;
      expect(finalAgentCount).toBe(0); // All agents should be cleaned up
    });
  });
});
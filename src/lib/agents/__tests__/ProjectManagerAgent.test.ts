/**
 * @jest-environment node
 */

import { ProjectManagerAgent, type ProjectPlan, type TaskBreakdown } from '../ProjectManagerAgent';
import type { AgentContext } from '../BaseAgent';

// Mock OpenAI Agent SDK
jest.mock('@openai/agents', () => ({
  Agent: jest.fn().mockImplementation(() => ({
    complete: jest.fn().mockResolvedValue({
      choices: [{ message: { content: 'Mocked project management response' } }],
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

describe('ProjectManagerAgent', () => {
  let agent: ProjectManagerAgent;
  let context: AgentContext;

  beforeEach(() => {
    context = {
      tenantId: 'pm-tenant-001',
      projectId: 'pm-project-001',
      teamRole: 'project-lead',
    };

    agent = new ProjectManagerAgent('pm-agent-001', context);
  });

  afterEach(async () => {
    await agent.shutdown();
  });

  describe('Initialization', () => {
    test('should initialize with project manager capabilities', () => {
      expect(agent.type).toBe('project-manager');
      expect(agent.name).toBe('Project Manager Agent');
      expect(agent.hasCapability('task_management')).toBe(true);
      expect(agent.hasCapability('timeline_planning')).toBe(true);
      expect(agent.hasCapability('stakeholder_communication')).toBe(true);
      expect(agent.hasCapability('resource_allocation')).toBe(true);
      expect(agent.hasCapability('risk_management')).toBe(true);
    });

    test('should have correct capability parameters', () => {
      const taskMgmt = agent.getCapability('task_management');
      expect(taskMgmt).toBeDefined();
      expect(taskMgmt!.parameters.maxConcurrentTasks).toBe(50);
      expect(taskMgmt!.parameters.taskPriorities).toContain('critical');

      const planning = agent.getCapability('timeline_planning');
      expect(planning!.parameters.planningHorizon).toBe('90 days');
      expect(planning!.parameters.bufferPercentage).toBe(20);
    });
  });

  describe('Project Planning', () => {
    test('should create a project plan', async () => {
      const projectDescription = 'Build a new e-commerce platform with React and Node.js';
      const projectId = 'ecommerce-001';

      const plan = await agent.createProjectPlan(projectDescription, projectId);

      expect(plan).toBeDefined();
      expect(plan.id).toBe(projectId);
      expect(plan.name).toContain('Build a new e-commerce platform');
      expect(plan.phases).toHaveLength(3);
      expect(plan.timeline.startDate).toBeInstanceOf(Date);
      expect(plan.timeline.endDate).toBeInstanceOf(Date);
      expect(plan.resources).toHaveLength(5);

      // Check phases
      const phases = plan.phases;
      expect(phases[0].name).toBe('Discovery & Planning');
      expect(phases[1].name).toBe('Development');
      expect(phases[2].name).toBe('Testing & Launch');

      // Check resource allocation
      const totalAllocation = plan.resources.reduce((sum, resource) => sum + resource.allocation, 0);
      expect(totalAllocation).toBe(100); // Should sum to 100%
    });

    test('should store and retrieve project plans', async () => {
      const projectDescription = 'Mobile app development project';
      const projectId = 'mobile-001';

      await agent.createProjectPlan(projectDescription, projectId);

      const retrievedPlan = agent.getProject(projectId);
      expect(retrievedPlan).toBeDefined();
      expect(retrievedPlan!.id).toBe(projectId);

      const allPlans = agent.getAllProjects();
      expect(allPlans).toHaveLength(1);
      expect(allPlans[0].id).toBe(projectId);
    });
  });

  describe('Task Management', () => {
    test('should break down tasks into subtasks', async () => {
      const taskDescription = 'Implement user authentication system with OAuth and JWT';

      const breakdown = await agent.breakDownTask(taskDescription);

      expect(breakdown).toBeDefined();
      expect(breakdown.parentTask).toBe(taskDescription);
      expect(breakdown.subtasks).toHaveLength(2);

      const subtasks = breakdown.subtasks;
      expect(subtasks[0].title).toBe('Task Analysis');
      expect(subtasks[0].estimatedHours).toBe(4);
      expect(subtasks[0].priority).toBe('high');
      expect(subtasks[0].skillsRequired).toContain('analysis');

      expect(subtasks[1].title).toBe('Implementation Planning');
      expect(subtasks[1].estimatedHours).toBe(3);
      expect(subtasks[1].skillsRequired).toContain('planning');
    });

    test('should execute create_project_plan task', async () => {
      const task = {
        id: 'plan-task-001',
        title: 'create_project_plan',
        description: 'Create a comprehensive project plan for web application',
        priority: 'high' as const,
      };

      await agent.assignTask(task);

      const completedTask = await agent.getTaskStatus('plan-task-001');
      expect(completedTask!.status).toBe('completed');
      expect(completedTask!.result).toBeDefined();
      expect(completedTask!.result).toHaveProperty('id');
      expect(completedTask!.result).toHaveProperty('phases');
    });

    test('should execute break_down_task task', async () => {
      const task = {
        id: 'breakdown-task-001',
        title: 'break_down_task',
        description: 'Break down the user registration feature implementation',
        priority: 'medium' as const,
      };

      await agent.assignTask(task);

      const completedTask = await agent.getTaskStatus('breakdown-task-001');
      expect(completedTask!.status).toBe('completed');
      expect(completedTask!.result).toBeDefined();
      expect(completedTask!.result).toHaveProperty('parentTask');
      expect(completedTask!.result).toHaveProperty('subtasks');
    });
  });

  describe('Resource Allocation', () => {
    test('should allocate resources effectively', async () => {
      const allocationRequest = 'Assign developers for frontend and backend work on dashboard feature';

      const allocation = await agent.allocateResources(allocationRequest);

      expect(allocation).toBeDefined();
      expect(allocation.assignments).toHaveLength(1);
      expect(allocation.recommendations).toHaveLength(2);

      const assignment = allocation.assignments[0];
      expect(assignment.agentType).toBe('frontend');
      expect(assignment.taskId).toBe('task_ui_implementation');
      expect(assignment.priority).toBe(1);
      expect(assignment.estimatedCompletion).toBeInstanceOf(Date);

      expect(allocation.recommendations[0]).toContain('parallel development');
      expect(allocation.recommendations[1]).toContain('communication channels');
    });

    test('should execute allocate_resources task', async () => {
      const task = {
        id: 'allocation-task-001',
        title: 'allocate_resources',
        description: 'Allocate team members for new feature development',
        priority: 'high' as const,
      };

      await agent.assignTask(task);

      const completedTask = await agent.getTaskStatus('allocation-task-001');
      expect(completedTask!.status).toBe('completed');
      expect(completedTask!.result).toHaveProperty('assignments');
      expect(completedTask!.result).toHaveProperty('recommendations');
    });
  });

  describe('Status Reporting', () => {
    test('should generate comprehensive status reports', async () => {
      // First create some tasks to have data for the report
      await agent.assignTask({
        id: 'completed-task',
        title: 'Completed Task',
        description: 'A completed task',
        priority: 'medium' as const,
      });

      const report = await agent.generateStatusReport();

      expect(report).toBeDefined();
      expect(report.summary).toBeDefined();
      expect(report.completedTasks).toBe(1);
      expect(report.inProgressTasks).toBe(0);
      expect(report.upcomingMilestones).toHaveLength(1);
      expect(report.risks).toHaveLength(1);
      expect(report.recommendations).toHaveLength(2);

      expect(report.upcomingMilestones[0].name).toBe('MVP Completion');
      expect(report.risks[0].severity).toBe('medium');
    });

    test('should execute generate_status_report task', async () => {
      const task = {
        id: 'report-task-001',
        title: 'generate_status_report',
        description: 'Generate weekly project status report',
        priority: 'medium' as const,
      };

      await agent.assignTask(task);

      const completedTask = await agent.getTaskStatus('report-task-001');
      expect(completedTask!.status).toBe('completed');
      expect(completedTask!.result).toHaveProperty('summary');
      expect(completedTask!.result).toHaveProperty('completedTasks');
      expect(completedTask!.result).toHaveProperty('recommendations');
    });
  });

  describe('Risk Assessment', () => {
    test('should assess project risks comprehensively', async () => {
      const riskContext = 'Large-scale web application with aggressive timeline and new technology stack';

      const assessment = await agent.assessProjectRisks(riskContext);

      expect(assessment).toBeDefined();
      expect(assessment.risks).toHaveLength(1);
      expect(assessment.overallRiskLevel).toBe('medium');
      expect(assessment.recommendations).toHaveLength(2);

      const risk = assessment.risks[0];
      expect(risk.category).toBe('timeline');
      expect(risk.severity).toBe('medium');
      expect(risk.probability).toBe(0.3);
      expect(risk.mitigation).toContain('integration testing');

      expect(assessment.recommendations[0]).toContain('risk review');
    });

    test('should execute assess_project_risks task', async () => {
      const task = {
        id: 'risk-task-001',
        title: 'assess_project_risks',
        description: 'Assess risks for the new product launch',
        priority: 'high' as const,
      };

      await agent.assignTask(task);

      const completedTask = await agent.getTaskStatus('risk-task-001');
      expect(completedTask!.status).toBe('completed');
      expect(completedTask!.result).toHaveProperty('risks');
      expect(completedTask!.result).toHaveProperty('overallRiskLevel');
      expect(completedTask!.result).toHaveProperty('recommendations');
    });
  });

  describe('Team Management', () => {
    test('should manage team members', () => {
      expect(agent.getTeamMembers()).toHaveLength(0);

      agent.addTeamMember('frontend-dev-001');
      agent.addTeamMember('backend-dev-001');
      agent.addTeamMember('designer-001');

      expect(agent.getTeamMembers()).toHaveLength(3);
      expect(agent.getTeamMembers()).toContain('frontend-dev-001');
      expect(agent.getTeamMembers()).toContain('backend-dev-001');

      agent.removeTeamMember('designer-001');
      expect(agent.getTeamMembers()).toHaveLength(2);
      expect(agent.getTeamMembers()).not.toContain('designer-001');
    });

    test('should not add duplicate team members', () => {
      agent.addTeamMember('dev-001');
      agent.addTeamMember('dev-001'); // Duplicate

      expect(agent.getTeamMembers()).toHaveLength(1);
    });
  });

  describe('Generic Task Handling', () => {
    test('should handle unknown task types', async () => {
      const task = {
        id: 'generic-task-001',
        title: 'custom_project_task',
        description: 'Handle a custom project management task',
        priority: 'low' as const,
      };

      await agent.assignTask(task);

      const completedTask = await agent.getTaskStatus('generic-task-001');
      expect(completedTask!.status).toBe('completed');
      expect(typeof completedTask!.result).toBe('string');
      expect(completedTask!.result).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    test('should handle task execution errors', async () => {
      // Create a project manager that fails on specific tasks
      class FailingProjectManager extends ProjectManagerAgent {
        protected async executeTask(task: any): Promise<void> {
          if (task.title === 'failing_task') {
            throw new Error('Simulated PM task failure');
          }
          await super.executeTask(task);
        }
      }

      const failingAgent = new FailingProjectManager('failing-pm', context);

      const task = {
        id: 'failing-task-001',
        title: 'failing_task',
        description: 'A task that will fail',
        priority: 'medium' as const,
      };

      // assignTask handles errors internally and doesn't throw
      await failingAgent.assignTask(task);

      const failedTask = await failingAgent.getTaskStatus('failing-task-001');
      expect(failedTask!.status).toBe('failed');
      expect(failedTask!.error).toBe('Simulated PM task failure');
      expect(failingAgent.status).toBe('error');

      await failingAgent.shutdown();
    });
  });

  describe('Integration with Base Agent', () => {
    test('should inherit base agent functionality', async () => {
      await agent.initialize();
      expect(agent.status).toBe('active');

      const health = await agent.healthCheck();
      expect(health.status).toBe('active');
      expect(health.activeTasks).toBe(0);

      await agent.sendMessage('team-member-001', 'Project update available');
      await agent.receiveMessage('stakeholder-001', 'When is the next milestone?');

      expect(agent.hasCapability('task_management')).toBe(true);
      expect(agent.hasCapability('nonexistent_capability')).toBe(false);
    });
  });
});
/**
 * Workflow Orchestrator
 * 
 * High-level orchestrator that integrates workflow engine with agent factory
 * Provides simplified API for creating and managing multi-agent workflows
 */

import { WorkflowEngine } from './WorkflowEngine';
import { AgentFactory } from '../agents/AgentFactory';
import { PROJECT_TEMPLATES, getTemplateById } from '../templates/ProjectTemplates';
import type {
  ProjectWorkflow,
  WorkflowTemplate,
  WorkflowMetrics,
  WorkflowEvent
} from './types';
import type { CreateAgentOptions, AgentTeamConfiguration } from '../agents/AgentFactory';

/**
 * Main orchestrator class for managing multi-agent workflows
 */
export class WorkflowOrchestrator {
  private workflowEngine: WorkflowEngine;
  private agentFactory: AgentFactory;
  private templates: Map<string, WorkflowTemplate> = new Map();

  constructor() {
    this.agentFactory = AgentFactory.getInstance();
    this.workflowEngine = new WorkflowEngine(this.agentFactory);
    this.loadTemplates();
    this.setupEventListeners();
  }

  /**
   * Creates a complete project workflow with agents
   */
  async createProjectWorkflow(
    projectId: string,
    tenantId: string,
    options: {
      name: string;
      description: string;
      template?: string;
      teamStructure: {
        projectManager: boolean;
        frontend: number;
        backend: number;
        designer: number;
        research: number;
        social: number;
        qa: number;
      };
      customConfig?: {
        phases?: string[];
        estimatedDuration?: string;
        priority?: 'low' | 'medium' | 'high';
      };
    }
  ): Promise<{
    workflow: ProjectWorkflow;
    team: any;
    orchestrationId: string;
  }> {
    console.log(`🎼 Creating project workflow for ${projectId} (${options.name})`);

    // 1. Create the agent team first
    const teamConfig: AgentTeamConfiguration = {
      projectId,
      tenantId,
      teamStructure: options.teamStructure,
      sharedResources: {
        workflowEnabled: true,
        projectName: options.name,
        projectDescription: options.description,
      },
    };

    const team = await this.agentFactory.createAgentTeam(teamConfig);
    console.log(`👥 Created agent team with ${Object.keys(team).length} roles`);

    // 2. Create team configuration for workflow
    const teamConfiguration = {
      projectManager: team.projectManager?.id,
      agents: [
        ...(team.projectManager ? [{ type: 'project-manager', agentId: team.projectManager.id }] : []),
        ...team.frontend.map(agent => ({ type: 'frontend', agentId: agent.id })),
        ...team.backend.map(agent => ({ type: 'backend', agentId: agent.id })),
        ...team.designer.map(agent => ({ type: 'designer', agentId: agent.id })),
        ...team.research.map(agent => ({ type: 'research', agentId: agent.id })),
        ...team.social.map(agent => ({ type: 'social', agentId: agent.id })),
        ...team.qa.map(agent => ({ type: 'qa', agentId: agent.id })),
      ],
    };

    // 3. Create the workflow
    const workflow = await this.workflowEngine.createWorkflow(
      projectId,
      tenantId,
      options.name,
      options.description,
      teamConfiguration
    );

    const orchestrationId = `orchestration_${projectId}_${Date.now()}`;

    console.log(`🎯 Created workflow orchestration ${orchestrationId}`);

    return {
      workflow,
      team,
      orchestrationId,
    };
  }

  /**
   * Starts a project workflow
   */
  async startProjectWorkflow(workflowId: string): Promise<void> {
    console.log(`🚀 Starting project workflow ${workflowId}`);
    await this.workflowEngine.startWorkflow(workflowId);
  }

  /**
   * Gets workflow status and metrics
   */
  getWorkflowStatus(workflowId: string): {
    workflow: ProjectWorkflow | undefined;
    metrics: WorkflowMetrics | null;
    recentEvents: WorkflowEvent[];
  } {
    const workflow = this.workflowEngine.getWorkflow(workflowId);
    const metrics = this.workflowEngine.getWorkflowMetrics(workflowId);
    const events = this.workflowEngine.getWorkflowEvents(workflowId);
    const recentEvents = events.slice(-10); // Last 10 events

    return {
      workflow,
      metrics,
      recentEvents,
    };
  }

  /**
   * Gets all workflows for a tenant
   */
  getTenantWorkflows(tenantId: string): ProjectWorkflow[] {
    return this.workflowEngine.getWorkflowsByTenant(tenantId);
  }

  /**
   * Creates a workflow from a template
   */
  async createWorkflowFromTemplate(
    templateId: string,
    projectId: string,
    tenantId: string,
    customizations: {
      name: string;
      description: string;
      teamSize?: {
        frontend?: number;
        backend?: number;
        designer?: number;
        research?: number;
        social?: number;
        qa?: number;
      };
    }
  ): Promise<{
    workflow: ProjectWorkflow;
    team: any;
    orchestrationId: string;
  }> {
    const template = getTemplateById(templateId);
    if (!template) {
      throw new Error(`Template ${templateId} not found`);
    }

    // Convert template to team structure
    const teamStructure = {
      projectManager: true,
      frontend: customizations.teamSize?.frontend || 1,
      backend: customizations.teamSize?.backend || 1,
      designer: customizations.teamSize?.designer || template.requiredAgentTypes.includes('designer') ? 1 : 0,
      research: customizations.teamSize?.research || template.requiredAgentTypes.includes('research') ? 1 : 0,
      social: customizations.teamSize?.social || template.requiredAgentTypes.includes('social') ? 1 : 0,
      qa: customizations.teamSize?.qa || template.requiredAgentTypes.includes('qa') ? 1 : 0,
    };

    return this.createProjectWorkflow(projectId, tenantId, {
      name: customizations.name,
      description: customizations.description,
      template: templateId,
      teamStructure,
    });
  }

  /**
   * Gets available workflow templates
   */
  getWorkflowTemplates(): WorkflowTemplate[] {
    return PROJECT_TEMPLATES;
  }

  /**
   * Pauses a workflow
   */
  async pauseWorkflow(workflowId: string): Promise<void> {
    await this.workflowEngine.pauseWorkflow(workflowId);
    console.log(`⏸️ Paused workflow ${workflowId}`);
  }

  /**
   * Cancels a workflow and cleans up resources
   */
  async cancelWorkflow(workflowId: string, reason: string): Promise<void> {
    const workflow = this.workflowEngine.getWorkflow(workflowId);
    if (!workflow) return;

    // Cancel the workflow
    await this.workflowEngine.cancelWorkflow(workflowId, reason);

    // Clean up agents
    const agentIds = workflow.teamConfiguration.agents.map(a => a.agentId);
    await Promise.all(agentIds.map(id => this.agentFactory.removeAgent(id)));

    console.log(`❌ Cancelled workflow ${workflowId}: ${reason}`);
  }

  /**
   * Gets orchestrator statistics
   */
  getOrchestratorStatistics(): {
    totalWorkflows: number;
    activeWorkflows: number;
    completedWorkflows: number;
    failedWorkflows: number;
    totalAgents: number;
    averageWorkflowDuration: number;
    topPerformingTemplates: string[];
  } {
    const allWorkflows = Array.from(this.workflowEngine['workflows'].values());
    const agentStats = this.agentFactory.getStatistics();

    const activeWorkflows = allWorkflows.filter(w => w.status === 'in-progress').length;
    const completedWorkflows = allWorkflows.filter(w => w.status === 'completed').length;
    const failedWorkflows = allWorkflows.filter(w => w.status === 'failed').length;

    // Calculate average duration for completed workflows
    const completedWithDuration = allWorkflows.filter(w =>
      w.status === 'completed' && w.timeline.actualEndDate
    );

    const averageWorkflowDuration = completedWithDuration.length > 0
      ? completedWithDuration.reduce((sum, w) => {
        const duration = w.timeline.actualEndDate!.getTime() - w.timeline.startDate.getTime();
        return sum + duration;
      }, 0) / completedWithDuration.length / (1000 * 60 * 60 * 24) // days
      : 0;

    return {
      totalWorkflows: allWorkflows.length,
      activeWorkflows,
      completedWorkflows,
      failedWorkflows,
      totalAgents: agentStats.totalAgents,
      averageWorkflowDuration,
      topPerformingTemplates: ['web-application', 'mobile-app', 'api-service'], // Placeholder
    };
  }

  /**
   * Manual task completion (for testing/demo purposes)
   */
  async completeTask(workflowId: string, taskId: string, result: any): Promise<void> {
    await this.workflowEngine.handleTaskCompletion(workflowId, taskId, result);
  }

  /**
   * Manual task failure (for testing/demo purposes)
   */
  async failTask(workflowId: string, taskId: string, error: string): Promise<void> {
    await this.workflowEngine.handleTaskFailure(workflowId, taskId, error);
  }

  // Private methods

  private loadTemplates(): void {
    // Load templates from the centralized template library
    PROJECT_TEMPLATES.forEach(template => {
      this.templates.set(template.id, template);
    });

    console.log(`📋 Loaded ${PROJECT_TEMPLATES.length} workflow templates`);
  }

  private setupEventListeners(): void {
    // Listen to workflow engine events
    this.workflowEngine.on('workflow.created', (data) => {
      console.log(`📊 Workflow created: ${data.workflow.name}`);
    });

    this.workflowEngine.on('workflow.started', (data) => {
      console.log(`🚀 Workflow started: ${data.workflow.name} in phase ${data.workflow.currentPhase}`);
    });

    this.workflowEngine.on('workflow.completed', (data) => {
      console.log(`✅ Workflow completed: ${data.workflow.name} (${data.totalTasks} tasks, ${Math.round(data.duration / 1000 / 60)} minutes)`);
    });

    this.workflowEngine.on('workflow.failed', (data) => {
      console.log(`❌ Workflow failed: ${data.workflow.name} - ${data.reason}`);
    });

    this.workflowEngine.on('phase.started', (data) => {
      console.log(`📋 Phase started: ${data.phase} in workflow ${data.workflow.name}`);
    });

    this.workflowEngine.on('phase.completed', (data) => {
      console.log(`✅ Phase completed: ${data.phase} (${data.tasksCompleted}/${data.tasksCompleted + data.tasksFailed} tasks)`);
    });

    this.workflowEngine.on('task.assigned', (data) => {
      console.log(`📋 Task assigned: ${data.task.title} → ${data.agentType} (${data.agentId})`);
    });

    this.workflowEngine.on('task.completed', (data) => {
      console.log(`✅ Task completed: ${data.task.title} (${Math.round(data.duration / 1000 / 60)} min)`);
    });

    this.workflowEngine.on('task.failed', (data) => {
      if (data.finalFailure) {
        console.log(`❌ Task failed permanently: ${data.task.title} - ${data.error}`);
      } else {
        console.log(`⚠️ Task failed: ${data.task.title} - ${data.error}`);
      }
    });

    this.workflowEngine.on('task.retry', (data) => {
      console.log(`🔄 Task retry: ${data.task.title} (attempt ${data.retryCount})`);
    });
  }
}
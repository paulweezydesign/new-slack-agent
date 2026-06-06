// @ts-nocheck
/**
 * Workflow Orchestration Engine
 * 
 * Core engine for coordinating multi-agent workflows across project phases
 */

import { EventEmitter } from 'events';
import type { 
  ProjectWorkflow, 
  WorkflowTask, 
  WorkflowEvent, 
  WorkflowPhase,
  WorkflowStatus,
  WorkflowMetrics,
  RetryPolicy,
  RollbackOperation,
  WorkflowExecutionContext,
  WorkflowValidationResult,
  WorkflowEventType
} from './types';
import { AgentFactory } from '../agents/AgentFactory';
import type { BaseAgent } from '../agents/BaseAgent';

/**
 * Event-driven workflow orchestration engine
 * Manages the complete lifecycle of multi-agent project workflows
 */
export class WorkflowEngine extends EventEmitter {
  private workflows: Map<string, ProjectWorkflow> = new Map();
  private activeExecutions: Map<string, WorkflowExecutionContext> = new Map();
  private eventHistory: Map<string, WorkflowEvent[]> = new Map();
  private retryPolicies: Map<WorkflowPhase, RetryPolicy> = new Map();
  private agentFactory: AgentFactory;

  constructor(agentFactory: AgentFactory) {
    super();
    this.agentFactory = agentFactory;
    this.initializeRetryPolicies();
    this.setupEventHandlers();
  }

  /**
   * Creates a new project workflow
   */
  async createWorkflow(
    projectId: string,
    tenantId: string,
    name: string,
    description: string,
    teamConfiguration: { projectManager?: string; agents: { type: string; agentId: string }[] }
  ): Promise<ProjectWorkflow> {
    const workflowId = this.generateWorkflowId(projectId);
    
    const workflow: ProjectWorkflow = {
      id: workflowId,
      projectId,
      tenantId,
      name,
      description,
      currentPhase: 'research-discovery',
      status: 'pending',
      phases: this.getDefaultPhases(),
      tasks: [],
      teamConfiguration,
      timeline: {
        startDate: new Date(),
        estimatedEndDate: this.calculateEstimatedEndDate(),
      },
      metadata: {
        createdBy: 'system',
        createdAt: new Date(),
        updatedAt: new Date(),
        version: 1,
      },
    };

    this.workflows.set(workflowId, workflow);
    
    // Emit workflow created event
    await this.emitEvent(workflowId, 'workflow.created', { workflow });
    
    console.log(`🎼 Created workflow ${workflowId} for project ${projectId}`);
    return workflow;
  }

  /**
   * Starts execution of a workflow
   */
  async startWorkflow(workflowId: string): Promise<void> {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    if (workflow.status !== 'pending') {
      throw new Error(`Workflow ${workflowId} is not in pending state`);
    }

    // Validate workflow before starting
    const validation = this.validateWorkflow(workflow);
    if (!validation.isValid) {
      throw new Error(`Workflow validation failed: ${validation.errors.join(', ')}`);
    }

    // Create execution context
    const context: WorkflowExecutionContext = {
      workflowId,
      projectId: workflow.projectId,
      tenantId: workflow.tenantId,
      currentPhase: workflow.currentPhase,
      availableAgents: workflow.teamConfiguration.agents.map(a => a.agentId),
      resourceLimits: {
        maxConcurrentTasks: 10,
        maxAgentsPerPhase: 5,
        timeoutMinutes: 120,
      },
      environment: 'development',
    };

    this.activeExecutions.set(workflowId, context);

    // Update workflow status
    workflow.status = 'in-progress';
    workflow.timeline.startDate = new Date();
    workflow.metadata.updatedAt = new Date();

    // Emit workflow started event
    await this.emitEvent(workflowId, 'workflow.started', { workflow, context });

    // Start the first phase
    await this.startPhase(workflowId, 'research-discovery');

    console.log(`🚀 Started workflow ${workflowId} in phase: ${workflow.currentPhase}`);
  }

  /**
   * Starts a specific workflow phase
   */
  async startPhase(workflowId: string, phase: WorkflowPhase): Promise<void> {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    const phaseDefinition = workflow.phases.find(p => p.phase === phase);
    if (!phaseDefinition) {
      throw new Error(`Phase ${phase} not found in workflow ${workflowId}`);
    }

    // Check if dependencies are met
    const dependenciesMet = await this.checkPhaseDependencies(workflow, phase);
    if (!dependenciesMet) {
      throw new Error(`Dependencies not met for phase ${phase} in workflow ${workflowId}`);
    }

    // Update workflow current phase
    workflow.currentPhase = phase;
    workflow.metadata.updatedAt = new Date();

    // Emit phase started event
    await this.emitEvent(workflowId, 'phase.started', { 
      phase, 
      phaseDefinition,
      workflow 
    });

    // Generate and assign tasks for this phase
    await this.generatePhaseTasks(workflowId, phase);

    console.log(`📋 Started phase ${phase} for workflow ${workflowId}`);
  }

  /**
   * Generates tasks for a specific phase
   */
  async generatePhaseTasks(workflowId: string, phase: WorkflowPhase): Promise<void> {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) return;

    const phaseDefinition = workflow.phases.find(p => p.phase === phase);
    if (!phaseDefinition) return;

    const taskTemplates = this.getTaskTemplatesForPhase(phase);
    
    for (const template of taskTemplates) {
      const task: WorkflowTask = {
        id: this.generateTaskId(workflowId, phase),
        title: template.title,
        description: template.description,
        phase,
        agentType: template.agentType,
        priority: template.priority,
        estimatedHours: template.estimatedHours,
        dependencies: template.dependencies,
        status: 'pending',
        createdAt: new Date(),
        retryCount: 0,
        maxRetries: this.retryPolicies.get(phase)?.maxRetries || 3,
      };

      workflow.tasks.push(task);

      // Emit task created event
      await this.emitEvent(workflowId, 'task.created', { task, phase });
    }

    // Assign tasks to available agents
    await this.assignTasks(workflowId, phase);
  }

  /**
   * Assigns tasks to available agents
   */
  async assignTasks(workflowId: string, phase: WorkflowPhase): Promise<void> {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) return;

    const phaseTasks = workflow.tasks.filter(t => t.phase === phase && t.status === 'pending');
    
    for (const task of phaseTasks) {
      const suitableAgent = await this.findSuitableAgent(workflow, task);
      
      if (suitableAgent) {
        task.assignedAgentId = suitableAgent.id;
        task.status = 'in-progress';
        task.startedAt = new Date();

        // Emit task assigned event
        await this.emitEvent(workflowId, 'task.assigned', { 
          task, 
          agentId: suitableAgent.id,
          agentType: suitableAgent.type 
        });

        // Actually assign the task to the agent
        try {
          await suitableAgent.assignTask({
            id: task.id,
            title: task.title,
            description: task.description,
            priority: task.priority,
          });

          // Emit task started event
          await this.emitEvent(workflowId, 'task.started', { task, agentId: suitableAgent.id });

          console.log(`📋 Assigned task ${task.id} to agent ${suitableAgent.id} (${suitableAgent.type})`);
          
        } catch (error) {
          console.error(`❌ Failed to assign task ${task.id} to agent ${suitableAgent.id}:`, error);
          task.status = 'failed';
          task.error = error instanceof Error ? error.message : 'Unknown error';
          
          // Emit task failed event
          await this.emitEvent(workflowId, 'task.failed', { 
            task, 
            error: task.error,
            agentId: suitableAgent.id 
          });
        }
      } else {
        console.warn(`⚠️ No suitable agent found for task ${task.id} (requires: ${task.agentType})`);
      }
    }
  }

  /**
   * Finds a suitable agent for a task
   */
  async findSuitableAgent(workflow: ProjectWorkflow, task: WorkflowTask): Promise<BaseAgent | null> {
    const availableAgents = workflow.teamConfiguration.agents
      .filter(a => !task.agentType || a.type === task.agentType)
      .map(a => this.agentFactory.getAgent(a.agentId))
      .filter(agent => agent && agent.status === 'active');

    // Simple assignment - could be enhanced with load balancing
    return availableAgents[0] || null;
  }

  /**
   * Handles task completion
   */
  async handleTaskCompletion(workflowId: string, taskId: string, result: any): Promise<void> {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) return;

    const task = workflow.tasks.find(t => t.id === taskId);
    if (!task) return;

    task.status = 'completed';
    task.completedAt = new Date();
    task.result = result;

    // Emit task completed event
    await this.emitEvent(workflowId, 'task.completed', { 
      task, 
      result,
      duration: task.completedAt.getTime() - (task.startedAt?.getTime() || 0)
    });

    console.log(`✅ Task ${taskId} completed in workflow ${workflowId}`);

    // Check if phase is complete
    await this.checkPhaseCompletion(workflowId, task.phase);
  }

  /**
   * Handles task failure with retry logic
   */
  async handleTaskFailure(workflowId: string, taskId: string, error: string): Promise<void> {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) return;

    const task = workflow.tasks.find(t => t.id === taskId);
    if (!task) return;

    task.retryCount++;
    task.error = error;

    // Check if we should retry
    if (task.retryCount < task.maxRetries) {
      const retryPolicy = this.retryPolicies.get(task.phase);
      if (retryPolicy) {
        const delay = this.calculateRetryDelay(retryPolicy, task.retryCount);
        
        // Emit retry event
        await this.emitEvent(workflowId, 'task.retry', { 
          task, 
          retryCount: task.retryCount,
          delay 
        });

        // Schedule retry
        setTimeout(async () => {
          task.status = 'pending';
          task.error = undefined;
          await this.assignTasks(workflowId, task.phase);
        }, delay);

        console.log(`🔄 Retrying task ${taskId} (attempt ${task.retryCount}/${task.maxRetries}) in ${delay}ms`);
        return;
      }
    }

    // Max retries reached - mark as failed
    task.status = 'failed';
    
    // Emit task failed event
    await this.emitEvent(workflowId, 'task.failed', { 
      task, 
      error,
      finalFailure: true 
    });

    console.log(`❌ Task ${taskId} failed permanently in workflow ${workflowId}: ${error}`);

    // Check if this failure should trigger workflow failure or rollback
    await this.handleCriticalFailure(workflowId, task);
  }

  /**
   * Checks if a phase is complete
   */
  async checkPhaseCompletion(workflowId: string, phase: WorkflowPhase): Promise<void> {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) return;

    const phaseTasks = workflow.tasks.filter(t => t.phase === phase);
    const completedTasks = phaseTasks.filter(t => t.status === 'completed');
    const failedTasks = phaseTasks.filter(t => t.status === 'failed');

    // Check if all tasks are done (completed or failed)
    const allTasksDone = phaseTasks.length > 0 && 
      (completedTasks.length + failedTasks.length) === phaseTasks.length;

    if (allTasksDone) {
      // Check if phase succeeded (most tasks completed)
      const successRate = completedTasks.length / phaseTasks.length;
      
      if (successRate >= 0.8) { // 80% success rate required
        // Phase completed successfully
        await this.emitEvent(workflowId, 'phase.completed', { 
          phase, 
          tasksCompleted: completedTasks.length,
          tasksFailed: failedTasks.length,
          successRate 
        });

        console.log(`✅ Phase ${phase} completed for workflow ${workflowId} (${completedTasks.length}/${phaseTasks.length} tasks)`);

        // Move to next phase
        await this.moveToNextPhase(workflowId, phase);
        
      } else {
        // Phase failed
        await this.emitEvent(workflowId, 'phase.failed', { 
          phase, 
          tasksCompleted: completedTasks.length,
          tasksFailed: failedTasks.length,
          successRate 
        });

        console.log(`❌ Phase ${phase} failed for workflow ${workflowId} (only ${Math.round(successRate * 100)}% success rate)`);

        // Initiate rollback
        await this.initiateRollback(workflowId, `Phase ${phase} failed with ${Math.round(successRate * 100)}% success rate`);
      }
    }
  }

  /**
   * Moves workflow to the next phase
   */
  async moveToNextPhase(workflowId: string, currentPhase: WorkflowPhase): Promise<void> {
    const phaseOrder: WorkflowPhase[] = [
      'research-discovery',
      'design', 
      'development',
      'integration-testing',
      'launch'
    ];

    const currentIndex = phaseOrder.indexOf(currentPhase);
    const nextPhase = phaseOrder[currentIndex + 1];

    if (nextPhase) {
      await this.startPhase(workflowId, nextPhase);
    } else {
      // Workflow complete
      await this.completeWorkflow(workflowId);
    }
  }

  /**
   * Completes a workflow
   */
  async completeWorkflow(workflowId: string): Promise<void> {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) return;

    workflow.status = 'completed';
    workflow.timeline.actualEndDate = new Date();
    workflow.metadata.updatedAt = new Date();

    // Emit workflow completed event
    await this.emitEvent(workflowId, 'workflow.completed', { 
      workflow,
      duration: workflow.timeline.actualEndDate.getTime() - workflow.timeline.startDate.getTime(),
      totalTasks: workflow.tasks.length,
      completedTasks: workflow.tasks.filter(t => t.status === 'completed').length
    });

    // Clean up execution context
    this.activeExecutions.delete(workflowId);

    console.log(`🎉 Workflow ${workflowId} completed successfully!`);
  }

  /**
   * Gets workflow metrics
   */
  getWorkflowMetrics(workflowId: string): WorkflowMetrics | null {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) return null;

    const totalTasks = workflow.tasks.length;
    const completedTasks = workflow.tasks.filter(t => t.status === 'completed').length;
    const failedTasks = workflow.tasks.filter(t => t.status === 'failed').length;
    const currentPhaseTasks = workflow.tasks.filter(t => t.phase === workflow.currentPhase);
    const currentPhaseCompleted = currentPhaseTasks.filter(t => t.status === 'completed').length;

    const durations = workflow.tasks
      .filter(t => t.status === 'completed' && t.startedAt && t.completedAt)
      .map(t => (t.completedAt!.getTime() - t.startedAt!.getTime()) / 1000 / 60); // minutes

    const averageTaskDuration = durations.length > 0 
      ? durations.reduce((sum, duration) => sum + duration, 0) / durations.length 
      : 0;

    return {
      workflowId,
      projectId: workflow.projectId,
      tenantId: workflow.tenantId,
      totalTasks,
      completedTasks,
      failedTasks,
      averageTaskDuration,
      currentPhaseProgress: currentPhaseTasks.length > 0 ? currentPhaseCompleted / currentPhaseTasks.length : 0,
      overallProgress: totalTasks > 0 ? completedTasks / totalTasks : 0,
      estimatedCompletion: workflow.timeline.estimatedEndDate,
      isOnTrack: new Date() <= workflow.timeline.estimatedEndDate,
      blockedTasks: workflow.tasks.filter(t => t.status === 'failed').length,
      activeAgents: workflow.teamConfiguration.agents.length,
    };
  }

  // Private helper methods

  private generateWorkflowId(projectId: string): string {
    return `workflow_${projectId}_${Date.now()}`;
  }

  private generateTaskId(workflowId: string, phase: WorkflowPhase): string {
    return `task_${workflowId}_${phase}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private calculateEstimatedEndDate(): Date {
    // Default to 30 days from now
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 30);
    return endDate;
  }

  private getDefaultPhases(): any[] {
    // This would typically come from a configuration file or database
    return [
      {
        phase: 'research-discovery',
        name: 'Research & Discovery',
        description: 'Understand requirements and market conditions',
        requiredAgentTypes: ['research', 'project-manager'],
        estimatedDuration: '3-5 days',
        deliverables: ['Requirements document', 'Market analysis', 'Technical feasibility'],
        successCriteria: ['Complete requirements gathering', 'Stakeholder approval'],
        dependencies: []
      },
      {
        phase: 'design',
        name: 'Design',
        description: 'Create system architecture and UI/UX designs',
        requiredAgentTypes: ['designer', 'project-manager'],
        estimatedDuration: '5-7 days',
        deliverables: ['System architecture', 'UI mockups', 'Database schema'],
        successCriteria: ['Design approval', 'Technical review complete'],
        dependencies: ['research-discovery']
      },
      {
        phase: 'development',
        name: 'Development',
        description: 'Implement the solution',
        requiredAgentTypes: ['frontend', 'backend', 'project-manager'],
        estimatedDuration: '10-15 days',
        deliverables: ['Working software', 'Unit tests', 'Documentation'],
        successCriteria: ['All features implemented', 'Tests passing'],
        dependencies: ['design']
      },
      {
        phase: 'integration-testing',
        name: 'Integration & Testing',
        description: 'Test and integrate all components',
        requiredAgentTypes: ['frontend', 'backend', 'project-manager'],
        estimatedDuration: '3-5 days',
        deliverables: ['Integration tests', 'Performance tests', 'Bug fixes'],
        successCriteria: ['All tests passing', 'Performance targets met'],
        dependencies: ['development']
      },
      {
        phase: 'launch',
        name: 'Launch',
        description: 'Deploy and launch the solution',
        requiredAgentTypes: ['project-manager', 'social'],
        estimatedDuration: '2-3 days',
        deliverables: ['Production deployment', 'Marketing campaign', 'User documentation'],
        successCriteria: ['Successful deployment', 'User adoption'],
        dependencies: ['integration-testing']
      }
    ];
  }

  private getTaskTemplatesForPhase(phase: WorkflowPhase): any[] {
    const templates = {
      'research-discovery': [
        {
          title: 'Conduct Market Research',
          description: 'Analyze market conditions and competitive landscape',
          agentType: 'research',
          priority: 'high' as const,
          estimatedHours: 8,
          dependencies: []
        },
        {
          title: 'Gather Requirements',
          description: 'Collect and document project requirements',
          agentType: 'project-manager',
          priority: 'high' as const,
          estimatedHours: 6,
          dependencies: []
        }
      ],
      'design': [
        {
          title: 'Create UI Mockups',
          description: 'Design user interface mockups and prototypes',
          agentType: 'designer',
          priority: 'high' as const,
          estimatedHours: 12,
          dependencies: []
        },
        {
          title: 'Review Design',
          description: 'Review and approve design deliverables',
          agentType: 'project-manager',
          priority: 'medium' as const,
          estimatedHours: 4,
          dependencies: []
        }
      ],
      'development': [
        {
          title: 'Implement Frontend',
          description: 'Build frontend components and user interface',
          agentType: 'frontend',
          priority: 'high' as const,
          estimatedHours: 24,
          dependencies: []
        },
        {
          title: 'Implement Backend',
          description: 'Build backend APIs and business logic',
          agentType: 'backend',
          priority: 'high' as const,
          estimatedHours: 20,
          dependencies: []
        }
      ],
      'integration-testing': [
        {
          title: 'Integration Testing',
          description: 'Test integration between frontend and backend',
          agentType: 'frontend',
          priority: 'high' as const,
          estimatedHours: 8,
          dependencies: []
        },
        {
          title: 'Performance Testing',
          description: 'Test system performance and optimization',
          agentType: 'backend',
          priority: 'medium' as const,
          estimatedHours: 6,
          dependencies: []
        }
      ],
      'launch': [
        {
          title: 'Deploy to Production',
          description: 'Deploy application to production environment',
          agentType: 'project-manager',
          priority: 'critical' as const,
          estimatedHours: 4,
          dependencies: []
        },
        {
          title: 'Launch Marketing Campaign',
          description: 'Execute marketing and social media campaign',
          agentType: 'social',
          priority: 'high' as const,
          estimatedHours: 6,
          dependencies: []
        }
      ]
    };

    return templates[phase] || [];
  }

  private validateWorkflow(workflow: ProjectWorkflow): WorkflowValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const suggestions: string[] = [];

    // Check required fields
    if (!workflow.projectId) errors.push('Project ID is required');
    if (!workflow.tenantId) errors.push('Tenant ID is required');
    if (!workflow.teamConfiguration.agents.length) errors.push('At least one agent is required');

    // Check team configuration
    const requiredTypes = ['project-manager'];
    for (const type of requiredTypes) {
      const hasType = workflow.teamConfiguration.agents.some(a => a.type === type) ||
                      (type === 'project-manager' && workflow.teamConfiguration.projectManager);
      if (!hasType) {
        warnings.push(`Recommended agent type missing: ${type}`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions
    };
  }

  private async checkPhaseDependencies(workflow: ProjectWorkflow, phase: WorkflowPhase): Promise<boolean> {
    const phaseDefinition = workflow.phases.find(p => p.phase === phase);
    const dependencies = phaseDefinition?.dependencies ?? [];

    if (!phaseDefinition || dependencies.length === 0) {
      return true; // No dependencies
    }

    // Check if all dependency phases are completed
    for (const depPhase of dependencies) {
      const depTasks = workflow.tasks.filter(t => t.phase === depPhase);
      const completedDepTasks = depTasks.filter(t => t.status === 'completed');
      
      if (depTasks.length === 0 || completedDepTasks.length / depTasks.length < 0.8) {
        return false; // Dependency not met
      }
    }

    return true;
  }

  private initializeRetryPolicies(): void {
    const defaultPolicy: RetryPolicy = {
      maxRetries: 3,
      backoffMultiplier: 2,
      initialDelay: 1000,
      maxDelay: 30000,
      retryableErrors: ['timeout', 'network', 'temporary']
    };

    // Set policies for each phase
    const phases: WorkflowPhase[] = ['research-discovery', 'design', 'development', 'integration-testing', 'launch'];
    phases.forEach(phase => {
      this.retryPolicies.set(phase, { ...defaultPolicy });
    });
  }

  private calculateRetryDelay(policy: RetryPolicy, retryCount: number): number {
    const delay = policy.initialDelay * Math.pow(policy.backoffMultiplier, retryCount - 1);
    return Math.min(delay, policy.maxDelay);
  }

  private async handleCriticalFailure(workflowId: string, task: WorkflowTask): Promise<void> {
    if (task.priority === 'critical') {
      await this.initiateRollback(workflowId, `Critical task ${task.id} failed: ${task.error}`);
    }
  }

  private async initiateRollback(workflowId: string, reason: string): Promise<void> {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) return;

    workflow.status = 'rolling-back';
    
    await this.emitEvent(workflowId, 'rollback.initiated', { 
      workflowId, 
      reason,
      currentPhase: workflow.currentPhase 
    });

    console.log(`🔄 Initiating rollback for workflow ${workflowId}: ${reason}`);
    
    // Implementation would handle compensation logic here
    // For now, just mark as failed
    setTimeout(async () => {
      workflow.status = 'failed';
      await this.emitEvent(workflowId, 'workflow.failed', { workflow, reason });
    }, 1000);
  }

  private setupEventHandlers(): void {
    // Note: Removed recursive event handlers that were causing stack overflow
    // Task completion and failure handling is now done directly in the orchestrator
    // without re-triggering through events to prevent infinite loops
  }

  private async emitEvent(workflowId: string, type: WorkflowEventType, payload: any): Promise<void> {
    const event: WorkflowEvent = {
      id: `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      workflowId,
      type,
      timestamp: new Date(),
      payload,
      agentId: payload.agentId,
      phase: payload.phase,
      taskId: payload.task?.id
    };

    // Store event in history
    if (!this.eventHistory.has(workflowId)) {
      this.eventHistory.set(workflowId, []);
    }
    this.eventHistory.get(workflowId)!.push(event);

    // Emit the event
    this.emit(type, { workflowId, ...payload });
    this.emit('workflow.event', event);
  }

  // Public API methods

  /**
   * Gets a workflow by ID
   */
  getWorkflow(workflowId: string): ProjectWorkflow | undefined {
    return this.workflows.get(workflowId);
  }

  /**
   * Gets all workflows for a tenant
   */
  getWorkflowsByTenant(tenantId: string): ProjectWorkflow[] {
    return Array.from(this.workflows.values()).filter(w => w.tenantId === tenantId);
  }

  /**
   * Gets workflow event history
   */
  getWorkflowEvents(workflowId: string): WorkflowEvent[] {
    return this.eventHistory.get(workflowId) || [];
  }

  /**
   * Pauses a workflow
   */
  async pauseWorkflow(workflowId: string): Promise<void> {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) return;

    workflow.status = 'cancelled'; // Using cancelled as paused
    await this.emitEvent(workflowId, 'workflow.paused', { workflow });
  }

  /**
   * Cancels a workflow
   */
  async cancelWorkflow(workflowId: string, reason: string): Promise<void> {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) return;

    workflow.status = 'cancelled';
    await this.emitEvent(workflowId, 'workflow.cancelled', { workflow, reason });
    
    this.activeExecutions.delete(workflowId);
  }
}

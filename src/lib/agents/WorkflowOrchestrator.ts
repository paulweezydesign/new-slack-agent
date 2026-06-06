// @ts-nocheck
import { EventEmitter } from 'events';
import { agentCommunication, MessageType, MessagePriority, type AgentMessage } from './AgentCommunication';
import type { BaseAgent } from './BaseAgent';
import type { AgentType } from '@/types/agent';

export interface WorkflowTask {
  id: string;
  title: string;
  description: string;
  type: AgentType;
  dependencies: string[]; // Task IDs that must complete before this task
  assignedAgent?: string;
  status: WorkflowTaskStatus;
  priority: TaskPriority;
  estimatedDuration?: number; // in minutes
  actualDuration?: number;
  startTime?: Date;
  endTime?: Date;
  result?: any;
  error?: string;
  retry?: {
    count: number;
    maxRetries: number;
    backoffMs: number;
  };
  metadata?: Record<string, any>;
}

export enum WorkflowTaskStatus {
  PENDING = 'pending',
  WAITING_FOR_DEPENDENCIES = 'waiting_for_dependencies',
  READY = 'ready',
  ASSIGNED = 'assigned',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
  RETRY = 'retry'
}

export enum TaskPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export interface WorkflowDefinition {
  id: string;
  name: string;
  description: string;
  tasks: WorkflowTask[];
  collaborationRules: CollaborationRule[];
  timeout?: number; // in minutes
  maxRetries?: number;
  parallelism?: number; // max parallel tasks
  metadata?: Record<string, any>;
}

export interface CollaborationRule {
  id: string;
  name: string;
  condition: string; // JavaScript expression
  action: CollaborationAction;
  priority: number;
}

export enum CollaborationAction {
  REQUIRE_APPROVAL = 'require_approval',
  DELEGATE_TO_SPECIALIST = 'delegate_to_specialist',
  MERGE_OUTPUTS = 'merge_outputs',
  ESCALATE_TO_MANAGER = 'escalate_to_manager',
  PARALLEL_EXECUTION = 'parallel_execution',
  SEQUENTIAL_EXECUTION = 'sequential_execution',
  CONDITIONAL_BRANCH = 'conditional_branch',
  RETRY_WITH_DIFFERENT_AGENT = 'retry_with_different_agent'
}

export interface WorkflowInstance {
  id: string;
  definitionId: string;
  tenantId: string;
  projectId?: string;
  status: WorkflowStatus;
  startTime: Date;
  endTime?: Date;
  duration?: number;
  progress: number; // 0-100
  tasks: Map<string, WorkflowTask>;
  assignedAgents: Set<string>;
  collaborationEvents: CollaborationEvent[];
  metadata?: Record<string, any>;
}

export enum WorkflowStatus {
  CREATED = 'created',
  RUNNING = 'running',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled'
}

export interface CollaborationEvent {
  id: string;
  type: string;
  workflowId: string;
  taskId?: string;
  agentId?: string;
  timestamp: Date;
  data: any;
  metadata?: Record<string, any>;
}

export interface AgentAllocation {
  agentId: string;
  type: AgentType;
  currentTasks: Set<string>;
  capacity: number;
  utilization: number;
  performance: {
    averageTaskDuration: number;
    successRate: number;
    collaborationScore: number;
  };
}

export class MultiAgentWorkflowOrchestrator extends EventEmitter {
  private static instance: MultiAgentWorkflowOrchestrator;
  private workflows: Map<string, WorkflowInstance> = new Map();
  private definitions: Map<string, WorkflowDefinition> = new Map();
  private agents: Map<string, BaseAgent> = new Map();
  private agentAllocations: Map<string, AgentAllocation> = new Map();
  private collaborationQueue: CollaborationEvent[] = [];
  private maxConcurrentWorkflows = 100;
  private taskScheduler: NodeJS.Timeout;

  private constructor() {
    super();
    this.setupMessageHandling();
    this.startTaskScheduler();
  }

  static getInstance(): MultiAgentWorkflowOrchestrator {
    if (!MultiAgentWorkflowOrchestrator.instance) {
      MultiAgentWorkflowOrchestrator.instance = new MultiAgentWorkflowOrchestrator();
    }
    return MultiAgentWorkflowOrchestrator.instance;
  }

  /**
   * Register a workflow definition
   */
  registerWorkflowDefinition(definition: WorkflowDefinition): void {
    this.definitions.set(definition.id, definition);
    this.emit('workflow_definition_registered', definition);
  }

  /**
   * Register an agent with the orchestrator
   */
  registerAgent(agent: BaseAgent): void {
    this.agents.set(agent.id, agent);
    this.agentAllocations.set(agent.id, {
      agentId: agent.id,
      type: agent.type,
      currentTasks: new Set(),
      capacity: this.getAgentCapacity(agent.type),
      utilization: 0,
      performance: {
        averageTaskDuration: 0,
        successRate: 1.0,
        collaborationScore: 1.0
      }
    });

    // Subscribe agent to workflow messages
    agentCommunication.subscribe({
      agentId: agent.id,
      messageTypes: [
        MessageType.TASK_ASSIGNMENT,
        MessageType.COLLABORATION_REQUEST,
        MessageType.WORKFLOW_EVENT
      ],
      callback: async (message) => {
        await this.handleAgentMessage(agent.id, message);
      }
    });

    this.emit('agent_registered', agent);
  }

  /**
   * Start a workflow instance
   */
  async startWorkflow(
    definitionId: string,
    tenantId: string,
    projectId?: string,
    metadata?: Record<string, any>
  ): Promise<string> {
    const definition = this.definitions.get(definitionId);
    if (!definition) {
      throw new Error(`Workflow definition ${definitionId} not found`);
    }

    if (this.workflows.size >= this.maxConcurrentWorkflows) {
      throw new Error('Maximum concurrent workflows reached');
    }

    const instanceId = this.generateWorkflowId();
    const instance: WorkflowInstance = {
      id: instanceId,
      definitionId,
      tenantId,
      projectId,
      status: WorkflowStatus.CREATED,
      startTime: new Date(),
      progress: 0,
      tasks: new Map(),
      assignedAgents: new Set(),
      collaborationEvents: [],
      metadata
    };

    // Initialize tasks
    for (const taskDef of definition.tasks) {
      const task: WorkflowTask = {
        ...taskDef,
        status: WorkflowTaskStatus.PENDING,
        id: `${instanceId}_${taskDef.id}`,
        retry: {
          count: 0,
          maxRetries: definition.maxRetries || 3,
          backoffMs: 1000
        }
      };
      instance.tasks.set(task.id, task);
    }

    this.workflows.set(instanceId, instance);
    this.emit('workflow_started', instance);

    // Start execution
    await this.processWorkflow(instanceId);

    return instanceId;
  }

  /**
   * Process a workflow instance
   */
  private async processWorkflow(instanceId: string): Promise<void> {
    const instance = this.workflows.get(instanceId);
    if (!instance) return;

    instance.status = WorkflowStatus.RUNNING;
    this.emit('workflow_running', instance);

    try {
      while (instance.status === WorkflowStatus.RUNNING) {
        const readyTasks = this.getReadyTasks(instance);
        if (readyTasks.length === 0) {
          if (this.isWorkflowComplete(instance)) {
            await this.completeWorkflow(instance);
            break;
          }
          
          // Wait a bit before checking again
          await new Promise(resolve => setTimeout(resolve, 1000));
          continue;
        }

        // Process ready tasks
        await this.processTasks(instance, readyTasks);
        
        // Update progress
        this.updateWorkflowProgress(instance);
        
        // Check for collaboration events
        await this.processCollaborationEvents(instance);
      }
    } catch (error) {
      instance.status = WorkflowStatus.FAILED;
      this.emit('workflow_failed', { instance, error });
    }
  }

  /**
   * Get tasks that are ready to execute
   */
  private getReadyTasks(instance: WorkflowInstance): WorkflowTask[] {
    const tasks = Array.from(instance.tasks.values());
    return tasks.filter(task => {
      if (task.status !== WorkflowTaskStatus.PENDING) return false;
      
      // Check dependencies
      const dependenciesComplete = task.dependencies.every(depId => {
        const depTask = instance.tasks.get(`${instance.id}_${depId}`);
        return depTask && depTask.status === WorkflowTaskStatus.COMPLETED;
      });
      
      if (!dependenciesComplete) {
        task.status = WorkflowTaskStatus.WAITING_FOR_DEPENDENCIES;
        return false;
      }
      
      task.status = WorkflowTaskStatus.READY;
      return true;
    });
  }

  /**
   * Process ready tasks by assigning them to agents
   */
  private async processTasks(instance: WorkflowInstance, tasks: WorkflowTask[]): Promise<void> {
    const definition = this.definitions.get(instance.definitionId);
    if (!definition) return;

    const maxParallel = definition.parallelism || 5;
    const currentRunningTasks = Array.from(instance.tasks.values())
      .filter(task => task.status === WorkflowTaskStatus.IN_PROGRESS).length;

    const availableSlots = maxParallel - currentRunningTasks;
    const tasksToProcess = tasks.slice(0, availableSlots);

    for (const task of tasksToProcess) {
      const agent = await this.assignTaskToAgent(instance, task);
      if (agent) {
        await this.executeTaskWithAgent(instance, task, agent);
      }
    }
  }

  /**
   * Assign a task to the best available agent
   */
  private async assignTaskToAgent(
    instance: WorkflowInstance, 
    task: WorkflowTask
  ): Promise<BaseAgent | null> {
    const availableAgents = this.getAvailableAgents(task.type, instance.tenantId);
    
    if (availableAgents.length === 0) {
      // No available agents, try to find any agent of the required type
      const allAgents = Array.from(this.agents.values())
        .filter(agent => agent.type === task.type);
      
      if (allAgents.length === 0) {
        this.emit('task_assignment_failed', { task, reason: 'No agents of required type' });
        return null;
      }
      
      // Wait for an agent to become available
      return new Promise((resolve) => {
        const checkInterval = setInterval(() => {
          const nowAvailable = this.getAvailableAgents(task.type, instance.tenantId);
          if (nowAvailable.length > 0) {
            clearInterval(checkInterval);
            resolve(nowAvailable[0]);
          }
        }, 1000);
      });
    }

    // Choose the best agent based on performance and current load
    const bestAgent = this.selectBestAgent(availableAgents, task);
    
    task.assignedAgent = bestAgent.id;
    task.status = WorkflowTaskStatus.ASSIGNED;
    instance.assignedAgents.add(bestAgent.id);
    
    // Update agent allocation
    const allocation = this.agentAllocations.get(bestAgent.id);
    if (allocation) {
      allocation.currentTasks.add(task.id);
      allocation.utilization = allocation.currentTasks.size / allocation.capacity;
    }

    this.emit('task_assigned', { task, agent: bestAgent });
    return bestAgent;
  }

  /**
   * Execute a task with the assigned agent
   */
  private async executeTaskWithAgent(
    instance: WorkflowInstance,
    task: WorkflowTask,
    agent: BaseAgent
  ): Promise<void> {
    task.status = WorkflowTaskStatus.IN_PROGRESS;
    task.startTime = new Date();
    
    try {
      // Send task assignment message
      await agentCommunication.sendMessage({
        from: 'workflow_orchestrator',
        to: agent.id,
        type: MessageType.TASK_ASSIGNMENT,
        content: JSON.stringify({
          taskId: task.id,
          title: task.title,
          description: task.description,
          priority: task.priority,
          metadata: task.metadata
        }),
        priority: this.getMessagePriority(task.priority),
        correlationId: instance.id
      });

      this.emit('task_started', { task, agent });

    } catch (error) {
      task.status = WorkflowTaskStatus.FAILED;
      task.error = error instanceof Error ? error.message : 'Unknown error';
      this.emit('task_failed', { task, agent, error });
    }
  }

  /**
   * Handle task completion
   */
  private async handleTaskCompletion(
    instanceId: string,
    taskId: string,
    result: any,
    agentId: string
  ): Promise<void> {
    const instance = this.workflows.get(instanceId);
    if (!instance) return;

    const task = instance.tasks.get(taskId);
    if (!task) return;

    task.status = WorkflowTaskStatus.COMPLETED;
    task.endTime = new Date();
    task.result = result;
    
    if (task.startTime) {
      task.actualDuration = (task.endTime.getTime() - task.startTime.getTime()) / 1000 / 60;
    }

    // Update agent allocation
    const allocation = this.agentAllocations.get(agentId);
    if (allocation) {
      allocation.currentTasks.delete(taskId);
      allocation.utilization = allocation.currentTasks.size / allocation.capacity;
      
      // Update performance metrics
      if (task.actualDuration) {
        allocation.performance.averageTaskDuration = 
          (allocation.performance.averageTaskDuration + task.actualDuration) / 2;
      }
    }

    this.emit('task_completed', { task, result, agentId });
    
    // Check if this enables new tasks
    await this.processWorkflow(instanceId);
  }

  /**
   * Handle task failure
   */
  private async handleTaskFailure(
    instanceId: string,
    taskId: string,
    error: string,
    agentId: string
  ): Promise<void> {
    const instance = this.workflows.get(instanceId);
    if (!instance) return;

    const task = instance.tasks.get(taskId);
    if (!task || !task.retry) return;

    task.retry.count++;
    
    if (task.retry.count < task.retry.maxRetries) {
      // Retry the task
      task.status = WorkflowTaskStatus.RETRY;
      task.assignedAgent = undefined;
      
      // Update agent allocation
      const allocation = this.agentAllocations.get(agentId);
      if (allocation) {
        allocation.currentTasks.delete(taskId);
        allocation.utilization = allocation.currentTasks.size / allocation.capacity;
        allocation.performance.successRate *= 0.95; // Decrease success rate
      }

      // Schedule retry with backoff
      setTimeout(async () => {
        task.status = WorkflowTaskStatus.PENDING;
        await this.processWorkflow(instanceId);
      }, task.retry.backoffMs * task.retry.count);

      this.emit('task_retrying', { task, error, agentId });
    } else {
      // Max retries reached, mark as failed
      task.status = WorkflowTaskStatus.FAILED;
      task.error = error;
      
      this.emit('task_failed', { task, error, agentId });
      
      // Check if workflow should fail
      if (task.priority === TaskPriority.CRITICAL) {
        instance.status = WorkflowStatus.FAILED;
        this.emit('workflow_failed', { instance, error: `Critical task failed: ${taskId}` });
      }
    }
  }

  /**
   * Get available agents for a specific type
   */
  private getAvailableAgents(type: AgentType, tenantId: string): BaseAgent[] {
    return Array.from(this.agents.values()).filter(agent => {
      if (agent.type !== type) return false;
      if (agent.context.tenantId !== tenantId) return false;
      if (agent.status !== 'active' && agent.status !== 'idle') return false;
      
      const allocation = this.agentAllocations.get(agent.id);
      if (!allocation) return false;
      
      return allocation.currentTasks.size < allocation.capacity;
    });
  }

  /**
   * Select the best agent for a task
   */
  private selectBestAgent(agents: BaseAgent[], task: WorkflowTask): BaseAgent {
    return agents.reduce((best, current) => {
      const bestAllocation = this.agentAllocations.get(best.id)!;
      const currentAllocation = this.agentAllocations.get(current.id)!;
      
      // Calculate score based on utilization and performance
      const bestScore = (1 - bestAllocation.utilization) * bestAllocation.performance.successRate;
      const currentScore = (1 - currentAllocation.utilization) * currentAllocation.performance.successRate;
      
      return currentScore > bestScore ? current : best;
    });
  }

  /**
   * Check if workflow is complete
   */
  private isWorkflowComplete(instance: WorkflowInstance): boolean {
    const tasks = Array.from(instance.tasks.values());
    return tasks.every(task => 
      task.status === WorkflowTaskStatus.COMPLETED || 
      task.status === WorkflowTaskStatus.FAILED
    );
  }

  /**
   * Complete a workflow
   */
  private async completeWorkflow(instance: WorkflowInstance): Promise<void> {
    instance.status = WorkflowStatus.COMPLETED;
    instance.endTime = new Date();
    instance.duration = instance.endTime.getTime() - instance.startTime.getTime();
    instance.progress = 100;
    
    this.emit('workflow_completed', instance);
  }

  /**
   * Update workflow progress
   */
  private updateWorkflowProgress(instance: WorkflowInstance): void {
    const tasks = Array.from(instance.tasks.values());
    const completedTasks = tasks.filter(task => task.status === WorkflowTaskStatus.COMPLETED);
    instance.progress = Math.round((completedTasks.length / tasks.length) * 100);
    
    this.emit('workflow_progress', { instance, progress: instance.progress });
  }

  /**
   * Process collaboration events
   */
  private async processCollaborationEvents(instance: WorkflowInstance): Promise<void> {
    const definition = this.definitions.get(instance.definitionId);
    if (!definition) return;

    // Process collaboration rules
    for (const rule of definition.collaborationRules) {
      await this.evaluateCollaborationRule(instance, rule);
    }
  }

  /**
   * Evaluate a collaboration rule
   */
  private async evaluateCollaborationRule(
    instance: WorkflowInstance,
    rule: CollaborationRule
  ): Promise<void> {
    try {
      // Simple condition evaluation (in production, use a proper expression engine)
      const context = {
        instance,
        tasks: Array.from(instance.tasks.values()),
        agents: Array.from(instance.assignedAgents)
      };
      
      const shouldApply = this.evaluateCondition(rule.condition, context);
      
      if (shouldApply) {
        await this.executeCollaborationAction(instance, rule);
      }
    } catch (error) {
      console.error(`Error evaluating collaboration rule ${rule.id}:`, error);
    }
  }

  /**
   * Execute a collaboration action
   */
  private async executeCollaborationAction(
    instance: WorkflowInstance,
    rule: CollaborationRule
  ): Promise<void> {
    const event: CollaborationEvent = {
      id: this.generateEventId(),
      type: rule.action,
      workflowId: instance.id,
      timestamp: new Date(),
      data: { rule }
    };

    instance.collaborationEvents.push(event);
    this.emit('collaboration_event', event);

    switch (rule.action) {
      case CollaborationAction.REQUIRE_APPROVAL:
        await this.requestApproval(instance, rule);
        break;
      case CollaborationAction.DELEGATE_TO_SPECIALIST:
        await this.delegateToSpecialist(instance, rule);
        break;
      case CollaborationAction.ESCALATE_TO_MANAGER:
        await this.escalateToManager(instance, rule);
        break;
      // Add more collaboration actions as needed
    }
  }

  /**
   * Request approval for workflow continuation
   */
  private async requestApproval(instance: WorkflowInstance, rule: CollaborationRule): Promise<void> {
    // Find project manager or senior agent
    const managers = Array.from(this.agents.values())
      .filter(agent => agent.type === 'project-manager' && agent.context.tenantId === instance.tenantId);

    if (managers.length > 0) {
      await agentCommunication.sendMessage({
        from: 'workflow_orchestrator',
        to: managers[0].id,
        type: MessageType.COLLABORATION_REQUEST,
        content: `Approval requested for workflow ${instance.id}`,
        priority: MessagePriority.HIGH,
        correlationId: instance.id,
        metadata: { rule, action: 'approval_required' }
      });
    }
  }

  /**
   * Delegate task to specialist
   */
  private async delegateToSpecialist(instance: WorkflowInstance, rule: CollaborationRule): Promise<void> {
    // Implementation for task delegation
    this.emit('task_delegated', { instance, rule });
  }

  /**
   * Escalate to manager
   */
  private async escalateToManager(instance: WorkflowInstance, rule: CollaborationRule): Promise<void> {
    // Implementation for manager escalation
    this.emit('workflow_escalated', { instance, rule });
  }

  /**
   * Handle messages from agents
   */
  private async handleAgentMessage(agentId: string, message: AgentMessage): Promise<void> {
    if (message.type === MessageType.TASK_COMPLETION) {
      const data = JSON.parse(message.content);
      await this.handleTaskCompletion(
        message.correlationId!,
        data.taskId,
        data.result,
        agentId
      );
    } else if (message.type === MessageType.TASK_UPDATE && message.content.includes('failed')) {
      const data = JSON.parse(message.content);
      await this.handleTaskFailure(
        message.correlationId!,
        data.taskId,
        data.error,
        agentId
      );
    }
  }

  /**
   * Setup message handling
   */
  private setupMessageHandling(): void {
    agentCommunication.subscribe({
      agentId: 'workflow_orchestrator',
      messageTypes: [MessageType.TASK_COMPLETION, MessageType.TASK_UPDATE],
      callback: async (message) => {
        await this.handleAgentMessage(message.from, message);
      }
    });
  }

  /**
   * Start the task scheduler
   */
  private startTaskScheduler(): void {
    this.taskScheduler = setInterval(() => {
      // Check for stalled workflows and tasks
      this.checkForStalledWorkflows();
    }, 30000); // Check every 30 seconds
  }

  /**
   * Check for stalled workflows
   */
  private checkForStalledWorkflows(): void {
    const now = Date.now();
    const stallThreshold = 10 * 60 * 1000; // 10 minutes

    for (const instance of this.workflows.values()) {
      if (instance.status === WorkflowStatus.RUNNING) {
        const timeSinceStart = now - instance.startTime.getTime();
        const definition = this.definitions.get(instance.definitionId);
        
        if (definition?.timeout && timeSinceStart > definition.timeout * 60 * 1000) {
          instance.status = WorkflowStatus.FAILED;
          this.emit('workflow_timeout', instance);
        }
      }
    }
  }

  // Helper methods
  private getAgentCapacity(type: AgentType): number {
    const capacityMap: Record<AgentType, number> = {
      'project-manager': 5,
      'frontend': 3,
      'backend': 3,
      'designer': 2,
      'research': 4,
      'social': 3
    };
    return capacityMap[type] || 3;
  }

  private getMessagePriority(taskPriority: TaskPriority): MessagePriority {
    const priorityMap: Record<TaskPriority, MessagePriority> = {
      [TaskPriority.LOW]: MessagePriority.LOW,
      [TaskPriority.MEDIUM]: MessagePriority.MEDIUM,
      [TaskPriority.HIGH]: MessagePriority.HIGH,
      [TaskPriority.CRITICAL]: MessagePriority.URGENT
    };
    return priorityMap[taskPriority];
  }

  private evaluateCondition(condition: string, context: any): boolean {
    try {
      // Simple condition evaluation - in production, use a proper expression engine
      const func = new Function('context', `return ${condition}`);
      return func(context);
    } catch {
      return false;
    }
  }

  private generateWorkflowId(): string {
    return `workflow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateEventId(): string {
    return `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get workflow statistics
   */
  getStatistics(): {
    totalWorkflows: number;
    runningWorkflows: number;
    completedWorkflows: number;
    failedWorkflows: number;
    averageCompletionTime: number;
    agentUtilization: Record<string, number>;
  } {
    const workflows = Array.from(this.workflows.values());
    const completed = workflows.filter(w => w.status === WorkflowStatus.COMPLETED);
    const averageTime = completed.reduce((acc, w) => acc + (w.duration || 0), 0) / completed.length || 0;
    
    const agentUtilization: Record<string, number> = {};
    for (const [agentId, allocation] of this.agentAllocations.entries()) {
      agentUtilization[agentId] = allocation.utilization;
    }

    return {
      totalWorkflows: workflows.length,
      runningWorkflows: workflows.filter(w => w.status === WorkflowStatus.RUNNING).length,
      completedWorkflows: completed.length,
      failedWorkflows: workflows.filter(w => w.status === WorkflowStatus.FAILED).length,
      averageCompletionTime: averageTime,
      agentUtilization
    };
  }

  /**
   * Get workflow by ID
   */
  getWorkflow(workflowId: string): WorkflowInstance | undefined {
    return this.workflows.get(workflowId);
  }

  /**
   * Get all workflows
   */
  getAllWorkflows(): WorkflowInstance[] {
    return Array.from(this.workflows.values());
  }

  /**
   * Cancel a workflow
   */
  async cancelWorkflow(workflowId: string): Promise<void> {
    const instance = this.workflows.get(workflowId);
    if (!instance) return;

    instance.status = WorkflowStatus.CANCELLED;
    instance.endTime = new Date();
    
    // Cancel all running tasks
    for (const task of instance.tasks.values()) {
      if (task.status === WorkflowTaskStatus.IN_PROGRESS && task.assignedAgent) {
        await agentCommunication.sendMessage({
          from: 'workflow_orchestrator',
          to: task.assignedAgent,
          type: MessageType.WORKFLOW_EVENT,
          content: JSON.stringify({ action: 'cancel', taskId: task.id }),
          priority: MessagePriority.HIGH
        });
      }
    }

    this.emit('workflow_cancelled', instance);
  }

  /**
   * Shutdown the orchestrator
   */
  shutdown(): void {
    if (this.taskScheduler) {
      clearInterval(this.taskScheduler);
    }
    this.workflows.clear();
    this.definitions.clear();
    this.agents.clear();
    this.agentAllocations.clear();
    this.collaborationQueue = [];
    this.removeAllListeners();
  }
}

export const workflowOrchestrator = MultiAgentWorkflowOrchestrator.getInstance();

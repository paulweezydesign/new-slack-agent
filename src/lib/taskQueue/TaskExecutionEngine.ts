// @ts-nocheck
import { EventEmitter } from 'events';
import { ITaskQueue, ITaskExecution, ITaskResult } from '../models/TaskQueue';
import { BaseAgent } from '../agents/BaseAgent';
import { agentFactory } from '../agents/AgentFactory';

export interface WorkflowStep {
  stepId: string;
  name: string;
  type: 'action' | 'condition' | 'parallel' | 'loop' | 'wait';
  action?: string;
  condition?: string;
  timeout?: number;
  retryable?: boolean;
  input?: any;
  outputMapping?: Record<string, string>;
  onSuccess?: string; // Next step ID
  onFailure?: string; // Next step ID
  parallel?: WorkflowStep[];
  metadata?: Record<string, any>;
}

export interface WorkflowDefinition {
  workflowId: string;
  name: string;
  description: string;
  version: string;
  steps: WorkflowStep[];
  initialStep: string;
  finalStep?: string;
  errorStep?: string;
  timeout?: number;
  metadata?: Record<string, any>;
}

export interface ExecutionContext {
  taskQueue: ITaskQueue;
  execution: ITaskExecution;
  agent: BaseAgent;
  variables: Record<string, any>;
  stepOutputs: Record<string, any>;
  startTime: Date;
  logger: TaskLogger;
}

export interface TaskLogger {
  debug(message: string, context?: any): void;
  info(message: string, context?: any): void;
  warn(message: string, context?: any): void;
  error(message: string, context?: any): void;
}

export class TaskExecutionEngine extends EventEmitter {
  private runningExecutions: Map<string, ExecutionContext> = new Map();
  private workflowDefinitions: Map<string, WorkflowDefinition> = new Map();
  private executionTimeouts: Map<string, NodeJS.Timeout> = new Map();

  constructor() {
    super();
    this.loadBuiltInWorkflows();
  }

  /**
   * Execute a task with the specified workflow
   */
  async executeTask(
    taskQueue: ITaskQueue,
    agent: BaseAgent,
    workflowDefinition?: WorkflowDefinition
  ): Promise<ITaskResult> {
    const executionId = this.generateExecutionId();
    const logger = this.createLogger(executionId, taskQueue.queueId);

    logger.info(`Starting task execution`, {
      taskId: taskQueue.taskId,
      queueId: taskQueue.queueId,
      agentId: agent.id
    });

    // Create execution record
    const execution: ITaskExecution = {
      executionId,
      startedAt: new Date(),
      status: 'running',
      assignedAgentId: agent.id,
      workflowSteps: [],
      retryCount: 0,
      maxRetries: taskQueue.retryPolicy.maxRetries,
      progress: 0,
      metadata: {}
    };

    // Create execution context
    const context: ExecutionContext = {
      taskQueue,
      execution,
      agent,
      variables: { ...taskQueue.input },
      stepOutputs: {},
      startTime: new Date(),
      logger
    };

    // Store running execution
    this.runningExecutions.set(executionId, context);

    try {
      // Set execution timeout
      this.setExecutionTimeout(executionId, taskQueue.timeout);

      // Emit execution started event
      this.emit('executionStarted', {
        executionId,
        taskId: taskQueue.taskId,
        agentId: agent.id
      });

      let result: ITaskResult;

      if (workflowDefinition || taskQueue.workflowDefinitionId) {
        // Execute with workflow
        const workflow = workflowDefinition || 
          this.workflowDefinitions.get(taskQueue.workflowDefinitionId!);
        
        if (!workflow) {
          throw new Error(`Workflow definition not found: ${taskQueue.workflowDefinitionId}`);
        }

        result = await this.executeWorkflow(context, workflow);
      } else {
        // Execute as simple task
        result = await this.executeSimpleTask(context);
      }

      // Update execution status
      execution.status = result.status === 'success' ? 'completed' : 'failed';
      execution.completedAt = new Date();
      execution.actualDuration = execution.completedAt.getTime() - execution.startedAt.getTime();

      logger.info(`Task execution completed`, {
        status: result.status,
        duration: execution.actualDuration
      });

      // Emit execution completed event
      this.emit('executionCompleted', {
        executionId,
        taskId: taskQueue.taskId,
        result
      });

      return result;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      logger.error(`Task execution failed`, {
        error: errorMessage,
        stack: error instanceof Error ? error.stack : undefined
      });

      execution.status = 'failed';
      execution.lastError = errorMessage;
      execution.completedAt = new Date();

      // Create failure result
      const result: ITaskResult = {
        resultId: this.generateResultId(),
        taskId: taskQueue.taskId,
        executionId,
        status: 'failure',
        output: { error: errorMessage },
        artifacts: [],
        metrics: {
          executionTime: Date.now() - context.startTime.getTime(),
          resourceUsage: { cpu: 0, memory: 0 }
        },
        logs: [],
        createdAt: new Date()
      };

      // Emit execution failed event
      this.emit('executionFailed', {
        executionId,
        taskId: taskQueue.taskId,
        error: errorMessage
      });

      return result;

    } finally {
      // Cleanup
      this.cleanupExecution(executionId);
    }
  }

  /**
   * Execute a workflow-based task
   */
  private async executeWorkflow(
    context: ExecutionContext,
    workflow: WorkflowDefinition
  ): Promise<ITaskResult> {
    const { execution, logger } = context;

    logger.info(`Executing workflow: ${workflow.name} (${workflow.version})`);

    // Initialize workflow steps in execution
    execution.workflowSteps = workflow.steps.map(step => ({
      stepId: step.stepId,
      name: step.name,
      status: 'pending',
      metadata: step.metadata || {}
    }));

    let currentStepId = workflow.initialStep;
    let executionOutput: any = {};

    while (currentStepId) {
      const step = workflow.steps.find(s => s.stepId === currentStepId);
      if (!step) {
        throw new Error(`Step not found: ${currentStepId}`);
      }

      logger.info(`Executing step: ${step.name}`, { stepId: currentStepId });

      try {
        const stepResult = await this.executeWorkflowStep(context, step);
        
        // Update step status
        const executionStep = execution.workflowSteps.find(s => s.stepId === currentStepId);
        if (executionStep) {
          executionStep.status = 'completed';
          executionStep.completedAt = new Date();
          executionStep.output = stepResult.output;
        }

        // Store step output
        context.stepOutputs[currentStepId] = stepResult.output;
        
        // Update overall output
        if (stepResult.output && typeof stepResult.output === 'object') {
          executionOutput = { ...executionOutput, ...stepResult.output };
        }

        // Determine next step
        currentStepId = stepResult.success ? step.onSuccess : step.onFailure;

        // Update progress
        const completedSteps = execution.workflowSteps.filter(s => s.status === 'completed').length;
        execution.progress = Math.round((completedSteps / workflow.steps.length) * 100);

        // Emit progress event
        this.emit('stepCompleted', {
          executionId: execution.executionId,
          stepId: currentStepId,
          progress: execution.progress
        });

      } catch (stepError) {
        const errorMessage = stepError instanceof Error ? stepError.message : 'Step execution failed';
        
        logger.error(`Step execution failed: ${step.name}`, {
          stepId: currentStepId,
          error: errorMessage
        });

        // Update step status
        const executionStep = execution.workflowSteps.find(s => s.stepId === currentStepId);
        if (executionStep) {
          executionStep.status = 'failed';
          executionStep.completedAt = new Date();
          executionStep.error = errorMessage;
        }

        // Move to failure step or terminate
        currentStepId = step.onFailure || workflow.errorStep;
        
        if (!currentStepId) {
          throw stepError;
        }
      }
    }

    // Create successful result
    return {
      resultId: this.generateResultId(),
      taskId: context.taskQueue.taskId,
      executionId: execution.executionId,
      status: 'success',
      output: executionOutput,
      artifacts: [],
      metrics: {
        executionTime: Date.now() - context.startTime.getTime(),
        resourceUsage: { cpu: 0, memory: 0 }
      },
      logs: [],
      createdAt: new Date()
    };
  }

  /**
   * Execute a simple task without workflow
   */
  private async executeSimpleTask(context: ExecutionContext): Promise<ITaskResult> {
    const { taskQueue, agent, logger } = context;

    logger.info(`Executing simple task: ${taskQueue.name}`);

    // Prepare task for agent execution
    const agentTask = {
      id: taskQueue.taskId,
      title: taskQueue.name,
      description: taskQueue.description || '',
      type: taskQueue.taskType,
      input: taskQueue.input,
      priority: taskQueue.priority,
      status: 'in_progress' as const,
      metadata: taskQueue.metadata
    };

    // Execute task using agent
    const startTime = Date.now();
    const taskResult = await agent.executeTask(agentTask);
    const executionTime = Date.now() - startTime;

    // Create result
    return {
      resultId: this.generateResultId(),
      taskId: taskQueue.taskId,
      executionId: context.execution.executionId,
      status: taskResult.success ? 'success' : 'failure',
      output: taskResult.result || taskResult.error,
      artifacts: taskResult.artifacts || [],
      metrics: {
        executionTime,
        resourceUsage: { cpu: 0, memory: 0 },
        qualityScore: taskResult.qualityScore
      },
      logs: taskResult.logs || [],
      createdAt: new Date()
    };
  }

  /**
   * Execute a single workflow step
   */
  private async executeWorkflowStep(
    context: ExecutionContext,
    step: WorkflowStep
  ): Promise<{ success: boolean; output: any }> {
    const { agent, variables, stepOutputs } = context;

    // Update step status
    const executionStep = context.execution.workflowSteps.find(s => s.stepId === step.stepId);
    if (executionStep) {
      executionStep.status = 'running';
      executionStep.startedAt = new Date();
      executionStep.input = step.input;
    }

    switch (step.type) {
      case 'action':
        return await this.executeActionStep(context, step);
      
      case 'condition':
        return await this.executeConditionStep(context, step);
      
      case 'wait':
        return await this.executeWaitStep(context, step);
      
      case 'parallel':
        return await this.executeParallelStep(context, step);
      
      default:
        throw new Error(`Unsupported step type: ${step.type}`);
    }
  }

  /**
   * Execute an action step
   */
  private async executeActionStep(
    context: ExecutionContext,
    step: WorkflowStep
  ): Promise<{ success: boolean; output: any }> {
    const { agent } = context;

    if (!step.action) {
      throw new Error(`Action step ${step.stepId} missing action definition`);
    }

    // Prepare input with variable substitution
    const input = this.substituteVariables(step.input || {}, context.variables, context.stepOutputs);

    // Create agent task for this step
    const agentTask = {
      id: `${context.execution.executionId}_${step.stepId}`,
      title: step.name,
      description: `Workflow step: ${step.name}`,
      type: step.action,
      input,
      priority: 'medium' as const,
      status: 'in_progress' as const,
      metadata: step.metadata || {}
    };

    try {
      const result = await agent.executeTask(agentTask);
      return {
        success: result.success,
        output: result.result
      };
    } catch (error) {
      return {
        success: false,
        output: { error: error instanceof Error ? error.message : 'Action step failed' }
      };
    }
  }

  /**
   * Execute a condition step
   */
  private async executeConditionStep(
    context: ExecutionContext,
    step: WorkflowStep
  ): Promise<{ success: boolean; output: any }> {
    if (!step.condition) {
      throw new Error(`Condition step ${step.stepId} missing condition definition`);
    }

    // Evaluate condition (simplified - in production, use a proper expression evaluator)
    const condition = this.substituteVariables(step.condition, context.variables, context.stepOutputs);
    const result = this.evaluateCondition(condition, context);

    return {
      success: result,
      output: { conditionResult: result, condition }
    };
  }

  /**
   * Execute a wait step
   */
  private async executeWaitStep(
    context: ExecutionContext,
    step: WorkflowStep
  ): Promise<{ success: boolean; output: any }> {
    const waitTime = step.timeout || 1000;
    await new Promise(resolve => setTimeout(resolve, waitTime));

    return {
      success: true,
      output: { waitTime, message: `Waited for ${waitTime}ms` }
    };
  }

  /**
   * Execute parallel steps
   */
  private async executeParallelStep(
    context: ExecutionContext,
    step: WorkflowStep
  ): Promise<{ success: boolean; output: any }> {
    if (!step.parallel || step.parallel.length === 0) {
      throw new Error(`Parallel step ${step.stepId} missing parallel steps definition`);
    }

    const parallelResults = await Promise.allSettled(
      step.parallel.map(parallelStep => 
        this.executeWorkflowStep(context, parallelStep)
      )
    );

    const outputs: any[] = [];
    let allSuccessful = true;

    parallelResults.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        outputs.push(result.value.output);
        if (!result.value.success) {
          allSuccessful = false;
        }
      } else {
        outputs.push({ error: result.reason });
        allSuccessful = false;
      }
    });

    return {
      success: allSuccessful,
      output: { parallelResults: outputs }
    };
  }

  /**
   * Register a workflow definition
   */
  registerWorkflow(workflow: WorkflowDefinition): void {
    this.workflowDefinitions.set(workflow.workflowId, workflow);
  }

  /**
   * Get registered workflow
   */
  getWorkflow(workflowId: string): WorkflowDefinition | undefined {
    return this.workflowDefinitions.get(workflowId);
  }

  /**
   * Cancel a running execution
   */
  async cancelExecution(executionId: string): Promise<void> {
    const context = this.runningExecutions.get(executionId);
    if (context) {
      context.execution.status = 'cancelled';
      context.logger.info('Execution cancelled');
      
      this.emit('executionCancelled', {
        executionId,
        taskId: context.taskQueue.taskId
      });
      
      this.cleanupExecution(executionId);
    }
  }

  /**
   * Get execution status
   */
  getExecutionStatus(executionId: string): ITaskExecution | undefined {
    const context = this.runningExecutions.get(executionId);
    return context?.execution;
  }

  // Private helper methods

  private loadBuiltInWorkflows(): void {
    // Load standard workflow definitions
    const codeGenerationWorkflow: WorkflowDefinition = {
      workflowId: 'code-generation',
      name: 'Code Generation Workflow',
      description: 'Generate code based on requirements',
      version: '1.0.0',
      steps: [
        {
          stepId: 'analyze-requirements',
          name: 'Analyze Requirements',
          type: 'action',
          action: 'analyze_requirements',
          onSuccess: 'generate-code',
          onFailure: 'error-step'
        },
        {
          stepId: 'generate-code',
          name: 'Generate Code',
          type: 'action',
          action: 'generate_code',
          onSuccess: 'review-code',
          onFailure: 'error-step'
        },
        {
          stepId: 'review-code',
          name: 'Review Code',
          type: 'action',
          action: 'review_code',
          onSuccess: 'final-step',
          onFailure: 'generate-code'
        }
      ],
      initialStep: 'analyze-requirements',
      finalStep: 'review-code',
      errorStep: 'error-step'
    };

    this.registerWorkflow(codeGenerationWorkflow);
  }

  private generateExecutionId(): string {
    return `exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateResultId(): string {
    return `result_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private createLogger(executionId: string, queueId: string): TaskLogger {
    const prefix = `[${executionId}][${queueId}]`;
    
    return {
      debug: (message: string, context?: any) => {
        console.debug(`${prefix} DEBUG: ${message}`, context || '');
      },
      info: (message: string, context?: any) => {
        console.info(`${prefix} INFO: ${message}`, context || '');
      },
      warn: (message: string, context?: any) => {
        console.warn(`${prefix} WARN: ${message}`, context || '');
      },
      error: (message: string, context?: any) => {
        console.error(`${prefix} ERROR: ${message}`, context || '');
      }
    };
  }

  private setExecutionTimeout(executionId: string, timeout: number): void {
    const timer = setTimeout(() => {
      const context = this.runningExecutions.get(executionId);
      if (context && context.execution.status === 'running') {
        context.logger.warn('Execution timed out');
        this.cancelExecution(executionId);
      }
    }, timeout);

    this.executionTimeouts.set(executionId, timer);
  }

  private cleanupExecution(executionId: string): void {
    this.runningExecutions.delete(executionId);
    
    const timeout = this.executionTimeouts.get(executionId);
    if (timeout) {
      clearTimeout(timeout);
      this.executionTimeouts.delete(executionId);
    }
  }

  private substituteVariables(
    template: any,
    variables: Record<string, any>,
    stepOutputs: Record<string, any>
  ): any {
    if (typeof template === 'string') {
      return template
        .replace(/\$\{variables\.(\w+)\}/g, (_, key) => variables[key] || '')
        .replace(/\$\{steps\.(\w+)\.output\.(\w+)\}/g, (_, stepId, outputKey) => 
          stepOutputs[stepId]?.[outputKey] || ''
        );
    }
    
    if (Array.isArray(template)) {
      return template.map(item => this.substituteVariables(item, variables, stepOutputs));
    }
    
    if (template && typeof template === 'object') {
      const result: any = {};
      for (const [key, value] of Object.entries(template)) {
        result[key] = this.substituteVariables(value, variables, stepOutputs);
      }
      return result;
    }
    
    return template;
  }

  private evaluateCondition(condition: string, context: ExecutionContext): boolean {
    // Simplified condition evaluator - in production, use a proper expression evaluator
    try {
      // Basic condition evaluation (extend as needed)
      if (condition.includes('===')) {
        const [left, right] = condition.split('===').map(s => s.trim());
        return left === right;
      }
      
      if (condition.includes('!==')) {
        const [left, right] = condition.split('!==').map(s => s.trim());
        return left !== right;
      }
      
      // Default to true for unknown conditions
      return true;
    } catch (error) {
      context.logger.warn(`Failed to evaluate condition: ${condition}`, { error });
      return false;
    }
  }
}

export const taskExecutionEngine = new TaskExecutionEngine();

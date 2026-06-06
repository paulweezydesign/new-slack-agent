/**
 * Workflow Orchestration Types
 * 
 * Defines the type system for multi-agent workflow coordination
 */

export type WorkflowPhase = 
  | 'research-discovery'
  | 'design'
  | 'development'
  | 'integration-testing'
  | 'launch';

export type WorkflowStatus = 
  | 'pending'
  | 'in-progress'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'rolling-back';

export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

export interface WorkflowTask {
  id: string;
  title: string;
  description: string;
  phase: WorkflowPhase | string;
  assignedAgentId?: string;
  agentType?: string;
  priority: TaskPriority;
  estimatedHours?: number;
  dependencies: string[];
  status: WorkflowStatus | string;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  dueDate?: Date;
  result?: any;
  error?: string;
  retryCount: number;
  maxRetries: number;
}

export interface WorkflowPhaseDefinition {
  id?: string;
  phase?: WorkflowPhase | string;
  name: string;
  displayName?: string;
  description: string;
  requiredAgentTypes?: string[];
  estimatedDuration: string | number;
  deliverables?: string[];
  successCriteria?: string[];
  qualityGates?: string[];
  dependencies?: string[];
  status?: WorkflowStatus | string;
  order?: number;
  tasks?: WorkflowTask[];
}

export interface ProjectWorkflow {
  id: string;
  projectId: string;
  tenantId: string;
  name: string;
  description: string;
  currentPhase: WorkflowPhase | string;
  status: WorkflowStatus | string;
  phases: WorkflowPhaseDefinition[];
  tasks: WorkflowTask[];
  teamConfiguration: {
    projectManager?: string;
    agents: { type: string; agentId: string }[];
  };
  timeline: {
    startDate: Date;
    estimatedEndDate: Date;
    actualEndDate?: Date;
  };
  metadata?: {
    createdBy: string;
    createdAt: Date;
    updatedAt: Date;
    version: number;
  };
  progress?: number;
}

export interface WorkflowEvent {
  id: string;
  workflowId: string;
  type: WorkflowEventType;
  timestamp: Date;
  payload?: any;
  data?: any;
  agentId?: string;
  phase?: WorkflowPhase;
  taskId?: string;
}

export type WorkflowEventType =
  | 'workflow.created'
  | 'workflow.started'
  | 'workflow.paused'
  | 'workflow.resumed'
  | 'workflow.completed'
  | 'workflow.failed'
  | 'workflow.cancelled'
  | 'phase.started'
  | 'phase.completed'
  | 'phase.failed'
  | 'task.created'
  | 'task.assigned'
  | 'task.started'
  | 'task.completed'
  | 'task.failed'
  | 'task.retry'
  | 'agent.assigned'
  | 'agent.unassigned'
  | 'rollback.initiated'
  | 'rollback.completed';

export interface WorkflowMetrics {
  workflowId: string;
  projectId: string;
  tenantId: string;
  totalTasks: number;
  completedTasks: number;
  failedTasks: number;
  averageTaskDuration: number;
  currentPhaseProgress: number;
  overallProgress: number;
  estimatedCompletion: Date;
  isOnTrack: boolean;
  blockedTasks: number;
  activeAgents: number;
}

export interface RetryPolicy {
  maxRetries: number;
  backoffMultiplier: number;
  initialDelay: number;
  maxDelay: number;
  retryableErrors: string[];
}

export interface RollbackOperation {
  id: string;
  workflowId: string;
  reason: string;
  targetPhase: WorkflowPhase;
  compensatingActions: CompensatingAction[];
  status: 'pending' | 'in-progress' | 'completed' | 'failed';
  initiatedAt: Date;
  completedAt?: Date;
}

export interface CompensatingAction {
  id: string;
  type: 'undo-task' | 'reset-agent' | 'cleanup-resources' | 'notify-stakeholders';
  description: string;
  targetId: string; // Task ID, Agent ID, etc.
  payload: any;
  status: 'pending' | 'completed' | 'failed';
  executedAt?: Date;
}

export interface WorkflowTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  phases: WorkflowPhaseDefinition[];
  defaultTaskTemplates: TaskTemplate[];
  requiredAgentTypes: string[];
  estimatedDuration: string;
  complexity: number;
}

export interface TaskTemplate {
  title: string;
  description: string;
  phase: WorkflowPhase;
  agentType: string;
  priority: TaskPriority;
  estimatedHours: number;
  dependencies: string[];
  template: boolean;
}

export interface WorkflowValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  suggestions: string[];
}

export interface WorkflowExecutionContext {
  workflowId: string;
  projectId: string;
  tenantId: string;
  currentPhase: WorkflowPhase;
  availableAgents: string[];
  resourceLimits: {
    maxConcurrentTasks: number;
    maxAgentsPerPhase: number;
    timeoutMinutes: number;
  };
  environment: 'development' | 'staging' | 'production';
}

// Automation Types
export interface WorkflowTrigger {
  type: 'task_created' | 'task_completed' | 'task_failed' | 'phase_transition_requested' | 'time_based';
  events: string[];
  schedule?: string; // For time-based triggers
}

export interface WorkflowCondition {
  type: 'all_phase_tasks_completed' | 'task_unassigned' | 'agent_available' | 'retry_count_below' | 'quality_gates_passed' | 'deadline_approaching';
  phase?: string;
  agentType?: string;
  maxRetries?: number;
  threshold?: number;
}

export interface WorkflowAction {
  type: 'transition_phase' | 'assign_task' | 'retry_task' | 'send_alert' | 'notify_stakeholders' | 'allow_transition';
  parameters?: any;
}

export interface WorkflowAutomationRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  trigger: WorkflowTrigger;
  conditions: WorkflowCondition[];
  actions: WorkflowAction[];
  priority: number;
}

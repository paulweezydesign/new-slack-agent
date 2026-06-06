// @ts-nocheck
/**
 * Workflow Automation Engine
 * 
 * Handles automated workflow triggers, conditions, and transitions
 */

import { EventEmitter } from 'events';
import type {
  ProjectWorkflow,
  WorkflowTask,
  WorkflowEvent,
  WorkflowPhase,
  WorkflowStatus,
  WorkflowAutomationRule,
  WorkflowCondition,
  WorkflowAction,
  WorkflowTrigger,
  WorkflowEventType
} from './types';

export interface AutomationRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  trigger: WorkflowTrigger;
  conditions: WorkflowCondition[];
  actions: WorkflowAction[];
  priority: number;
}

export class WorkflowAutomation extends EventEmitter {
  private rules: Map<string, AutomationRule> = new Map();
  private activeRules: Set<string> = new Set();

  constructor() {
    super();
    this.initializeDefaultRules();
  }

  /**
   * Initialize default automation rules
   */
  private initializeDefaultRules(): void {
    // Auto-transition when all phase tasks completed
    this.addRule({
      id: 'auto-phase-transition',
      name: 'Automatic Phase Transition',
      description: 'Move to next phase when all current phase tasks are completed',
      enabled: true,
      trigger: {
        type: 'task_completed',
        events: ['task.completed']
      },
      conditions: [
        {
          type: 'all_phase_tasks_completed',
          phase: 'current'
        }
      ],
      actions: [
        {
          type: 'transition_phase',
          parameters: { direction: 'next' }
        },
        {
          type: 'notify_stakeholders',
          parameters: {
            template: 'phase_completed',
            recipients: ['project_manager', 'client']
          }
        }
      ],
      priority: 1
    });

    // Auto-assign tasks based on agent availability
    this.addRule({
      id: 'auto-task-assignment',
      name: 'Automatic Task Assignment',
      description: 'Assign tasks to available agents based on type and workload',
      enabled: true,
      trigger: {
        type: 'task_created',
        events: ['task.created']
      },
      conditions: [
        {
          type: 'task_unassigned'
        },
        {
          type: 'agent_available',
          agentType: 'matching'
        }
      ],
      actions: [
        {
          type: 'assign_task',
          parameters: { strategy: 'least_loaded' }
        }
      ],
      priority: 2
    });

    // Auto-retry failed tasks
    this.addRule({
      id: 'auto-retry-failed',
      name: 'Auto-retry Failed Tasks',
      description: 'Automatically retry failed tasks up to 3 times',
      enabled: true,
      trigger: {
        type: 'task_failed',
        events: ['task.failed']
      },
      conditions: [
        {
          type: 'retry_count_below',
          maxRetries: 3
        }
      ],
      actions: [
        {
          type: 'retry_task',
          parameters: { delay: 300000 } // 5 minutes
        }
      ],
      priority: 3
    });

    // Quality gate enforcement
    this.addRule({
      id: 'quality-gate-check',
      name: 'Quality Gate Enforcement',
      description: 'Enforce quality checks before phase transitions',
      enabled: true,
      trigger: {
        type: 'phase_transition_requested',
        events: ['workflow.phase_transition_requested']
      },
      conditions: [
        {
          type: 'quality_gates_passed',
          phase: 'current'
        }
      ],
      actions: [
        {
          type: 'allow_transition'
        }
      ],
      priority: 0 // Highest priority
    });

    // Deadline monitoring
    this.addRule({
      id: 'deadline-monitoring',
      name: 'Deadline Monitoring',
      description: 'Monitor task and project deadlines, send alerts',
      enabled: true,
      trigger: {
        type: 'time_based',
        schedule: 'hourly',
        events: ['timer.hourly'] // Added the missing events property
      },
      conditions: [
        {
          type: 'deadline_approaching',
          threshold: 24 // hours
        }
      ],
      actions: [
        {
          type: 'send_alert',
          parameters: {
            type: 'deadline_warning',
            recipients: ['assigned_agent', 'project_manager']
          }
        }
      ],
      priority: 2
    });
  }

  /**
   * Add automation rule
   */
  addRule(rule: AutomationRule): void {
    this.rules.set(rule.id, rule);
    if (rule.enabled) {
      this.activeRules.add(rule.id);
    }
  }

  /**
   * Process workflow event and trigger applicable rules
   */
  async processEvent(event: WorkflowEvent, workflow: ProjectWorkflow): Promise<void> {
    const applicableRules = this.getApplicableRules(event);

    // Sort by priority (lower number = higher priority)
    applicableRules.sort((a, b) => a.priority - b.priority);

    for (const rule of applicableRules) {
      try {
        const conditionsMet = await this.evaluateConditions(rule.conditions, workflow, event);

        if (conditionsMet) {
          await this.executeActions(rule.actions, workflow, event);
          this.emit('rule_executed', { rule: rule.id, workflow: workflow.id, event });
        }
      } catch (error) {
        console.error(`Error executing automation rule ${rule.id}:`, error);
        this.emit('rule_error', { rule: rule.id, error, workflow: workflow.id });
      }
    }
  }

  /**
   * Get rules applicable to the event
   */
  private getApplicableRules(event: WorkflowEvent): AutomationRule[] {
    return Array.from(this.rules.values()).filter(rule => {
      if (!this.activeRules.has(rule.id)) return false;

      // Fixed type comparison issue
      return rule.trigger.events.includes(event.type) ||
        (rule.trigger.type as string) === (event.type as string);
    });
  }

  /**
   * Evaluate rule conditions
   */
  private async evaluateConditions(
    conditions: WorkflowCondition[],
    workflow: ProjectWorkflow,
    event: WorkflowEvent
  ): Promise<boolean> {
    for (const condition of conditions) {
      const result = await this.evaluateCondition(condition, workflow, event);
      if (!result) return false;
    }
    return true;
  }

  /**
   * Evaluate single condition
   */
  private async evaluateCondition(
    condition: WorkflowCondition,
    workflow: ProjectWorkflow,
    event: WorkflowEvent
  ): Promise<boolean> {
    switch (condition.type) {
      case 'all_phase_tasks_completed':
        return this.checkAllPhaseTasksCompleted(workflow, condition.phase ?? 'current');

      case 'task_unassigned':
        return event.data?.assignedAgentId == null;

      case 'agent_available':
        return this.checkAgentAvailable(workflow, condition.agentType ?? 'any');

      case 'retry_count_below':
        return (event.data?.retryCount ?? 0) < (condition.maxRetries ?? 3);

      case 'quality_gates_passed':
        return this.checkQualityGates(workflow, condition.phase ?? 'current');

      case 'deadline_approaching':
        return this.checkDeadlineApproaching(workflow, condition.threshold ?? 24);

      default:
        return true;
    }
  }

  /**
   * Execute automation actions
   */
  private async executeActions(
    actions: WorkflowAction[],
    workflow: ProjectWorkflow,
    event: WorkflowEvent
  ): Promise<void> {
    for (const action of actions) {
      await this.executeAction(action, workflow, event);
    }
  }

  /**
   * Execute single action
   */
  private async executeAction(
    action: WorkflowAction,
    workflow: ProjectWorkflow,
    event: WorkflowEvent
  ): Promise<void> {
    switch (action.type) {
      case 'transition_phase':
        await this.transitionPhase(workflow, action.parameters);
        break;

      case 'assign_task':
        await this.assignTask(workflow, event.data, action.parameters);
        break;

      case 'retry_task':
        await this.retryTask(workflow, event.data, action.parameters);
        break;

      case 'send_alert':
        await this.sendAlert(workflow, action.parameters);
        break;

      case 'notify_stakeholders':
        await this.notifyStakeholders(workflow, action.parameters);
        break;

      case 'allow_transition':
        // Mark transition as allowed
        this.emit('transition_allowed', { workflow: workflow.id });
        break;
    }
  }

  /**
   * Check if all tasks in phase are completed
   */
  private checkAllPhaseTasksCompleted(workflow: ProjectWorkflow, phase: string): boolean {
    // Make sure currentPhase exists
    if (!workflow.currentPhase) return false;

    const currentPhase = phase === 'current' ? workflow.currentPhase : phase;
    const phaseTasks = workflow.tasks.filter(task => task.phase === currentPhase);

    return phaseTasks.length > 0 && phaseTasks.every(task => task.status === 'completed');
  }

  /**
   * Check if agent of specified type is available
   */
  private checkAgentAvailable(workflow: ProjectWorkflow, agentType: string): boolean {
    // This would integrate with the actual agent availability system
    return true; // Simplified for now
  }

  /**
   * Check quality gates for phase
   */
  private checkQualityGates(workflow: ProjectWorkflow, phase: string): boolean {
    // This would implement actual quality gate checks
    return true; // Simplified for now
  }

  /**
   * Check if deadline is approaching
   */
  private checkDeadlineApproaching(workflow: ProjectWorkflow, thresholdHours: number): boolean {
    const now = new Date();
    const threshold = thresholdHours * 60 * 60 * 1000; // Convert to milliseconds

    return workflow.tasks.some(task => {
      if (task.status === 'completed') return false;
      if (!task.dueDate) return false;

      const timeToDeadline = task.dueDate.getTime() - now.getTime();
      return timeToDeadline <= threshold && timeToDeadline > 0;
    });
  }

  /**
   * Transition workflow phase
   */
  private async transitionPhase(workflow: ProjectWorkflow, parameters: any): Promise<void> {
    // Make sure currentPhase exists
    if (!workflow.currentPhase) return;

    const phases: WorkflowPhase[] = [
      'research-discovery', 'design', 'development', 'integration-testing', 'launch'
    ];

    const currentIndex = phases.indexOf(workflow.currentPhase);

    // Added safety check for currentIndex
    if (parameters?.direction === 'next' && currentIndex >= 0 && currentIndex < phases.length - 1) {
      const nextPhase = phases[currentIndex + 1];
      if (!nextPhase) {
        return;
      }

      workflow.currentPhase = nextPhase;
      this.emit('phase_transitioned', {
        workflow: workflow.id,
        from: phases[currentIndex],
        to: workflow.currentPhase
      });
    }
  }

  /**
   * Assign task to best available agent
   */
  private async assignTask(workflow: ProjectWorkflow, taskData: any, parameters: any): Promise<void> {
    // This would integrate with agent assignment logic
    // Added null check for taskData
    if (taskData?.id) {
      this.emit('task_assigned', { workflow: workflow.id, task: taskData.id });
    }
  }

  /**
   * Retry failed task
   */
  private async retryTask(workflow: ProjectWorkflow, taskData: any, parameters: any): Promise<void> {
    // Implement task retry logic
    // Added null check for taskData
    if (taskData?.id) {
      setTimeout(() => {
        this.emit('task_retry', { workflow: workflow.id, task: taskData.id });
      }, parameters?.delay ?? 0);
    }
  }

  /**
   * Send alert
   */
  private async sendAlert(workflow: ProjectWorkflow, parameters: any): Promise<void> {
    this.emit('alert_sent', {
      workflow: workflow.id,
      type: parameters?.type ?? 'general_alert',
      recipients: parameters?.recipients ?? []
    });
  }

  /**
   * Notify stakeholders
   */
  private async notifyStakeholders(workflow: ProjectWorkflow, parameters: any): Promise<void> {
    this.emit('stakeholders_notified', {
      workflow: workflow.id,
      template: parameters?.template ?? 'notification',
      recipients: parameters?.recipients ?? []
    });
  }

  /**
   * Enable/disable rule
   */
  toggleRule(ruleId: string, enabled: boolean): void {
    const rule = this.rules.get(ruleId);
    if (rule) {
      rule.enabled = enabled;
      if (enabled) {
        this.activeRules.add(ruleId);
      } else {
        this.activeRules.delete(ruleId);
      }
    }
  }

  /**
   * Get all rules
   */
  getAllRules(): AutomationRule[] {
    return Array.from(this.rules.values());
  }

  /**
   * Get rule by ID
   */
  getRule(ruleId: string): AutomationRule | undefined {
    return this.rules.get(ruleId);
  }
}

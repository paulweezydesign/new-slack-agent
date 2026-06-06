export interface Project {
  id: string;
  tenantId: string;
  name: string;
  description: string;
  status: ProjectStatus;
  assignedAgents: string[];
  timeline: ProjectTimeline;
  budget: ProjectBudget;
}

export type ProjectStatus =
  | 'planning'
  | 'in_progress'
  | 'review'
  | 'completed'
  | 'cancelled'
  | 'on_hold';

export interface ProjectTimeline {
  startDate: Date;
  expectedEndDate: Date;
  phases: ProjectPhase[];
}

export interface ProjectPhase {
  phaseId: string;
  name: string;
  status: 'not_started' | 'in_progress' | 'completed' | 'blocked';
  assignedAgents: string[];
  startDate?: Date;
  endDate?: Date;
  dependencies?: string[];
}

export interface ProjectBudget {
  allocated: number;
  spent: number;
  breakdown: BudgetBreakdown[];
}

export interface BudgetBreakdown {
  category: string;
  allocated: number;
  spent: number;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignedAgent?: string;
  dependencies: string[];
  estimatedHours?: number;
  actualHours?: number;
  createdAt: Date;
  updatedAt: Date;
  dueDate?: Date;
}

export type TaskStatus =
  | 'todo'
  | 'in_progress'
  | 'review'
  | 'done'
  | 'blocked'
  | 'cancelled';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

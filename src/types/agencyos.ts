// AgencyOS shared types
// Extended to align with engine Mongoose models (IProject, IAgent, ITask)

// ─── View State ────────────────────────────────────────────────────────────────
export type ViewState = 'dashboard' | 'projects' | 'clients' | 'reports' | 'settings';

// ─── Agent (matches IAgent model + agentService transform) ─────────────────────
export type AgentType = 'project-manager' | 'frontend' | 'backend' | 'designer' | 'research' | 'social' | 'qa' | 'coordinator';
export type AgentStatus = 'active' | 'idle' | 'processing' | 'error' | 'offline' | 'ready' | 'working' | 'initializing';

export interface AgentMetrics {
  tasksCompleted: number;
  tasksInProgress: number;
  successRate: number;
  averageTaskTime: number;
}

export interface Agent {
  id: string;
  name: string;
  type: AgentType;
  status: AgentStatus;
  capabilities: string[];
  priority: string;
  progress: number;
  currentTask: string;
  metrics: AgentMetrics;
  createdAt: string;
  lastUpdate: string;
}

export interface AgentsResponse {
  success: boolean;
  agents: Agent[];
  systemStatus: {
    totalAgents: number;
    timestamp: string;
    version: string;
  };
}

// ─── Project (matches IProject model) ──────────────────────────────────────────
export type ProjectStatus = 'draft' | 'in_progress' | 'review' | 'completed' | 'cancelled';

export interface ProjectPhase {
  phaseId: string;
  name: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  assignedAgents: string[];
  startDate?: string;
  endDate?: string;
}

export interface ProjectBudget {
  allocated: number;
  spent: number;
  breakdown: Array<{ category: string; allocated: number; spent: number }>;
}

export interface ProjectRequirement {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'in_progress' | 'completed';
  assignedAgent?: string;
}

export interface ProjectDeliverable {
  id: string;
  name: string;
  type: 'design' | 'code' | 'documentation' | 'asset';
  url?: string;
  status: 'pending' | 'in_progress' | 'completed';
  completedAt?: string;
}

export interface Project {
  _id?: string;
  projectId: string;
  tenantId: string;
  name: string;
  description: string;
  status: ProjectStatus;
  assignedAgents: string[];
  timeline: {
    startDate: string;
    expectedEndDate: string;
    actualEndDate?: string;
    phases: ProjectPhase[];
  };
  budget: ProjectBudget;
  requirements: ProjectRequirement[];
  deliverables: ProjectDeliverable[];
}

/** Simplified project for dashboard cards (derived from Project) */
export interface ProjectSummary {
  id: string;
  name: string;
  client: string;
  status: 'On Track' | 'At Risk' | 'Delayed';
  progress: number;
  dueDate: string;
}

export interface ProjectsResponse {
  projects: Project[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

// ─── Task (matches ITask model + Kanban UI fields) ─────────────────────────────
export type TaskStatus =
  | 'pending'
  | 'in_progress'
  | 'review'
  | 'completed'
  | 'cancelled'
  | 'blocked'
  | 'backlog'
  | 'done';

export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

export interface Task {
  _id?: string;
  /** React keys, DnD, dependency graph (often same as taskId) */
  id: string;
  /** Backend / document id */
  taskId: string;
  tenantId?: string;
  projectId?: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignedAgent?: string;
  assigneeId?: string;
  dependencies: string[];
  tags: string[];
  estimatedHours?: number;
  actualHours?: number;
  dueDate?: string;
  completedAt?: string;
  recurrence?: RecurrenceConfig;
}

// ─── Kanban board helpers (UI-only columns) ────────────────────────────────────
export type KanbanColumn = 'pending' | 'in_progress' | 'review' | 'completed';

export const KANBAN_COLUMNS: { id: KanbanColumn; label: string }[] = [
  { id: 'pending', label: 'Backlog' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'review', label: 'In Review' },
  { id: 'completed', label: 'Done' },
];

// ─── Recurrence (unchanged) ───────────────────────────────────────────────────
export interface RecurrenceConfig {
  frequency: 'daily' | 'weekly' | 'monthly';
  interval: number;
  endDate?: string;
}

// ─── Templates ────────────────────────────────────────────────────────────────
export interface TaskTemplate {
  id: string;
  title: string;
  priority: TaskPriority;
}

// ─── Client / Proposals ────────────────────────────────────────────────────────
export interface Proposal {
  id: string;
  title: string;
  status: 'Signed' | 'Pending' | 'Sent' | 'Draft';
  value: string;
  date: string;
}

export interface Activity {
  id: string;
  text: string;
  highlight?: string;
  time: string;
  type: 'system' | 'user' | 'client';
}

// ─── Team ─────────────────────────────────────────────────────────────────────
export interface TeamMember {
  id: string;
  name: string;
  avatar?: string;
}

// ─── Notifications ────────────────────────────────────────────────────────────
export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  status: 'unread' | 'read' | 'archived';
  metadata: { category: string; [key: string]: unknown };
  createdAt: string;
}

export interface NotificationsResponse {
  success: boolean;
  notifications: Notification[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

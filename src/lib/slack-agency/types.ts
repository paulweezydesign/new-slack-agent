import type { AgentType } from '@/types/agent';

export type AgencyRole = Exclude<AgentType, 'project-manager'>;
export type SyncPlatform = 'slack' | 'linear' | 'github';
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type WorkTaskStatus =
  | 'queued'
  | 'delegated'
  | 'in_progress'
  | 'completed'
  | 'changes_requested'
  | 'blocked';

export interface AgencyRequest {
  id: string;
  channelId: string;
  requesterSlackUserId: string;
  receivedAt: Date;
  text: string;
  threadTs: string;
  tenantId?: string;
}

export interface ToolAssignment {
  name: string;
  purpose: string;
  requiredEnvVars: string[];
}

export interface Teammate {
  id: string;
  name: string;
  role: AgencyRole;
  capabilities: string[];
  tools: ToolAssignment[];
  createdAt: Date;
}

export interface QualityGate {
  requiresTests: boolean;
  verificationCommands: string[];
}

export interface WorkTask {
  id: string;
  title: string;
  description: string;
  role: AgencyRole;
  priority: TaskPriority;
  requiredSkills: string[];
  dependencies: string[];
  qualityGate: QualityGate;
  status: WorkTaskStatus;
  tools: ToolAssignment[];
  attempt: number;
  assignedTeammateId?: string;
  externalIds?: Partial<Record<SyncPlatform, string>>;
}

export interface Escalation {
  reason: string;
  requiredFrom: 'requester' | 'operator' | 'integration-owner';
  taskId?: string;
}

export interface AgencyPlan {
  id: string;
  requestId: string;
  title: string;
  summary: string;
  requesterSlackUserId: string;
  channelId: string;
  threadTs: string;
  createdAt: Date;
  tasks: WorkTask[];
  teammates: Teammate[];
  createdTeammates: Teammate[];
  syncTargets: SyncPlatform[];
  escalations: Escalation[];
  externalIds?: Partial<Record<SyncPlatform, string>>;
}

export interface SyncResult {
  ok: boolean;
  externalId?: string;
  error?: string;
}

export interface SyncRecord {
  platform: SyncPlatform;
  action: string;
  status: 'synced' | 'skipped' | 'failed';
  externalId?: string;
  taskId?: string;
  message?: string;
}

export interface SlackThreadMessage {
  channelId: string;
  threadTs: string;
  text: string;
}

export interface SlackSyncClient {
  postThreadMessage(message: SlackThreadMessage): Promise<SyncResult>;
}

export interface LinearIssueInput {
  title: string;
  description: string;
  labels: string[];
}

export interface LinearStatusUpdate {
  externalId: string;
  status: string;
  comment: string;
}

export interface LinearSyncClient {
  createIssue(issue: LinearIssueInput): Promise<SyncResult>;
  updateIssueStatus(update: LinearStatusUpdate): Promise<SyncResult>;
}

export interface GithubIssueInput {
  title: string;
  body: string;
  labels: string[];
}

export interface GithubStatusUpdate {
  externalId: string;
  status: string;
  comment: string;
}

export interface GithubSyncClient {
  createIssue(issue: GithubIssueInput): Promise<SyncResult>;
  updateIssueStatus(update: GithubStatusUpdate): Promise<SyncResult>;
}

export interface AgencyClients {
  slack: SlackSyncClient;
  linear: LinearSyncClient;
  github: GithubSyncClient;
}

export interface DelegationReceipt {
  ok: boolean;
  taskId: string;
  teammateId?: string;
  status: 'delegated' | 'blocked' | 'returned_for_fix';
  error?: string;
}

export interface DelegationGateway {
  assignTask(input: {
    task: WorkTask;
    teammate: Teammate;
    plan: AgencyPlan;
  }): Promise<DelegationReceipt>;
  returnForFix(input: {
    task: WorkTask;
    teammate?: Teammate;
    plan: AgencyPlan;
    reason: string;
  }): Promise<DelegationReceipt>;
}

export interface VerificationResult {
  command: string;
  passed: boolean;
  output?: string;
}

export interface TurnInReview {
  requestId: string;
  taskId: string;
  teammateId: string;
  summary: string;
  verification: VerificationResult[];
}

export interface AgencyIntakeResult {
  plan: AgencyPlan;
  status: 'delegated' | 'escalated';
  syncRecords: SyncRecord[];
}

export interface AgencyTurnInResult {
  plan?: AgencyPlan;
  status: 'accepted' | 'changes_requested' | 'escalated';
  syncRecords: SyncRecord[];
  message: string;
}

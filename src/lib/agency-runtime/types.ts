import type { AgencyPlan } from '@/lib/slack-agency/types';

export type AgencyObservationSource =
  | 'github'
  | 'linear'
  | 'mastra'
  | 'slack'
  | 'subagent'
  | 'verification';

export type AgencyObservationLevel = 'info' | 'warning' | 'error';

export interface AgencyObservation {
  id: string;
  source: AgencyObservationSource;
  message: string;
  level: AgencyObservationLevel;
  createdAt: Date;
  requestId?: string;
  taskId?: string;
  metadata?: Record<string, unknown>;
}

export interface AgencyWorkspace {
  id: string;
  requestId: string;
  rootPath: string;
  status: 'active' | 'archived';
  skillIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface AgencySkillInstallation {
  id: string;
  workspaceId: string;
  skillName: string;
  sourcePath: string;
  assignedToRole?: string;
  installedAt: Date;
}

export interface RecordObservationInput {
  source: AgencyObservationSource;
  message: string;
  level?: AgencyObservationLevel;
  requestId?: string;
  taskId?: string;
  metadata?: Record<string, unknown>;
  id?: string;
  createdAt?: Date;
}

export interface UpsertWorkspaceInput {
  id: string;
  requestId: string;
  rootPath: string;
  status?: AgencyWorkspace['status'];
  skillIds?: string[];
}

export interface InstallSkillInput {
  workspaceId: string;
  skillName: string;
  sourcePath: string;
  assignedToRole?: string;
  id?: string;
  installedAt?: Date;
}

export interface AgencyRuntimeRepository {
  getPlan(requestId: string): Promise<AgencyPlan | undefined>;
  installSkill(input: InstallSkillInput): Promise<AgencySkillInstallation>;
  listObservations(filter?: { requestId?: string; limit?: number }): Promise<AgencyObservation[]>;
  listWorkspaceSkills(workspaceId: string): Promise<AgencySkillInstallation[]>;
  recordObservation(input: RecordObservationInput): Promise<AgencyObservation>;
  savePlan(plan: AgencyPlan): Promise<void>;
  upsertWorkspace(input: UpsertWorkspaceInput): Promise<AgencyWorkspace>;
}

export interface AgentConfig {
  name: string;
  capabilities: string[];
  configuration?: {
    maxConcurrentTasks?: number;
    timeoutMinutes?: number;
    retryPolicy?: {
      maxRetries: number;
      backoffMs: number;
    };
  };
  metadata?: Partial<AgentMetadata>;
}

export interface AgentState {
  id: string;
  status: 'idle' | 'processing' | 'error' | 'offline';
  currentTask?: string;
  memoryUsage: number;
  cpuUsage: number;
  lastHeartbeat: Date;
}

export interface Agent {
  id: string;
  tenantId?: string;
  name: string;
  type: AgentType;
  status: AgentStatus;
  capabilities: string[];
  configuration: {
    maxConcurrentTasks: number;
    timeoutMinutes: number;
    retryPolicy: {
      maxRetries: number;
      backoffMs: number;
    };
  };
  metadata: AgentMetadata;
}

export type AgentType =
  | 'project-manager'
  | 'frontend'
  | 'backend'
  | 'designer'
  | 'research'
  | 'social'
  | 'qa';

export type AgentStatus =
  | 'active'
  | 'idle'
  | 'processing'
  | 'error'
  | 'offline'
  | 'initializing'
  | 'ready'
  | 'working'
  | 'busy'
  | 'inactive'
  | 'loading'
  | 'configuring'
  | 'connecting'
  | 'testing';

export interface AgentMetadata {
  version: string;
  lastUpdated: Date;
  createdAt: Date;
  performanceMetrics: {
    tasksCompleted: number;
    averageExecutionTime: number;
    successRate: number;
  };
  projectId?: string;
  teamRole?: string;
}

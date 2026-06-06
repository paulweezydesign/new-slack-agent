import type { AgentStatus, ProjectUpdate } from './server';

type CanonicalSocketServer = {
  emit: (event: string, data: unknown) => void;
};

const emitRealtimeEvent = (event: string, data: unknown) => {
  const io = (globalThis as typeof globalThis & { io?: CanonicalSocketServer }).io;
  if (io) {
    io.emit(event, data);
  }
};

export interface TaskMasterEvent {
  type: 'task-start' | 'task-progress' | 'task-complete' | 'task-error' | 'agent-deploy' | 'agent-status';
  taskId?: string;
  agentId: string;
  agentName: string;
  progress: number;
  status: string;
  message?: string;
  timestamp: number;
  metadata?: Record<string, any>;
}

export class TaskMasterWebSocketIntegration {
  private static instance: TaskMasterWebSocketIntegration;
  private agentMap = new Map<string, AgentStatus>();
  private projectMap = new Map<string, ProjectUpdate>();

  private constructor() {
    // Private constructor for singleton
  }

  static getInstance(): TaskMasterWebSocketIntegration {
    if (!TaskMasterWebSocketIntegration.instance) {
      TaskMasterWebSocketIntegration.instance = new TaskMasterWebSocketIntegration();
    }
    return TaskMasterWebSocketIntegration.instance;
  }

  // Handle Task Master events and convert to WebSocket updates
  handleTaskMasterEvent(event: TaskMasterEvent) {
    switch (event.type) {
      case 'agent-deploy':
        this.handleAgentDeploy(event);
        break;
      case 'agent-status':
        this.handleAgentStatus(event);
        break;
      case 'task-start':
        this.handleTaskStart(event);
        break;
      case 'task-progress':
        this.handleTaskProgress(event);
        break;
      case 'task-complete':
        this.handleTaskComplete(event);
        break;
      case 'task-error':
        this.handleTaskError(event);
        break;
    }
  }

  private handleAgentDeploy(event: TaskMasterEvent) {
    const agentStatus: AgentStatus = {
      id: event.agentId,
      name: event.agentName,
      status: 'idle',
      progress: 0,
      currentTask: 'Agent deployed and ready',
      lastUpdate: event.timestamp
    };

    this.agentMap.set(event.agentId, agentStatus);
    emitRealtimeEvent('agent:status_changed', agentStatus);
  }

  private handleAgentStatus(event: TaskMasterEvent) {
    const existingAgent = this.agentMap.get(event.agentId);
    
    const agentStatus: AgentStatus = {
      id: event.agentId,
      name: event.agentName,
      status: event.status as 'idle' | 'processing' | 'completed' | 'error',
      progress: event.progress,
      currentTask: event.message || existingAgent?.currentTask || 'Unknown task',
      lastUpdate: event.timestamp
    };

    this.agentMap.set(event.agentId, agentStatus);
    emitRealtimeEvent('agent:status_changed', agentStatus);
  }

  private handleTaskStart(event: TaskMasterEvent) {
    const agentStatus: AgentStatus = {
      id: event.agentId,
      name: event.agentName,
      status: 'processing',
      progress: 0,
      currentTask: event.message || `Task ${event.taskId} started`,
      lastUpdate: event.timestamp
    };

    this.agentMap.set(event.agentId, agentStatus);
    emitRealtimeEvent('agent:status_changed', agentStatus);

    // Also broadcast task-specific update
    emitRealtimeEvent('task:updated', {
      taskId: event.taskId,
      agentId: event.agentId,
      status: 'started',
      message: event.message,
      timestamp: event.timestamp
    });
  }

  private handleTaskProgress(event: TaskMasterEvent) {
    const agentStatus: AgentStatus = {
      id: event.agentId,
      name: event.agentName,
      status: 'processing',
      progress: event.progress,
      currentTask: event.message || `Task ${event.taskId} in progress`,
      lastUpdate: event.timestamp
    };

    this.agentMap.set(event.agentId, agentStatus);
    emitRealtimeEvent('agent:status_changed', agentStatus);

    // Also broadcast task-specific update
    emitRealtimeEvent('task:updated', {
      taskId: event.taskId,
      agentId: event.agentId,
      status: 'progress',
      progress: event.progress,
      message: event.message,
      timestamp: event.timestamp
    });
  }

  private handleTaskComplete(event: TaskMasterEvent) {
    const agentStatus: AgentStatus = {
      id: event.agentId,
      name: event.agentName,
      status: 'completed',
      progress: 100,
      currentTask: event.message || `Task ${event.taskId} completed`,
      lastUpdate: event.timestamp
    };

    this.agentMap.set(event.agentId, agentStatus);
    emitRealtimeEvent('agent:status_changed', agentStatus);

    // Also broadcast task-specific update
    emitRealtimeEvent('task:updated', {
      taskId: event.taskId,
      agentId: event.agentId,
      status: 'completed',
      message: event.message,
      timestamp: event.timestamp
    });
  }

  private handleTaskError(event: TaskMasterEvent) {
    const agentStatus: AgentStatus = {
      id: event.agentId,
      name: event.agentName,
      status: 'error',
      progress: event.progress,
      currentTask: event.message || `Task ${event.taskId} failed`,
      lastUpdate: event.timestamp
    };

    this.agentMap.set(event.agentId, agentStatus);
    emitRealtimeEvent('agent:status_changed', agentStatus);

    // Also broadcast task-specific update
    emitRealtimeEvent('task:updated', {
      taskId: event.taskId,
      agentId: event.agentId,
      status: 'error',
      message: event.message,
      timestamp: event.timestamp
    });
  }

  // Simulate agent deployment (for testing)
  simulateAgentDeployment(agents: Array<{ id: string; name: string; focus: string }>) {
    agents.forEach(agent => {
      this.handleTaskMasterEvent({
        type: 'agent-deploy',
        agentId: agent.id,
        agentName: agent.name,
        progress: 0,
        status: 'deployed',
        message: `Agent deployed: ${agent.focus}`,
        timestamp: Date.now()
      });
    });
  }

  // Simulate task progress (for testing)
  simulateTaskProgress(taskId: string, agentId: string, agentName: string, progress: number, message: string) {
    this.handleTaskMasterEvent({
      type: 'task-progress',
      taskId,
      agentId,
      agentName,
      progress,
      status: 'processing',
      message,
      timestamp: Date.now()
    });
  }

  // Get current agent statuses
  getCurrentAgentStatuses(): AgentStatus[] {
    return Array.from(this.agentMap.values());
  }

  // Get current project updates
  getCurrentProjectUpdates(): ProjectUpdate[] {
    return Array.from(this.projectMap.values());
  }

  // Clear all data (for testing)
  clearAll() {
    this.agentMap.clear();
    this.projectMap.clear();
  }
}

export const taskMasterWS = TaskMasterWebSocketIntegration.getInstance();
export default taskMasterWS;

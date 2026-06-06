/**
 * WebSocket Event Schema Definitions
 * 
 * This file defines the standardized data structures and event formats
 * used for real-time communication between client and server.
 */

// Base event interface
export interface BaseEvent {
  id: string;
  type: string;
  timestamp: number;
  version: string;
  source: 'client' | 'server' | 'agent' | 'system';
  tenantId?: string;
  userId?: string;
  sessionId?: string;
}

// Message envelope for all WebSocket communications
export interface WebSocketMessage<T = any> extends BaseEvent {
  data: T;
  metadata?: {
    correlationId?: string;
    requestId?: string;
    priority?: 'low' | 'normal' | 'high' | 'critical';
    ttl?: number; // Time to live in milliseconds
    retryable?: boolean;
    encrypted?: boolean;
  };
}

// Agent-related events
export interface AgentEvent extends BaseEvent {
  agentId: string;
  agentName: string;
  agentType: 'frontend' | 'backend' | 'qa' | 'devops' | 'security' | 'research' | 'design';
}

export interface AgentStatusUpdateEvent extends AgentEvent {
  type: 'agent.status.updated';
  data: {
    status: 'idle' | 'initializing' | 'processing' | 'waiting' | 'completed' | 'error' | 'terminated';
    progress: number; // 0-100
    currentTask?: string;
    subTask?: string;
    estimatedCompletion?: number; // timestamp
    metrics?: {
      tasksCompleted: number;
      tasksInProgress: number;
      totalTasks: number;
      averageTaskTime: number;
      errorRate: number;
    };
    health?: {
      cpuUsage: number;
      memoryUsage: number;
      responseTime: number;
      uptime: number;
    };
    lastError?: {
      message: string;
      code: string;
      timestamp: number;
      severity: 'low' | 'medium' | 'high' | 'critical';
    };
  };
}

export interface AgentTaskAssignedEvent extends AgentEvent {
  type: 'agent.task.assigned';
  data: {
    taskId: string;
    taskType: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    estimatedDuration: number;
    dependencies: string[];
    parameters: Record<string, any>;
  };
}

export interface AgentTaskCompletedEvent extends AgentEvent {
  type: 'agent.task.completed';
  data: {
    taskId: string;
    result: 'success' | 'failure' | 'partial';
    output?: any;
    duration: number;
    metrics?: {
      linesOfCode?: number;
      filesModified?: number;
      testsRun?: number;
      issuesFound?: number;
    };
    nextRecommendedAction?: string;
  };
}

export interface AgentCommunicationEvent extends AgentEvent {
  type: 'agent.communication';
  data: {
    targetAgentId?: string;
    targetAgentType?: string;
    messageType: 'request' | 'response' | 'notification' | 'broadcast';
    content: any;
    requiresResponse: boolean;
    conversationId?: string;
  };
}

// Project-related events
export interface ProjectEvent extends BaseEvent {
  projectId: string;
  projectName: string;
}

export interface ProjectStatusUpdateEvent extends ProjectEvent {
  type: 'project.status.updated';
  data: {
    status: 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled';
    progress: number; // 0-100
    phase: string;
    milestones: {
      id: string;
      name: string;
      status: 'pending' | 'in_progress' | 'completed' | 'overdue';
      dueDate?: number;
      completedDate?: number;
    }[];
    metrics: {
      totalTasks: number;
      completedTasks: number;
      activeTasks: number;
      blockedTasks: number;
      overdueTasks: number;
    };
    team: {
      agentId: string;
      role: string;
      status: string;
      workload: number; // 0-100
    }[];
    timeline: {
      startDate: number;
      estimatedEndDate: number;
      actualEndDate?: number;
      lastUpdate: number;
    };
  };
}

export interface ProjectResourceUpdateEvent extends ProjectEvent {
  type: 'project.resource.updated';
  data: {
    resourceType: 'agent' | 'compute' | 'storage' | 'api_quota';
    resourceId: string;
    allocation: {
      requested: number;
      allocated: number;
      used: number;
      available: number;
      unit: string;
    };
    utilizationMetrics: {
      efficiency: number; // 0-100
      waste: number; // 0-100
      optimization_suggestions: string[];
    };
  };
}

// Task-related events
export interface TaskEvent extends BaseEvent {
  taskId: string;
  projectId?: string;
}

export interface TaskStatusUpdateEvent extends TaskEvent {
  type: 'task.status.updated';
  data: {
    status: 'pending' | 'assigned' | 'in_progress' | 'review' | 'completed' | 'failed' | 'cancelled';
    assigneeId?: string;
    assigneeType?: 'human' | 'agent';
    progress: number; // 0-100
    priority: 'low' | 'medium' | 'high' | 'urgent';
    tags: string[];
    estimatedHours?: number;
    actualHours?: number;
    blockers?: {
      id: string;
      description: string;
      severity: 'low' | 'medium' | 'high';
      createdAt: number;
    }[];
    dependencies: {
      taskId: string;
      type: 'blocks' | 'depends_on' | 'relates_to';
      status: 'resolved' | 'pending' | 'blocked';
    }[];
  };
}

export interface TaskOutputEvent extends TaskEvent {
  type: 'task.output.generated';
  data: {
    outputType: 'code' | 'documentation' | 'test' | 'analysis' | 'report' | 'artifact';
    content: any;
    format: string;
    size: number;
    checksum?: string;
    metadata: {
      language?: string;
      framework?: string;
      version?: string;
      author: string;
      reviewRequired: boolean;
      qualityScore?: number; // 0-100
    };
    location: {
      path?: string;
      url?: string;
      repository?: string;
      branch?: string;
      commit?: string;
    };
  };
}

// System-related events
export interface SystemEvent extends BaseEvent {
  type: 'system.health' | 'system.metrics' | 'system.alert' | 'system.maintenance';
}

export interface SystemHealthEvent extends SystemEvent {
  type: 'system.health';
  data: {
    overall: 'healthy' | 'degraded' | 'critical' | 'down';
    components: {
      name: string;
      status: 'healthy' | 'degraded' | 'critical' | 'down';
      lastCheck: number;
      responseTime?: number;
      errorRate?: number;
      details?: string;
    }[];
    performance: {
      avgResponseTime: number;
      throughput: number;
      errorRate: number;
      availability: number; // 0-100
    };
    capacity: {
      cpu: number; // 0-100
      memory: number; // 0-100
      storage: number; // 0-100
      bandwidth: number; // 0-100
      activeConnections: number;
      maxConnections: number;
    };
  };
}

export interface SystemMetricsEvent extends SystemEvent {
  type: 'system.metrics';
  data: {
    connections: {
      total: number;
      active: number;
      idle: number;
      failed: number;
    };
    agents: {
      total: number;
      active: number;
      idle: number;
      error: number;
      byType: Record<string, number>;
    };
    projects: {
      total: number;
      active: number;
      completed: number;
      on_hold: number;
    };
    tasks: {
      total: number;
      pending: number;
      in_progress: number;
      completed: number;
      failed: number;
    };
    throughput: {
      messagesPerSecond: number;
      tasksPerHour: number;
      projectsPerDay: number;
    };
    latency: {
      p50: number;
      p95: number;
      p99: number;
      max: number;
    };
  };
}

export interface SystemAlertEvent extends SystemEvent {
  type: 'system.alert';
  data: {
    alertId: string;
    severity: 'info' | 'warning' | 'error' | 'critical';
    category: 'performance' | 'security' | 'availability' | 'capacity' | 'compliance';
    title: string;
    description: string;
    affectedComponents: string[];
    metrics: Record<string, number>;
    recommendations: string[];
    autoResolved: boolean;
    acknowledgmentRequired: boolean;
    escalationLevel: number;
    tags: string[];
  };
}

// User interaction events
export interface UserEvent extends BaseEvent {
  type: 'user.connected' | 'user.disconnected' | 'user.action' | 'user.presence';
}

export interface UserConnectedEvent extends UserEvent {
  type: 'user.connected';
  data: {
    userAgent: string;
    ipAddress: string;
    location?: {
      country: string;
      region: string;
      city: string;
    };
    device: {
      type: 'desktop' | 'tablet' | 'mobile';
      os: string;
      browser: string;
    };
    preferences: {
      theme: 'light' | 'dark' | 'auto';
      language: string;
      timezone: string;
      notifications: boolean;
    };
  };
}

export interface UserActionEvent extends UserEvent {
  type: 'user.action';
  data: {
    action: string;
    target: {
      type: 'agent' | 'project' | 'task' | 'dashboard' | 'settings';
      id: string;
      name?: string;
    };
    parameters: Record<string, any>;
    context: {
      page: string;
      component: string;
      workflow?: string;
    };
    outcome: 'success' | 'failure' | 'cancelled' | 'pending';
    duration?: number;
  };
}

// Real-time collaboration events
export interface CollaborationEvent extends BaseEvent {
  type: 'collaboration.cursor' | 'collaboration.edit' | 'collaboration.comment' | 'collaboration.share';
}

export interface CursorUpdateEvent extends CollaborationEvent {
  type: 'collaboration.cursor';
  data: {
    documentId: string;
    position: {
      line: number;
      column: number;
      selection?: {
        start: { line: number; column: number };
        end: { line: number; column: number };
      };
    };
    userInfo: {
      name: string;
      avatar?: string;
      color: string;
    };
  };
}

// Notification events
export interface NotificationEvent extends BaseEvent {
  type: 'notification.send' | 'notification.read' | 'notification.dismissed';
}

export interface NotificationSendEvent extends NotificationEvent {
  type: 'notification.send';
  data: {
    notificationId: string;
    category: 'info' | 'success' | 'warning' | 'error' | 'agent' | 'project' | 'task';
    title: string;
    message: string;
    actions?: {
      id: string;
      label: string;
      url?: string;
      action?: string;
    }[];
    persistence: 'temporary' | 'persistent' | 'until_action';
    channels: ('in_app' | 'email' | 'slack' | 'webhook')[];
    urgency: 'low' | 'normal' | 'high' | 'critical';
    expiry?: number; // timestamp
  };
}

// Integration events
export interface IntegrationEvent extends BaseEvent {
  type: 'integration.connected' | 'integration.disconnected' | 'integration.sync' | 'integration.error';
  integrationId: string;
  integrationType: string;
}

export interface IntegrationSyncEvent extends IntegrationEvent {
  type: 'integration.sync';
  data: {
    direction: 'inbound' | 'outbound' | 'bidirectional';
    entityType: string;
    syncedCount: number;
    failedCount: number;
    duration: number;
    lastSyncTime: number;
    nextSyncTime?: number;
    conflicts?: {
      entityId: string;
      conflictType: string;
      resolution: 'manual' | 'auto_local' | 'auto_remote';
    }[];
  };
}

// Error events
export interface ErrorEvent extends BaseEvent {
  type: 'error.client' | 'error.server' | 'error.agent' | 'error.integration';
}

export interface ClientErrorEvent extends ErrorEvent {
  type: 'error.client';
  data: {
    errorType: 'javascript' | 'network' | 'validation' | 'permission' | 'timeout';
    message: string;
    stack?: string;
    url: string;
    line?: number;
    column?: number;
    userAgent: string;
    reproduction?: {
      steps: string[];
      expectedResult: string;
      actualResult: string;
    };
  };
}

// Event union types for type safety
export type WebSocketEventType = 
  | AgentStatusUpdateEvent
  | AgentTaskAssignedEvent
  | AgentTaskCompletedEvent
  | AgentCommunicationEvent
  | ProjectStatusUpdateEvent
  | ProjectResourceUpdateEvent
  | TaskStatusUpdateEvent
  | TaskOutputEvent
  | SystemHealthEvent
  | SystemMetricsEvent
  | SystemAlertEvent
  | UserConnectedEvent
  | UserActionEvent
  | CursorUpdateEvent
  | NotificationSendEvent
  | IntegrationSyncEvent
  | ClientErrorEvent;

// Event validation schemas
export const EventValidators = {
  isValidEventType: (type: string): boolean => {
    const validTypes = [
      'agent.status.updated',
      'agent.task.assigned',
      'agent.task.completed',
      'agent.communication',
      'project.status.updated',
      'project.resource.updated',
      'task.status.updated',
      'task.output.generated',
      'system.health',
      'system.metrics',
      'system.alert',
      'user.connected',
      'user.disconnected',
      'user.action',
      'collaboration.cursor',
      'collaboration.edit',
      'notification.send',
      'integration.sync',
      'error.client',
      'error.server'
    ];
    return validTypes.includes(type);
  },

  validateBaseEvent: (event: Partial<BaseEvent>): boolean => {
    return !!(
      event.id &&
      event.type &&
      event.timestamp &&
      event.version &&
      event.source &&
      EventValidators.isValidEventType(event.type)
    );
  },

  validateWebSocketMessage: (message: Partial<WebSocketMessage>): boolean => {
    return !!(
      EventValidators.validateBaseEvent(message) &&
      message.data !== undefined
    );
  }
};

// Event factory functions
export const EventFactory = {
  createAgentStatusUpdate: (
    agentId: string,
    agentName: string,
    agentType: AgentEvent['agentType'],
    status: AgentStatusUpdateEvent['data']['status'],
    progress: number,
    tenantId?: string,
    userId?: string
  ): AgentStatusUpdateEvent => ({
    id: `agent_status_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    type: 'agent.status.updated',
    timestamp: Date.now(),
    version: '1.0',
    source: 'agent',
    tenantId,
    userId,
    agentId,
    agentName,
    agentType,
    data: {
      status,
      progress: Math.min(100, Math.max(0, progress))
    }
  }),

  createProjectStatusUpdate: (
    projectId: string,
    projectName: string,
    status: ProjectStatusUpdateEvent['data']['status'],
    progress: number,
    tenantId?: string,
    userId?: string
  ): ProjectStatusUpdateEvent => ({
    id: `project_status_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    type: 'project.status.updated',
    timestamp: Date.now(),
    version: '1.0',
    source: 'system',
    tenantId,
    userId,
    projectId,
    projectName,
    data: {
      status,
      progress: Math.min(100, Math.max(0, progress)),
      phase: 'development',
      milestones: [],
      metrics: {
        totalTasks: 0,
        completedTasks: 0,
        activeTasks: 0,
        blockedTasks: 0,
        overdueTasks: 0
      },
      team: [],
      timeline: {
        startDate: Date.now(),
        estimatedEndDate: Date.now() + (30 * 24 * 60 * 60 * 1000),
        lastUpdate: Date.now()
      }
    }
  }),

  createSystemAlert: (
    severity: SystemAlertEvent['data']['severity'],
    category: SystemAlertEvent['data']['category'],
    title: string,
    description: string
  ): SystemAlertEvent => ({
    id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    type: 'system.alert',
    timestamp: Date.now(),
    version: '1.0',
    source: 'system',
    data: {
      alertId: `alert_${Date.now()}`,
      severity,
      category,
      title,
      description,
      affectedComponents: [],
      metrics: {},
      recommendations: [],
      autoResolved: false,
      acknowledgmentRequired: severity === 'critical',
      escalationLevel: severity === 'critical' ? 3 : severity === 'error' ? 2 : 1,
      tags: []
    }
  })
};

// Event filtering and routing
export class EventRouter {
  private handlers = new Map<string, ((event: WebSocketEventType) => void)[]>();

  subscribe(eventType: string, handler: (event: WebSocketEventType) => void): () => void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, []);
    }
    this.handlers.get(eventType)!.push(handler);

    // Return unsubscribe function
    return () => {
      const handlers = this.handlers.get(eventType);
      if (handlers) {
        const index = handlers.indexOf(handler);
        if (index > -1) {
          handlers.splice(index, 1);
        }
      }
    };
  }

  emit(event: WebSocketEventType): void {
    const handlers = this.handlers.get(event.type);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(event);
        } catch (error) {
          console.error(`Error in event handler for ${event.type}:`, error);
        }
      });
    }
  }

  unsubscribeAll(eventType?: string): void {
    if (eventType) {
      this.handlers.delete(eventType);
    } else {
      this.handlers.clear();
    }
  }
}

export default {
  EventValidators,
  EventFactory,
  EventRouter
};
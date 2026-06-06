'use client';

import { useEffect, useState, useCallback } from 'react';
import type { Socket } from 'socket.io-client';
import { useSocket } from '@/lib/socket/useSocket';
import type { AgentStatus, ProjectUpdate, WebSocketMessage } from './server';

interface UseWebSocketReturn {
  socket: Socket | null;
  isConnected: boolean;
  agentStatuses: AgentStatus[];
  projectUpdates: ProjectUpdate[];
  connectionMetrics: {
    latency: number;
    reconnectCount: number;
    lastPing: number;
  };
  sendMessage: (type: string, data: any) => void;
  joinRoom: (roomId: string) => void;
  leaveRoom: (roomId: string) => void;
  requestSync: () => void;
  getConnectionQuality: () => 'excellent' | 'good' | 'poor' | 'offline';
}

export const useWebSocket = (
  _serverUrl: string = process.env.NEXT_PUBLIC_WS_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
): UseWebSocketReturn => {
  const { socket, isConnected, reconnectAttempts, latency, emit, on } = useSocket();
  const [agentStatuses, setAgentStatuses] = useState<AgentStatus[]>([]);
  const [projectUpdates, setProjectUpdates] = useState<ProjectUpdate[]>([]);
  const [connectionMetrics, setConnectionMetrics] = useState({
    latency: 0,
    reconnectCount: 0,
    lastPing: Date.now()
  });

  const normalizeAgentStatus = useCallback((update: Partial<AgentStatus> & Record<string, any>): AgentStatus => {
    const progress =
      typeof update.progress === 'number'
        ? update.progress
        : typeof update.updates?.progress === 'number'
          ? update.updates.progress
          : 0;

    const rawStatus = update.status || update.updates?.status || 'idle';

    return {
      id: update.id || update.agentId || `agent-${Date.now()}`,
      name: update.name || update.agentName || update.agent?.name || 'Unknown agent',
      status: ['idle', 'processing', 'completed', 'error'].includes(rawStatus)
        ? rawStatus
        : 'idle',
      progress,
      currentTask: update.currentTask || update.message || update.updates?.currentTask || 'Awaiting update',
      lastUpdate:
        typeof update.lastUpdate === 'number'
          ? update.lastUpdate
          : typeof update.timestamp === 'number'
            ? update.timestamp
            : Date.now()
    };
  }, []);

  const normalizeProjectUpdate = useCallback((update: Partial<ProjectUpdate> & Record<string, any>): ProjectUpdate => ({
    id: update.id || update.projectId || `project-${Date.now()}`,
    name: update.name || update.projectName || update.project?.name || 'Project update',
    status: update.status || update.action || update.updates?.status || 'updated',
    progress:
      typeof update.progress === 'number'
        ? update.progress
        : typeof update.updates?.progress === 'number'
          ? update.updates.progress
          : 0,
    lastUpdate:
      typeof update.lastUpdate === 'number'
        ? update.lastUpdate
        : typeof update.timestamp === 'number'
          ? update.timestamp
          : Date.now(),
    agentUpdates: Array.isArray(update.agentUpdates) ? update.agentUpdates : []
  }), []);

  const upsertAgentStatus = useCallback((update: Partial<AgentStatus> & Record<string, any>) => {
    const normalized = normalizeAgentStatus(update);
    setAgentStatuses((prev) => {
      const existing = prev.find((agent) => agent.id === normalized.id);
      if (!existing) {
        return [...prev, normalized];
      }

      return normalized.lastUpdate > existing.lastUpdate
        ? prev.map((agent) => (agent.id === normalized.id ? normalized : agent))
        : prev;
    });
  }, [normalizeAgentStatus]);

  const upsertProjectUpdate = useCallback((update: Partial<ProjectUpdate> & Record<string, any>) => {
    const normalized = normalizeProjectUpdate(update);
    setProjectUpdates((prev) => {
      const existing = prev.find((project) => project.id === normalized.id);
      if (!existing) {
        return [...prev, normalized];
      }

      return normalized.lastUpdate > existing.lastUpdate
        ? prev.map((project) => (project.id === normalized.id ? normalized : project))
        : prev;
    });
  }, [normalizeProjectUpdate]);

  const syncSimulationState = useCallback(async () => {
    try {
      const response = await fetch('/api/simulate/realtime', { cache: 'no-store' });
      if (!response.ok) {
        return;
      }

      const data = await response.json();
      if (Array.isArray(data.agents)) {
        setAgentStatuses(data.agents);
      }
      if (Array.isArray(data.projects)) {
        setProjectUpdates(data.projects);
      }
    } catch (error) {
      console.warn('Unable to sync simulation state:', error);
    }
  }, []);

  useEffect(() => {
    setConnectionMetrics({
      latency,
      reconnectCount: reconnectAttempts,
      lastPing: Date.now()
    });
  }, [latency, reconnectAttempts]);

  useEffect(() => {
    if (!isConnected) {
      return;
    }

    const unsubscribeAgentStatus = on('agent:status_changed', upsertAgentStatus);
    const unsubscribeLegacyAgentStatus = on('agent-status-updated', upsertAgentStatus);
    const unsubscribeProjectStatus = on('project:updated', upsertProjectUpdate);
    const unsubscribeLegacyProjectStatus = on('project-updated', upsertProjectUpdate);
    const unsubscribeTaskStatus = on('task:updated', (message: WebSocketMessage) => {
      console.log('📝 Task update:', message.data?.agentName || message.data?.agentId || 'unknown');
    });
    const unsubscribeLegacyTaskStatus = on('task-updated', (message: WebSocketMessage) => {
      console.log('📝 Task update:', message.data?.agentName || message.data?.agentId || 'unknown');
    });
    const unsubscribeConnectionQuality = on('connection-quality', (data: { latency: number }) => {
      setConnectionMetrics((prev) => ({
        ...prev,
        latency: data.latency,
        lastPing: Date.now()
      }));
    });
    const unsubscribeDataSync = on('data-sync', (data: { agents?: AgentStatus[]; projects?: ProjectUpdate[] }) => {
      if (Array.isArray(data.agents)) {
        setAgentStatuses(data.agents);
      }
      if (Array.isArray(data.projects)) {
        setProjectUpdates(data.projects);
      }
    });

    void syncSimulationState();

    return () => {
      unsubscribeAgentStatus();
      unsubscribeLegacyAgentStatus();
      unsubscribeProjectStatus();
      unsubscribeLegacyProjectStatus();
      unsubscribeTaskStatus();
      unsubscribeLegacyTaskStatus();
      unsubscribeConnectionQuality();
      unsubscribeDataSync();
    };
  }, [isConnected, on, syncSimulationState, upsertAgentStatus, upsertProjectUpdate]);

  const sendMessage = useCallback((type: string, data: any) => {
    if (socket && isConnected) {
      emit(type, data);
    }
  }, [socket, isConnected, emit]);

  const joinRoom = useCallback((roomId: string) => {
    if (!socket || !isConnected) {
      return;
    }

    if (roomId === 'dashboard') {
      emit('dashboard:subscribe_updates');
      void syncSimulationState();
      return;
    }

    emit('chat:join_conversation', { conversationId: roomId });
  }, [socket, isConnected, emit, syncSimulationState]);

  const leaveRoom = useCallback((roomId: string) => {
    if (!socket || !isConnected) {
      return;
    }

    if (roomId === 'dashboard') {
      emit('dashboard:unsubscribe_updates');
      return;
    }

    emit('chat:leave_conversation', { conversationId: roomId });
  }, [socket, isConnected, emit]);

  const requestSync = useCallback(() => {
    if (socket && isConnected) {
      emit('request-sync');
      void syncSimulationState();
    }
  }, [socket, isConnected, emit, syncSimulationState]);

  const getConnectionQuality = useCallback((): 'excellent' | 'good' | 'poor' | 'offline' => {
    if (!isConnected) return 'offline';
    
    const { latency } = connectionMetrics;
    if (latency < 100) return 'excellent';
    if (latency < 300) return 'good';
    if (latency < 1000) return 'poor';
    return 'offline';
  }, [isConnected, connectionMetrics]);

  return {
    socket,
    isConnected,
    agentStatuses,
    projectUpdates,
    connectionMetrics,
    sendMessage,
    joinRoom,
    leaveRoom,
    requestSync,
    getConnectionQuality
  };
};

export default useWebSocket;

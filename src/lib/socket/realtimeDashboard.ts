// @ts-nocheck
'use client';

import { useEffect, useCallback } from 'react';
import { useSocket, useDashboardSocket } from './useSocket';
import { useDashboardStore } from '@/stores/dashboardStore';

export const useRealtimeDashboard = () => {
  const { 
    isConnected, 
    on, 
    off, 
    emit 
  } = useSocket();
  
  const {
    subscribeToUpdates,
    unsubscribeFromUpdates
  } = useDashboardSocket();
  
  const {
    updateProject,
    updateTask,
    updateAgent,
    addProject,
    addTask,
    addAgent,
    setProjects,
    setTasks,
    setAgents
  } = useDashboardStore();

  // Subscribe to dashboard updates when connected
  useEffect(() => {
    if (isConnected) {
      subscribeToUpdates();
      
      return () => {
        unsubscribeFromUpdates();
      };
    }
  }, [isConnected, subscribeToUpdates, unsubscribeFromUpdates]);

  // Set up real-time event handlers
  useEffect(() => {
    if (!isConnected) return;

    // Project update handlers
    const handleProjectUpdated = (data: any) => {
      console.log('Project updated:', data);
      
      if (data.action === 'create') {
        addProject(data.project);
      } else if (data.action === 'update') {
        updateProject(data.projectId, data.updates);
      } else if (data.action === 'bulk_update') {
        setProjects(data.projects);
      }
    };

    // Task update handlers
    const handleTaskUpdated = (data: any) => {
      console.log('Task updated:', data);
      
      if (data.action === 'create') {
        addTask(data.task);
      } else if (data.action === 'update') {
        updateTask(data.taskId, data.updates);
      } else if (data.action === 'bulk_update') {
        setTasks(data.tasks);
      }
    };

    // Agent status change handlers
    const handleAgentStatusChanged = (data: any) => {
      console.log('Agent status changed:', data);
      
      if (data.action === 'create') {
        addAgent(data.agent);
      } else if (data.action === 'update') {
        updateAgent(data.agentId, data.updates);
      } else if (data.action === 'bulk_update') {
        setAgents(data.agents);
      }
    };

    // System notification handlers
    const handleSystemNotification = (data: any) => {
      console.log('System notification:', data);
      // Handle system-wide notifications
    };

    // Register event listeners
    on('project:updated', handleProjectUpdated);
    on('task:updated', handleTaskUpdated);
    on('agent:status_changed', handleAgentStatusChanged);
    on('notification:new', handleSystemNotification);

    return () => {
      off('project:updated', handleProjectUpdated);
      off('task:updated', handleTaskUpdated);
      off('agent:status_changed', handleAgentStatusChanged);
      off('notification:new', handleSystemNotification);
    };
  }, [isConnected, on, off, addProject, updateProject, setProjects, addTask, updateTask, setTasks, addAgent, updateAgent, setAgents]);

  // Methods to emit real-time updates
  const broadcastProjectUpdate = useCallback((projectId: string, updates: any, action: 'create' | 'update' = 'update') => {
    if (isConnected) {
      emit('project:update', {
        projectId,
        updates,
        action,
        timestamp: new Date()
      });
    }
  }, [isConnected, emit]);

  const broadcastTaskUpdate = useCallback((taskId: string, updates: any, action: 'create' | 'update' = 'update') => {
    if (isConnected) {
      emit('task:update', {
        taskId,
        updates,
        action,
        timestamp: new Date()
      });
    }
  }, [isConnected, emit]);

  const broadcastAgentStatusUpdate = useCallback((agentId: string, updates: any, action: 'create' | 'update' = 'update') => {
    if (isConnected) {
      emit('agent:status_update', {
        agentId,
        updates,
        action,
        timestamp: new Date()
      });
    }
  }, [isConnected, emit]);

  return {
    isConnected,
    broadcastProjectUpdate,
    broadcastTaskUpdate,
    broadcastAgentStatusUpdate
  };
};

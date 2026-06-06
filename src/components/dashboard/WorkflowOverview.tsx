'use client';

import { useEffect, useState } from 'react';
import { useWorkflowData, useDashboardStore } from '@/stores/dashboardStore';
import { WorkflowOrchestrator } from '@/lib/workflow/WorkflowOrchestrator';
import { useSocketEvent, useDashboardSocket } from '@/lib/socket/useSocket';

export function WorkflowOverview() {
  const { isLoading } = useWorkflowData();
  const setWorkflows = useDashboardStore((state) => state.setWorkflows);
  const updateWorkflowMetrics = useDashboardStore((state) => state.updateWorkflowMetrics);
  const setLoadingState = useDashboardStore((state) => state.setLoadingState);
  const [orchestrator] = useState(() => new WorkflowOrchestrator());
  const { subscribeToUpdates } = useDashboardSocket();
  const [realtimeEvents, setRealtimeEvents] = useState<any[]>([]);

  useEffect(() => {
    const loadWorkflows = async () => {
      setLoadingState('isLoadingWorkflows', true);
      try {
        // For demo, we'll use the orchestrator to get workflows
        // const stats = orchestrator.getOrchestratorStatistics();
        // In a real implementation, you'd fetch actual workflows
        setWorkflows([]);
      } catch (error) {
        console.error('Failed to load workflows:', error);
      } finally {
        setLoadingState('isLoadingWorkflows', false);
      }
    };

    loadWorkflows();
    subscribeToUpdates();
  }, [orchestrator, setWorkflows, setLoadingState, subscribeToUpdates]);

  // Real-time workflow updates
  useSocketEvent('workflow:event', (data) => {
    const newEvent = {
      id: Date.now().toString(),
      type: data.type,
      workflowName: data.workflowName,
      timestamp: new Date(data.timestamp),
      phase: data.phase,
      status: data.status,
    };
    setRealtimeEvents(prev => [newEvent, ...prev.slice(0, 4)]); // Keep only 5 latest events
  }, []);

  useSocketEvent('workflow:metrics_updated', (data) => {
    updateWorkflowMetrics(data.workflowId, data.metrics);
  }, [updateWorkflowMetrics]);

  // Sample workflow data for demo
  const sampleWorkflowEvents = [
    {
      id: '1',
      type: 'workflow.started',
      workflowName: 'E-commerce Platform v2.0',
      timestamp: new Date(Date.now() - 5 * 60 * 1000), // 5 minutes ago
      phase: 'development',
      status: 'in-progress',
    },
    {
      id: '2',
      type: 'task.completed',
      workflowName: 'Mobile Banking App',
      timestamp: new Date(Date.now() - 15 * 60 * 1000), // 15 minutes ago
      phase: 'integration-testing',
      status: 'completed',
    },
    {
      id: '3',
      type: 'phase.completed',
      workflowName: 'Healthcare Portal',
      timestamp: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
      phase: 'design',
      status: 'completed',
    },
    {
      id: '4',
      type: 'task.failed',
      workflowName: 'Analytics Dashboard',
      timestamp: new Date(Date.now() - 45 * 60 * 1000), // 45 minutes ago
      phase: 'development',
      status: 'retry',
    },
    {
      id: '5',
      type: 'workflow.created',
      workflowName: 'Customer Support Portal',
      timestamp: new Date(Date.now() - 60 * 60 * 1000), // 1 hour ago
      phase: 'research-discovery',
      status: 'pending',
    },
  ];

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'workflow.started':
        return (
          <div className="bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-200 p-2 rounded-full">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
          </div>
        );
      case 'workflow.created':
        return (
          <div className="bg-green-100 text-green-600 dark:bg-green-900 dark:text-green-200 p-2 rounded-full">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
          </div>
        );
      case 'task.completed':
        return (
          <div className="bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-200 p-2 rounded-full">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        );
      case 'phase.completed':
        return (
          <div className="bg-purple-100 text-purple-600 dark:bg-purple-900 dark:text-purple-200 p-2 rounded-full">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        );
      case 'task.failed':
        return (
          <div className="bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-200 p-2 rounded-full">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
        );
      default:
        return (
          <div className="bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300 p-2 rounded-full">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        );
    }
  };

  const getEventDescription = (event: any) => {
    switch (event.type) {
      case 'workflow.started':
        return `Started workflow in ${event.phase} phase`;
      case 'workflow.created':
        return `New workflow created`;
      case 'task.completed':
        return `Task completed in ${event.phase} phase`;
      case 'phase.completed':
        return `${event.phase} phase completed successfully`;
      case 'task.failed':
        return `Task failed in ${event.phase} phase - retrying`;
      default:
        return `Workflow event: ${event.type}`;
    }
  };

  const formatTimeAgo = (timestamp: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - timestamp.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMins / 60);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return timestamp.toLocaleDateString();
  };

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Workflow Activity</h3>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 dark:bg-green-400 rounded-full animate-pulse"></div>
            <span className="text-sm text-gray-600 dark:text-gray-400">Live Updates</span>
          </div>
        </div>
      </div>

      <div className="p-6">
        {/* Display real-time events first, then sample events */}
        {[...realtimeEvents, ...sampleWorkflowEvents].length === 0 ? (
          <div className="text-center py-8">
            <svg className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">No workflow activity</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Workflow events will appear here as they happen.
            </p>
          </div>
        ) : (
          <div className="flow-root">
            <ul className="-mb-8">
              {[...realtimeEvents, ...sampleWorkflowEvents].slice(0, 5).map((event, eventIdx) => (
                <li key={event.id}>
                  <div className="relative pb-8">
                    {eventIdx !== [...realtimeEvents, ...sampleWorkflowEvents].slice(0, 5).length - 1 ? (
                      <span className="absolute top-10 left-5 -ml-px h-full w-0.5 bg-gray-200 dark:bg-gray-700" aria-hidden="true" />
                    ) : null}
                    <div className="relative flex items-start space-x-3">
                      <div className="relative">
                        {getEventIcon(event.type)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{event.workflowName}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{getEventDescription(event)}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-gray-500 dark:text-gray-400">{formatTimeAgo(event.timestamp)}</p>
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                              event.status === 'completed' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                              event.status === 'in-progress' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' :
                              event.status === 'retry' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                              'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                            }`}>
                              {event.status}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
        
        <div className="mt-6 text-center">
          <button className="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-medium">
            View all workflow activity →
          </button>
        </div>
      </div>
    </div>
  );
}
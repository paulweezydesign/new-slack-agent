'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useWebSocket } from '@/lib/websocket/useWebSocket';
import { 
  useSmartUpdates, 
  useRealtimePerformance, 
  analyzeConnectionQuality,
  useDebounce 
} from '@/lib/websocket/optimizedUpdates';
import { AgentStatus, ProjectUpdate } from '@/lib/websocket/server';

interface EnhancedRealTimeDashboardProps {
  className?: string;
  enablePerformanceMonitoring?: boolean;
  updateThrottleMs?: number;
  maxBatchSize?: number;
}

interface DashboardMetrics {
  totalUpdates: number;
  agentUpdates: number;
  projectUpdates: number;
  averageLatency: number;
  connectionQuality: string;
}

export function EnhancedRealTimeDashboard({ 
  className = '',
  enablePerformanceMonitoring = true,
  updateThrottleMs = 100,
  maxBatchSize = 20
}: EnhancedRealTimeDashboardProps) {
  const { 
    isConnected, 
    agentStatuses, 
    projectUpdates, 
    connectionMetrics,
    sendMessage, 
    joinRoom,
    requestSync,
    getConnectionQuality
  } = useWebSocket();
  
  const [optimizedAgentStatuses, setOptimizedAgentStatuses] = useState<AgentStatus[]>([]);
  const [optimizedProjectUpdates, setOptimizedProjectUpdates] = useState<ProjectUpdate[]>([]);
  const [dashboardMetrics, setDashboardMetrics] = useState<DashboardMetrics>({
    totalUpdates: 0,
    agentUpdates: 0,
    projectUpdates: 0,
    averageLatency: 0,
    connectionQuality: 'offline'
  });
  const [showPerformancePanel, setShowPerformancePanel] = useState(false);
  const [autoOptimize, setAutoOptimize] = useState(true);

  // Performance monitoring
  const { trackUpdate, getMetrics, reset: resetMetrics } = useRealtimePerformance();

  // Smart update batching for agents
  const { addUpdate: addAgentUpdate, flush: flushAgentUpdates } = useSmartUpdates<AgentStatus>(
    (updates) => {
      setOptimizedAgentStatuses(prev => {
        const updatedMap = new Map(prev.map(agent => [agent.id, agent]));
        
        updates.forEach(update => {
          const existing = updatedMap.get(update.id);
          if (!existing || update.lastUpdate > existing.lastUpdate) {
            updatedMap.set(update.id, update);
          }
        });
        
        return Array.from(updatedMap.values());
      });
      
      if (enablePerformanceMonitoring) {
        updates.forEach(() => trackUpdate('agent-update'));
      }
    },
    {
      batchDelay: updateThrottleMs,
      dedupeKey: (agent) => agent.id,
      maxBatchSize
    }
  );

  // Smart update batching for projects
  const { addUpdate: addProjectUpdate, flush: flushProjectUpdates } = useSmartUpdates<ProjectUpdate>(
    (updates) => {
      setOptimizedProjectUpdates(prev => {
        const updatedMap = new Map(prev.map(project => [project.id, project]));
        
        updates.forEach(update => {
          const existing = updatedMap.get(update.id);
          if (!existing || update.lastUpdate > existing.lastUpdate) {
            updatedMap.set(update.id, update);
          }
        });
        
        return Array.from(updatedMap.values());
      });
      
      if (enablePerformanceMonitoring) {
        updates.forEach(() => trackUpdate('project-update'));
      }
    },
    {
      batchDelay: updateThrottleMs,
      dedupeKey: (project) => project.id,
      maxBatchSize
    }
  );

  // Debounced metrics update
  const updateMetrics = useDebounce(() => {
    const performanceMetrics = getMetrics();
    const connectionQualityAnalysis = analyzeConnectionQuality(
      connectionMetrics.latency,
      connectionMetrics.reconnectCount,
      performanceMetrics.totalUpdates / (performanceMetrics.timeElapsed / 1000)
    );

    setDashboardMetrics({
      totalUpdates: performanceMetrics.totalUpdates,
      agentUpdates: performanceMetrics.metrics['agent-update']?.count || 0,
      projectUpdates: performanceMetrics.metrics['project-update']?.count || 0,
      averageLatency: connectionMetrics.latency,
      connectionQuality: connectionQualityAnalysis.quality
    });
  }, 1000);

  // Process incoming agent updates
  useEffect(() => {
    agentStatuses.forEach(agent => {
      addAgentUpdate(agent);
    });
    updateMetrics();
  }, [agentStatuses, addAgentUpdate, updateMetrics]);

  // Process incoming project updates
  useEffect(() => {
    projectUpdates.forEach(project => {
      addProjectUpdate(project);
    });
    updateMetrics();
  }, [projectUpdates, addProjectUpdate, updateMetrics]);

  // Auto-optimization based on connection quality
  useEffect(() => {
    if (!autoOptimize || !isConnected) return;

    const quality = getConnectionQuality();
    
    // Adjust update frequency based on connection quality
    if (quality === 'poor' || quality === 'offline') {
      // Reduce update frequency for poor connections
      flushAgentUpdates();
      flushProjectUpdates();
    }
  }, [isConnected, getConnectionQuality, autoOptimize, flushAgentUpdates, flushProjectUpdates]);

  // Join dashboard room on connection
  useEffect(() => {
    if (isConnected) {
      joinRoom('dashboard');
    }
  }, [isConnected, joinRoom]);

  // Computed metrics for display
  const computedMetrics = useMemo(() => {
    const activeAgents = optimizedAgentStatuses.filter(agent => agent.status === 'processing').length;
    const completedAgents = optimizedAgentStatuses.filter(agent => agent.status === 'completed').length;
    const errorAgents = optimizedAgentStatuses.filter(agent => agent.status === 'error').length;
    const idleAgents = optimizedAgentStatuses.filter(agent => agent.status === 'idle').length;

    const activeProjects = optimizedProjectUpdates.filter(project => project.name.includes('progress')).length;
    const completedProjects = optimizedProjectUpdates.filter(project => project.name.includes('completed')).length;

    return {
      agents: {
        total: optimizedAgentStatuses.length,
        active: activeAgents,
        completed: completedAgents,
        error: errorAgents,
        idle: idleAgents
      },
      projects: {
        total: optimizedProjectUpdates.length,
        active: activeProjects,
        completed: completedProjects
      }
    };
  }, [optimizedAgentStatuses, optimizedProjectUpdates]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'processing': return 'bg-blue-500';
      case 'completed': return 'bg-green-500';
      case 'error': return 'bg-red-500';
      case 'idle': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const getQualityColor = (quality: string) => {
    switch (quality) {
      case 'excellent': return 'text-green-600';
      case 'good': return 'text-blue-600';
      case 'poor': return 'text-yellow-600';
      case 'critical': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const handleManualSync = () => {
    flushAgentUpdates();
    flushProjectUpdates();
    requestSync();
    
    if (enablePerformanceMonitoring) {
      trackUpdate('manual-sync');
    }
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Enhanced Connection Status with Performance Metrics */}
      <div className={`p-4 border rounded-lg ${
        isConnected ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
      }`}>
        <div className="flex items-center justify-between mb-3">
          <div className={`flex items-center space-x-3 ${
            isConnected ? 'text-green-800' : 'text-red-800'
          }`}>
            <div className={`w-3 h-3 rounded-full ${
              isConnected ? 'bg-green-600 animate-pulse' : 'bg-red-600'
            }`} />
            <span className="font-medium">Real-time Dashboard</span>
            <span className={`text-sm px-2 py-1 rounded-full ${getQualityColor(dashboardMetrics.connectionQuality)} bg-white`}>
              {dashboardMetrics.connectionQuality}
            </span>
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowPerformancePanel(!showPerformancePanel)}
              className="px-3 py-1 text-xs bg-white border border-gray-300 rounded hover:bg-gray-50"
            >
              {showPerformancePanel ? 'Hide' : 'Show'} Metrics
            </button>
            <button
              onClick={() => setAutoOptimize(!autoOptimize)}
              className={`px-3 py-1 text-xs border rounded ${
                autoOptimize 
                  ? 'bg-blue-100 text-blue-700 border-blue-300'
                  : 'bg-white text-gray-700 border-gray-300'
              }`}
            >
              Auto-optimize: {autoOptimize ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={handleManualSync}
              className="px-3 py-1 text-xs bg-white border border-gray-300 rounded hover:bg-gray-50"
              disabled={!isConnected}
            >
              Sync Now
            </button>
          </div>
        </div>

        {/* Connection Details */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-gray-600">Latency:</span>
            <div className="font-medium">{connectionMetrics.latency}ms</div>
          </div>
          <div>
            <span className="text-gray-600">Reconnects:</span>
            <div className="font-medium">{connectionMetrics.reconnectCount}</div>
          </div>
          <div>
            <span className="text-gray-600">Updates/min:</span>
            <div className="font-medium">{dashboardMetrics.totalUpdates}</div>
          </div>
          <div>
            <span className="text-gray-600">Quality:</span>
            <div className={`font-medium ${getQualityColor(dashboardMetrics.connectionQuality)}`}>
              {dashboardMetrics.connectionQuality}
            </div>
          </div>
        </div>

        {/* Performance Panel */}
        {showPerformancePanel && (
          <div className="mt-4 p-3 bg-white rounded border">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-gray-900">Performance Metrics</h4>
              <button
                onClick={resetMetrics}
                className="px-2 py-1 text-xs text-red-600 border border-red-300 rounded hover:bg-red-50"
              >
                Reset
              </button>
            </div>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Agent Updates:</span>
                <div className="font-medium">{dashboardMetrics.agentUpdates}</div>
              </div>
              <div>
                <span className="text-gray-600">Project Updates:</span>
                <div className="font-medium">{dashboardMetrics.projectUpdates}</div>
              </div>
              <div>
                <span className="text-gray-600">Batch Size:</span>
                <div className="font-medium">{maxBatchSize}</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Optimized Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 border rounded-lg shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active Agents</p>
              <p className="text-2xl font-bold text-blue-900">{computedMetrics.agents.active}</p>
            </div>
            <div className="text-blue-600">⚡</div>
          </div>
          <p className="text-xs text-gray-500 mt-1">Currently processing tasks</p>
        </div>

        <div className="bg-white p-6 border rounded-lg shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Completed</p>
              <p className="text-2xl font-bold text-green-900">{computedMetrics.agents.completed}</p>
            </div>
            <div className="text-green-600">✅</div>
          </div>
          <p className="text-xs text-gray-500 mt-1">Tasks completed</p>
        </div>

        <div className="bg-white p-6 border rounded-lg shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Errors</p>
              <p className="text-2xl font-bold text-red-600">{computedMetrics.agents.error}</p>
            </div>
            <div className="text-red-600">⚠️</div>
          </div>
          <p className="text-xs text-gray-500 mt-1">Agents with errors</p>
        </div>

        <div className="bg-white p-6 border rounded-lg shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Agents</p>
              <p className="text-2xl font-bold text-gray-900">{computedMetrics.agents.total}</p>
            </div>
            <div className="text-gray-600">🤖</div>
          </div>
          <p className="text-xs text-gray-500 mt-1">All deployed agents</p>
        </div>
      </div>

      {/* Real-time Agent Status Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border rounded-lg shadow-sm">
          <div className="p-6 border-b">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Agent Status</h3>
              <span className="text-sm text-gray-500">
                Updated {optimizedAgentStatuses.length > 0 ? 'recently' : 'never'}
              </span>
            </div>
          </div>
          <div className="p-6 space-y-4 max-h-64 overflow-y-auto">
            {optimizedAgentStatuses.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No agents currently deployed
              </div>
            ) : (
              optimizedAgentStatuses.map((agent) => (
                <div key={agent.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${getStatusColor(agent.status)}`} />
                    <div>
                      <div className="font-medium">{agent.name}</div>
                      <div className="text-sm text-gray-500">{agent.currentTask}</div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-medium">{agent.progress}%</span>
                    <div className="w-16 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                        style={{ width: `${agent.progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white border rounded-lg shadow-sm">
          <div className="p-6 border-b">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Project Updates</h3>
              <span className="text-sm text-gray-500">
                {computedMetrics.projects.total} projects
              </span>
            </div>
          </div>
          <div className="p-6 space-y-4 max-h-64 overflow-y-auto">
            {optimizedProjectUpdates.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No project updates available
              </div>
            ) : (
              optimizedProjectUpdates.map((project) => (
                <div key={project.id} className="p-3 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-medium">{project.name}</div>
                    <span className="text-sm font-medium">{project.progress}%</span>
                  </div>
                  <div className="mb-2">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-green-600 h-2 rounded-full transition-all duration-300" 
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-sm text-gray-500">
                    Last update: {new Date(project.lastUpdate).toLocaleTimeString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default EnhancedRealTimeDashboard;
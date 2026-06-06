'use client';

import { useEffect, useState } from 'react';
import { useWebSocket } from '@/lib/websocket/useWebSocket';

interface RealTimeDashboardProps {
  className?: string;
}

export function RealTimeDashboard({ className }: RealTimeDashboardProps) {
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
  
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState(30);

  useEffect(() => {
    if (isConnected) {
      setConnectionStatus('connected');
      joinRoom('dashboard');
      setLastUpdate(new Date());
    } else {
      setConnectionStatus('disconnected');
    }
  }, [isConnected, joinRoom]);

  // Auto-refresh data periodically
  useEffect(() => {
    if (!autoRefresh || !isConnected) return;

    const interval = setInterval(() => {
      requestSync();
      setLastUpdate(new Date());
    }, refreshInterval * 1000);

    return () => clearInterval(interval);
  }, [autoRefresh, isConnected, refreshInterval, requestSync]);

  const activeAgents = agentStatuses.filter(agent => agent.status === 'processing').length;
  const completedAgents = agentStatuses.filter(agent => agent.status === 'completed').length;
  const errorAgents = agentStatuses.filter(agent => agent.status === 'error').length;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'processing': return 'bg-blue-500';
      case 'completed': return 'bg-green-500';
      case 'error': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'processing': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'error': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Enhanced Connection Status */}
      <div className={`p-4 border rounded-lg ${isConnected ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
        <div className="flex items-center justify-between">
          <div className={`flex items-center space-x-2 ${isConnected ? 'text-green-800' : 'text-red-800'}`}>
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-600' : 'bg-red-600'}`} />
            <span>Real-time connection: {connectionStatus}</span>
            {isConnected && (
              <span className="text-xs text-gray-600">
                ({getConnectionQuality()})
              </span>
            )}
          </div>
          
          <div className="flex items-center space-x-4 text-sm">
            {isConnected && (
              <>
                <span className="text-gray-600">
                  Latency: {connectionMetrics.latency}ms
                </span>
                <span className="text-gray-600">
                  Reconnects: {connectionMetrics.reconnectCount}
                </span>
                <button
                  onClick={() => setAutoRefresh(!autoRefresh)}
                  className={`px-2 py-1 rounded text-xs ${
                    autoRefresh 
                      ? 'bg-blue-100 text-blue-700 border border-blue-300'
                      : 'bg-gray-100 text-gray-700 border border-gray-300'
                  }`}
                >
                  Auto-refresh: {autoRefresh ? 'ON' : 'OFF'}
                </button>
                <button
                  onClick={() => {
                    requestSync();
                    setLastUpdate(new Date());
                  }}
                  className="px-2 py-1 rounded text-xs bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200"
                >
                  Sync Now
                </button>
              </>
            )}
          </div>
        </div>
        
        {lastUpdate && (
          <div className="mt-2 text-sm text-gray-600">
            Last update: {lastUpdate.toLocaleTimeString()}
            {autoRefresh && (
              <span className="ml-2">
                • Next in {refreshInterval}s
              </span>
            )}
          </div>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 border rounded-lg shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active Agents</p>
              <p className="text-2xl font-bold text-gray-900">{activeAgents}</p>
            </div>
            <div className="text-gray-400">👥</div>
          </div>
          <p className="text-xs text-gray-500 mt-1">Currently processing tasks</p>
        </div>

        <div className="bg-white p-6 border rounded-lg shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Completed</p>
              <p className="text-2xl font-bold text-gray-900">{completedAgents}</p>
            </div>
            <div className="text-gray-400">✅</div>
          </div>
          <p className="text-xs text-gray-500 mt-1">Tasks completed</p>
        </div>

        <div className="bg-white p-6 border rounded-lg shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Errors</p>
              <p className="text-2xl font-bold text-red-600">{errorAgents}</p>
            </div>
            <div className="text-gray-400">⚠️</div>
          </div>
          <p className="text-xs text-gray-500 mt-1">Agents with errors</p>
        </div>

        <div className="bg-white p-6 border rounded-lg shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Agents</p>
              <p className="text-2xl font-bold text-gray-900">{agentStatuses.length}</p>
            </div>
            <div className="text-gray-400">🤖</div>
          </div>
          <p className="text-xs text-gray-500 mt-1">All deployed agents</p>
        </div>
      </div>

      {/* Agent Status Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Agents */}
        <div className="bg-white border rounded-lg shadow-sm">
          <div className="p-6 border-b">
            <h3 className="text-lg font-semibold">Agent Status</h3>
            <p className="text-sm text-gray-500">Real-time agent activity and progress</p>
          </div>
          <div className="p-6 space-y-4">
            {agentStatuses.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No agents currently deployed
              </div>
            ) : (
              agentStatuses.map((agent) => (
                <div key={agent.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${getStatusColor(agent.status)}`} />
                    <div>
                      <div className="font-medium">{agent.name}</div>
                      <div className="text-sm text-gray-500">{agent.currentTask}</div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 text-xs rounded-full ${getStatusBadgeClass(agent.status)}`}>
                      {agent.status}
                    </span>
                    <div className="w-20">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full" 
                          style={{ width: `${agent.progress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Project Updates */}
        <div className="bg-white border rounded-lg shadow-sm">
          <div className="p-6 border-b">
            <h3 className="text-lg font-semibold">Project Updates</h3>
            <p className="text-sm text-gray-500">Real-time project progress and updates</p>
          </div>
          <div className="p-6 space-y-4">
            {projectUpdates.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No project updates available
              </div>
            ) : (
              projectUpdates.map((project) => (
                <div key={project.id} className="p-3 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-medium">{project.name}</div>
                    <span className="px-2 py-1 text-xs border rounded-full">{project.status}</span>
                  </div>
                  <div className="mb-2">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-green-600 h-2 rounded-full" 
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-sm text-gray-500">
                    Last update: {new Date(project.lastUpdate).toLocaleTimeString()}
                  </div>
                  {project.agentUpdates.length > 0 && (
                    <div className="mt-2 text-sm">
                      <span className="font-medium">Active agents: </span>
                      {project.agentUpdates.length}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default RealTimeDashboard;
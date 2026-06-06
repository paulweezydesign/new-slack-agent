'use client';

import { useState, useEffect } from 'react';
import { useAgentData, useTaskData, useDashboardStore } from '@/stores/dashboardStore';
import { clientAgentManager } from '@/lib/agents/ClientAgentManager';
import { useSocket } from '@/lib/socket/useSocket';
import { AgentCreationModal } from './AgentCreationModal';
import { TaskAssignmentModal } from './TaskAssignmentModal';
import { AgentPerformanceMetrics } from './AgentPerformanceMetrics';
import { AgentCommunication } from './AgentCommunication';
import type { Agent } from '@/types/agent';
import type { Task } from '@/types/project';

export function AgentManager() {
  const { agents, agentsByType, isLoading } = useAgentData();
  const { tasks } = useTaskData();
  const setAgents = useDashboardStore((state) => state.setAgents);
  const addAgent = useDashboardStore((state) => state.addAgent);
  const updateAgent = useDashboardStore((state) => state.updateAgent);
  const addTask = useDashboardStore((state) => state.addTask);
  const setLoadingState = useDashboardStore((state) => state.setLoadingState);
  const { isConnected, emit } = useSocket();
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showMetrics, setShowMetrics] = useState(false);
  const [showCommunication, setShowCommunication] = useState(false);
  
  // Debug log current agents state
  console.log('📊 AgentManager render: Current agents state:', {
    agentsLength: agents.length,
    agentsByType,
    isLoading,
    agents: agents.map(a => ({ id: a.id, name: a.name, type: a.type }))
  });

  useEffect(() => {
    const loadAgents = async () => {
      console.log('🚀 AgentManager: Starting to load agents...');
      setLoadingState('isLoadingAgents', true);
      try {
        const allAgents = await clientAgentManager.loadAgents();
        console.log('📊 AgentManager: Received agents from ClientAgentManager:', allAgents.length);
        console.log('📊 AgentManager: Agents data:', allAgents);
        
        setAgents(allAgents);
        console.log('✅ AgentManager: Set agents in store');
        
        const firstAgent = allAgents[0];
        if (firstAgent && !selectedAgent) {
          setSelectedAgent(firstAgent as Agent);
          console.log('✅ AgentManager: Set selected agent:', firstAgent.name);
        }
      } catch (error) {
        console.error('❌ AgentManager: Failed to load agents:', error);
      } finally {
        setLoadingState('isLoadingAgents', false);
        console.log('✅ AgentManager: Finished loading agents');
      }
    };

    loadAgents();
  }, [setAgents, setLoadingState, selectedAgent]);

  const filteredAgents = agents.filter(agent => {
    const typeMatch = filterType === 'all' || agent.type === filterType;
    const statusMatch = filterStatus === 'all' || agent.status === filterStatus;
    return typeMatch && statusMatch;
  });

  const agentTypes = Object.keys(agentsByType);
  const statusCounts = agents.reduce((acc, agent) => {
    acc[agent.status] = (acc[agent.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'idle': return 'bg-blue-100 text-blue-800';
      case 'processing': return 'bg-yellow-100 text-yellow-800';
      case 'error': return 'bg-red-100 text-red-800';
      case 'offline': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getAgentTypeIcon = (type: string) => {
    switch (type) {
      case 'project-manager':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        );
      case 'frontend':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
          </svg>
        );
      case 'backend':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2" />
          </svg>
        );
      case 'designer':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4z" />
          </svg>
        );
      case 'research':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        );
      case 'social':
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
          </svg>
        );
      default:
        return (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        );
    }
  };

  const handleAgentAction = async (action: string, agentId: string) => {
    try {
      // Log agent action for debugging
      if (process.env.NODE_ENV === 'development') {
        console.warn(`${action} agent ${agentId}`);
      }

      // Update agent status based on action
      let newStatus = agents.find(a => a.id === agentId)?.status || 'idle';
      if (action === 'start') newStatus = 'active';
      if (action === 'stop') newStatus = 'idle';
      if (action === 'restart') newStatus = 'active';

      updateAgent(agentId, { status: newStatus });
      
      // Broadcast real-time update
      if (isConnected) {
        emit('agent:status_update', {
          agentId,
          updates: { status: newStatus },
          action: 'update',
          timestamp: Date.now()
        });
      }
    } catch (error) {
      console.error(`Failed to ${action} agent:`, error);
    }
  };

  const handleAgentCreated = async (agent: Agent) => {
    console.log('🎆 AgentManager: Agent created callback received:', agent.name);
    addAgent(agent);
    
    // Refresh agents list from server to ensure sync
    try {
      console.log('🔄 Refreshing agents list from server...');
      const allAgents = await clientAgentManager.loadAgents();
      console.log('✅ Refreshed agents list:', allAgents.length, 'agents');
      setAgents(allAgents);
    } catch (error) {
      console.error('❌ Failed to refresh agents after creation:', error);
    }
  };

  const handleTaskAssigned = (task: Task) => {
    addTask(task);

    // Update the assigned agent's task count
    if (task.assignedAgent) {
      const agent = agents.find(a => a.id === task.assignedAgent);
      if (agent) {
        updateAgent(task.assignedAgent, {
          metadata: {
            ...agent.metadata,
            performanceMetrics: {
              ...agent.metadata.performanceMetrics,
              tasksCompleted: agent.metadata.performanceMetrics.tasksCompleted + (task.status === 'done' ? 1 : 0)
            }
          }
        });
      }
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <div className="h-96 bg-gray-200 rounded-lg"></div>
            </div>
            <div className="h-96 bg-gray-200 rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Real-time Connection Status */}
      <div className={`p-3 rounded-lg border-l-4 ${
        isConnected ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50'
      }`}>
        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 rounded-full ${
            isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'
          }`} />
          <span className="text-sm font-medium">
            Real-time updates: {isConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
      </div>

      {/* Header with Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Agents</p>
              <p className="text-2xl font-bold text-gray-900">{agents.length}</p>
            </div>
            <div className="text-blue-600">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active</p>
              <p className="text-2xl font-bold text-green-900">{statusCounts.active || 0}</p>
            </div>
            <div className="text-green-600">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Busy</p>
              <p className="text-2xl font-bold text-yellow-900">{statusCounts.busy || 0}</p>
            </div>
            <div className="text-yellow-600">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Inactive</p>
              <p className="text-2xl font-bold text-gray-900">{statusCounts.inactive || 0}</p>
            </div>
            <div className="text-gray-600">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 4h4.018a2 2 0 01.485.06l3.76.94m-7 10v5a2 2 0 002 2h.096c.5 0 .905-.405.905-.904 0-.715.211-1.413.608-2.008L17.707 9M8 4v2m8-2v2" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Agent List */}
        <div className="lg:col-span-2 bg-white border border-gray-200 rounded-lg">
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <h3 className="text-lg font-medium text-gray-900">Agents</h3>

              <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3 sm:justify-end">
                {/* Type Filter */}
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Types</option>
                  {agentTypes.map(type => (
                    <option key={type} value={type}>
                      {type.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())} ({agentsByType[type]})
                    </option>
                  ))}
                </select>

                {/* Status Filter */}
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active ({statusCounts.active || 0})</option>
                  <option value="busy">Busy ({statusCounts.busy || 0})</option>
                  <option value="idle">Idle ({statusCounts.idle || 0})</option>
                  <option value="processing">Processing ({statusCounts.processing || 0})</option>
                  <option value="error">Error ({statusCounts.error || 0})</option>
                </select>

                <button
                  onClick={() => setShowTaskModal(true)}
                  className="bg-green-600 text-white px-3 py-1 rounded-md text-sm font-medium hover:bg-green-700"
                  disabled={agents.length === 0}
                >
                  Assign Task
                </button>

                <button
                  onClick={() => setShowMetrics(!showMetrics)}
                  className="bg-purple-600 text-white px-3 py-1 rounded-md text-sm font-medium hover:bg-purple-700"
                >
                  {showMetrics ? 'Hide' : 'Show'} Metrics
                </button>

                <button
                  onClick={() => setShowCommunication(!showCommunication)}
                  className="bg-indigo-600 text-white px-3 py-1 rounded-md text-sm font-medium hover:bg-indigo-700"
                  disabled={agents.length < 2}
                >
                  {showCommunication ? 'Hide' : 'Show'} Messages
                </button>

                <button
                  onClick={() => setShowCreateModal(true)}
                  className="bg-blue-600 text-white px-3 py-1 rounded-md text-sm font-medium hover:bg-blue-700"
                >
                  Add Agent
                </button>
              </div>
            </div>
          </div>

          <div className="p-6">
            {filteredAgents.length === 0 ? (
              <div className="text-center py-8">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">No agents found</h3>
                <p className="mt-1 text-sm text-gray-500">
                  No agents match the current filters.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredAgents.map((agent) => (
                  <div
                    key={agent.id}
                    className={`flex items-center justify-between p-4 border rounded-lg cursor-pointer transition-colors ${selectedAgent?.id === agent.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    onClick={() => setSelectedAgent(agent)}
                  >
                    <div className="flex items-center space-x-4">
                      <div className="text-gray-600">
                        {getAgentTypeIcon(agent.type)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{agent.name}</p>
                        <p className="text-xs text-gray-500">{agent.type.replace('-', ' ')}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(agent.status)}`}>
                        {agent.status}
                      </span>

                      <div className="flex items-center space-x-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAgentAction('start', agent.id);
                          }}
                          className="text-green-600 hover:text-green-800 p-1"
                          title="Start Agent"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h8m-9 2a9 9 0 1118 0 9 9 0 01-18 0z" />
                          </svg>
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAgentAction('stop', agent.id);
                          }}
                          className="text-red-600 hover:text-red-800 p-1"
                          title="Stop Agent"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10h6v4H9z" />
                          </svg>
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAgentAction('restart', agent.id);
                          }}
                          className="text-blue-600 hover:text-blue-800 p-1"
                          title="Restart Agent"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Agent Details */}
        <div className="bg-white border border-gray-200 rounded-lg">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Agent Details</h3>
          </div>

          <div className="p-6">
            {selectedAgent ? (
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <div className="text-gray-600">
                    {getAgentTypeIcon(selectedAgent.type)}
                  </div>
                  <div>
                    <h4 className="text-lg font-medium text-gray-900">{selectedAgent.name}</h4>
                    <p className="text-sm text-gray-500">{selectedAgent.type.replace('-', ' ')}</p>
                  </div>
                </div>

                <div>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedAgent.status)}`}>
                    {selectedAgent.status}
                  </span>
                </div>

                <div>
                  <h5 className="text-sm font-medium text-gray-900 mb-2">Capabilities</h5>
                  <div className="space-y-1">
                    {selectedAgent.capabilities.map((capability, index) => (
                      <div key={index} className="text-sm text-gray-600 flex items-center">
                        <svg className="w-4 h-4 mr-2 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        {capability}
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h5 className="text-sm font-medium text-gray-900 mb-2">Configuration</h5>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-xs font-mono text-gray-600">
                      <div>ID: {selectedAgent.id}</div>
                      <div>Type: {selectedAgent.type}</div>
                      <div>Status: {selectedAgent.status}</div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-200">
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleAgentAction('start', selectedAgent.id)}
                      className="flex-1 bg-green-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-green-700"
                    >
                      Start
                    </button>
                    <button
                      onClick={() => handleAgentAction('stop', selectedAgent.id)}
                      className="flex-1 bg-red-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-red-700"
                    >
                      Stop
                    </button>
                    <button
                      onClick={() => handleAgentAction('restart', selectedAgent.id)}
                      className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-blue-700"
                    >
                      Restart
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-sm text-gray-500">Select an agent to view details</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Performance Metrics */}
      {showMetrics && (
        <AgentPerformanceMetrics
          agents={agents}
          tasks={tasks}
          className="mt-6"
        />
      )}

      {/* Agent Communication */}
      {showCommunication && (
        <div className="mt-6">
          <AgentCommunication agents={agents} />
        </div>
      )}

      {/* Modals */}
      <AgentCreationModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onAgentCreated={handleAgentCreated}
        tenantId="default-tenant"
        projectId="default-project"
      />

      <TaskAssignmentModal
        isOpen={showTaskModal}
        onClose={() => setShowTaskModal(false)}
        onTaskAssigned={handleTaskAssigned}
        agents={agents}
        projectId="default-project"
      />
    </div>
  );
}

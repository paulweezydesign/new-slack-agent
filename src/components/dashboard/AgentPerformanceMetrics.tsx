'use client';

import { useState, useMemo } from 'react';
import type { Agent } from '@/types/agent';
import type { Task } from '@/types/project';

interface AgentPerformanceMetricsProps {
  agents: Agent[];
  tasks: Task[];
  className?: string;
}

interface AgentMetrics {
  agent: Agent;
  activeTasks: number;
  completedTasks: number;
  totalTasks: number;
  averageCompletionTime: number;
  successRate: number;
  currentWorkload: number;
  efficiency: number;
  lastActivity: Date;
}

interface PerformanceFilter {
  sortBy: 'name' | 'efficiency' | 'completedTasks' | 'successRate' | 'workload';
  sortOrder: 'asc' | 'desc';
  agentType: string;
}

export function AgentPerformanceMetrics({ 
  agents, 
  tasks, 
  className = '' 
}: AgentPerformanceMetricsProps) {
  const [filter, setFilter] = useState<PerformanceFilter>({
    sortBy: 'efficiency',
    sortOrder: 'desc',
    agentType: 'all'
  });
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);

  // Calculate metrics for each agent
  const agentMetrics = useMemo(() => {
    return agents.map(agent => {
      const agentTasks = tasks.filter(task => task.assignedAgent === agent.id);
      const completedTasks = agentTasks.filter(task => task.status === 'done');
      const activeTasks = agentTasks.filter(task => 
        task.status === 'in_progress' || task.status === 'review'
      );
      
      // Calculate average completion time
      const completedTasksWithTime = completedTasks.filter(task => 
        task.actualHours && task.actualHours > 0
      );
      const averageCompletionTime = completedTasksWithTime.length > 0
        ? completedTasksWithTime.reduce((sum, task) => sum + (task.actualHours || 0), 0) / completedTasksWithTime.length
        : 0;

      // Calculate success rate
      const finishedTasks = agentTasks.filter(task => 
        task.status === 'done' || task.status === 'cancelled'
      );
      const successRate = finishedTasks.length > 0
        ? (completedTasks.length / finishedTasks.length) * 100
        : 100;

      // Calculate current workload (estimated hours of active tasks)
      const currentWorkload = activeTasks.reduce((sum, task) => 
        sum + (task.estimatedHours || 0), 0
      );

      // Calculate efficiency score (tasks completed vs time spent)
      const efficiency = completedTasks.length > 0 && averageCompletionTime > 0
        ? Math.min(100, (completedTasks.length / averageCompletionTime) * 10)
        : completedTasks.length > 0 ? 80 : 0;

      return {
        agent,
        activeTasks: activeTasks.length,
        completedTasks: completedTasks.length,
        totalTasks: agentTasks.length,
        averageCompletionTime,
        successRate,
        currentWorkload,
        efficiency,
        lastActivity: new Date(agent.metadata.lastUpdated)
      } as AgentMetrics;
    });
  }, [agents, tasks]);

  // Filter and sort metrics
  const filteredMetrics = useMemo(() => {
    let filtered = agentMetrics;

    // Filter by agent type
    if (filter.agentType !== 'all') {
      filtered = filtered.filter(metric => metric.agent.type === filter.agentType);
    }

    // Sort by selected criteria
    filtered.sort((a, b) => {
      let aValue, bValue;
      
      switch (filter.sortBy) {
        case 'name':
          aValue = a.agent.name.toLowerCase();
          bValue = b.agent.name.toLowerCase();
          break;
        case 'efficiency':
          aValue = a.efficiency;
          bValue = b.efficiency;
          break;
        case 'completedTasks':
          aValue = a.completedTasks;
          bValue = b.completedTasks;
          break;
        case 'successRate':
          aValue = a.successRate;
          bValue = b.successRate;
          break;
        case 'workload':
          aValue = a.currentWorkload;
          bValue = b.currentWorkload;
          break;
        default:
          return 0;
      }

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return filter.sortOrder === 'asc' 
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }
      
      return filter.sortOrder === 'asc' 
        ? (aValue as number) - (bValue as number)
        : (bValue as number) - (aValue as number);
    });

    return filtered;
  }, [agentMetrics, filter]);

  const getAgentTypeIcon = (type: string) => {
    switch (type) {
      case 'project-manager': return '📋';
      case 'frontend': return '🎨';
      case 'backend': return '⚙️';
      case 'designer': return '🎯';
      case 'research': return '🔍';
      case 'social': return '📱';
      default: return '👤';
    }
  };

  const getEfficiencyColor = (efficiency: number) => {
    if (efficiency >= 80) return 'text-green-600 bg-green-50 dark:text-green-400 dark:bg-green-900/20';
    if (efficiency >= 60) return 'text-yellow-600 bg-yellow-50 dark:text-yellow-400 dark:bg-yellow-900/20';
    if (efficiency >= 40) return 'text-orange-600 bg-orange-50 dark:text-orange-400 dark:bg-orange-900/20';
    return 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-900/20';
  };

  const getWorkloadColor = (workload: number) => {
    if (workload === 0) return 'text-gray-600 bg-gray-50 dark:text-gray-400 dark:bg-gray-800/50';
    if (workload <= 20) return 'text-green-600 bg-green-50 dark:text-green-400 dark:bg-green-900/20';
    if (workload <= 40) return 'text-yellow-600 bg-yellow-50 dark:text-yellow-400 dark:bg-yellow-900/20';
    return 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-900/20';
  };

  const agentTypes = [...new Set(agents.map(agent => agent.type))];

  return (
    <div className={`bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg ${className}`}>
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">Agent Performance Metrics</h3>
          
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={filter.agentType}
              onChange={(e) => setFilter(prev => ({ ...prev, agentType: e.target.value }))}
              className="text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-md px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Types</option>
              {agentTypes.map(type => (
                <option key={type} value={type}>
                  {type.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </option>
              ))}
            </select>

            <select
              value={filter.sortBy}
              onChange={(e) => setFilter(prev => ({ ...prev, sortBy: e.target.value as any }))}
              className="text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-md px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="efficiency">Sort by Efficiency</option>
              <option value="completedTasks">Sort by Completed Tasks</option>
              <option value="successRate">Sort by Success Rate</option>
              <option value="workload">Sort by Workload</option>
              <option value="name">Sort by Name</option>
            </select>

            <button
              onClick={() => setFilter(prev => ({ 
                ...prev, 
                sortOrder: prev.sortOrder === 'asc' ? 'desc' : 'asc' 
              }))}
              className="text-sm text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white px-2 py-1 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              {filter.sortOrder === 'asc' ? '↑' : '↓'}
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="p-6">
        {filteredMetrics.length === 0 ? (
          <div className="text-center py-8">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No metrics available</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {filter.agentType !== 'all' ? 'No agents of this type found.' : 'No agents available for analysis.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredMetrics.map((metric) => (
              <div
                key={metric.agent.id}
                className="border border-gray-200 dark:border-gray-700 dark:bg-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => setSelectedAgent(metric.agent)}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <span className="text-xl">{getAgentTypeIcon(metric.agent.type)}</span>
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-white">{metric.agent.name}</h4>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{metric.agent.type.replace('-', ' ')}</p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getEfficiencyColor(metric.efficiency)}`}>
                    {metric.efficiency.toFixed(0)}% eff
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 dark:text-gray-300">Tasks</span>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-medium text-green-600">
                        {metric.completedTasks} done
                      </span>
                      <span className="text-sm text-gray-400">•</span>
                      <span className="text-sm text-yellow-600">
                        {metric.activeTasks} active
                      </span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 dark:text-gray-300">Success Rate</span>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {metric.successRate.toFixed(1)}%
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 dark:text-gray-300">Workload</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getWorkloadColor(metric.currentWorkload)}`}>
                      {metric.currentWorkload.toFixed(1)}h
                    </span>
                  </div>

                  {metric.averageCompletionTime > 0 && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600 dark:text-gray-300">Avg Time</span>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {metric.averageCompletionTime.toFixed(1)}h
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 dark:text-gray-300">Last Active</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {metric.lastActivity.toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Detailed Agent Modal */}
      {selectedAgent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-lg w-full mx-4">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">Agent Details</h3>
                <button
                  onClick={() => setSelectedAgent(null)}
                  className="text-gray-400 hover:text-gray-600 dark:text-gray-300 dark:hover:text-white"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            
            <div className="p-6">
              {(() => {
                const metric = agentMetrics.find(m => m.agent.id === selectedAgent.id);
                if (!metric) return null;

                return (
                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{getAgentTypeIcon(selectedAgent.type)}</span>
                      <div>
                        <h4 className="font-medium text-gray-900 dark:text-white">{selectedAgent.name}</h4>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{selectedAgent.type.replace('-', ' ')}</p>
                        {selectedAgent.metadata.teamRole && (
                          <p className="text-xs text-gray-400 dark:text-gray-500">{selectedAgent.metadata.teamRole}</p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="text-2xl font-bold text-gray-900 dark:text-white">{metric.completedTasks}</div>
                        <div className="text-sm text-gray-600 dark:text-gray-300">Completed Tasks</div>
                      </div>
                      <div className="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="text-2xl font-bold text-gray-900 dark:text-white">{metric.activeTasks}</div>
                        <div className="text-sm text-gray-600 dark:text-gray-300">Active Tasks</div>
                      </div>
                      <div className="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="text-2xl font-bold text-gray-900 dark:text-white">{metric.successRate.toFixed(1)}%</div>
                        <div className="text-sm text-gray-600 dark:text-gray-300">Success Rate</div>
                      </div>
                      <div className="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="text-2xl font-bold text-gray-900 dark:text-white">{metric.efficiency.toFixed(0)}%</div>
                        <div className="text-sm text-gray-600 dark:text-gray-300">Efficiency</div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600 dark:text-gray-300">Current Workload</span>
                        <span className="text-sm font-medium dark:text-white">{metric.currentWorkload.toFixed(1)} hours</span>
                      </div>
                      {metric.averageCompletionTime > 0 && (
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600 dark:text-gray-300">Average Completion Time</span>
                          <span className="text-sm font-medium dark:text-white">{metric.averageCompletionTime.toFixed(1)} hours</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600 dark:text-gray-300">Created</span>
                        <span className="text-sm font-medium dark:text-white">{selectedAgent.metadata.createdAt.toLocaleDateString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600 dark:text-gray-300">Last Updated</span>
                        <span className="text-sm font-medium dark:text-white">{selectedAgent.metadata.lastUpdated.toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div>
                      <h5 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Capabilities</h5>
                      <div className="flex flex-wrap gap-1">
                        {selectedAgent.capabilities.map((capability, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 text-xs rounded-full"
                          >
                            {capability}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
'use client';

import { useEffect, useState } from 'react';
import { useAgentData, useProjectData, useWorkflowData, useSystemData, useDashboardStore } from '@/stores/dashboardStore';

export function SystemMetrics() {
  const { totalAgents, activeAgents, isLoading: agentsLoading } = useAgentData();
  const { activeProjects, completedProjects, isLoading: projectsLoading } = useProjectData();
  const { workflows, isLoading: workflowsLoading } = useWorkflowData();
  const { systemHealth } = useSystemData();
  const updateSystemHealth = useDashboardStore((state) => state.updateSystemHealth);
  const [error, setError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    // Simulate system health updates
    const interval = window.setInterval(async () => {
      try {
        setIsUpdating(true);
        setError(null);
        
        // Simulate a potential error occasionally
        if (Math.random() < 0.1) {
          throw new Error('System health update failed');
        }
        
        updateSystemHealth({
          uptime: Math.floor(Math.random() * 100),
          memoryUsage: Math.floor(Math.random() * 80) + 20,
          cpuUsage: Math.floor(Math.random() * 60) + 10,
          activeConnections: Math.floor(Math.random() * 50) + 10,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to update system metrics');
      } finally {
        setIsUpdating(false);
      }
    }, 5000);

    return () => window.clearInterval(interval);
  }, [updateSystemHealth]);

  const isLoading = agentsLoading || projectsLoading || workflowsLoading;

  const metrics = [
    {
      name: 'Active Agents',
      value: activeAgents,
      total: totalAgents,
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      color: 'text-blue-600 dark:text-blue-400',
      bgColor: 'bg-blue-50 dark:bg-blue-900/20',
    },
    {
      name: 'Active Projects',
      value: activeProjects,
      total: activeProjects + completedProjects,
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
      color: 'text-green-600 dark:text-green-400',
      bgColor: 'bg-green-50 dark:bg-green-900/20',
    },
    {
      name: 'Running Workflows',
      value: workflows.filter(w => w.status === 'in-progress').length,
      total: workflows.length,
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
      color: 'text-purple-600 dark:text-purple-400',
      bgColor: 'bg-purple-50 dark:bg-purple-900/20',
    },
    {
      name: 'System Health',
      value: Math.round((100 - systemHealth.cpuUsage - systemHealth.memoryUsage) / 2 + 75),
      total: 100,
      suffix: '%',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      color: 'text-emerald-600 dark:text-emerald-400',
      bgColor: 'bg-emerald-50 dark:bg-emerald-900/20',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
      {metrics.map((metric, index) => (
        <div key={index} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-3 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center">
            <div className={`${metric.bgColor} ${metric.color} p-2 sm:p-3 rounded-lg self-start`}>
              {metric.icon}
            </div>
            <div className="mt-2 sm:mt-0 sm:ml-4 flex-1 min-w-0">
              <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-300 truncate">{metric.name}</p>
              <div className="flex items-baseline">
                <p className="text-lg sm:text-2xl font-semibold text-gray-900 dark:text-white">
                  {metric.value}{metric.suffix || ''}
                </p>
                {metric.total && !metric.suffix && (
                  <p className="ml-1 text-xs sm:text-sm text-gray-500 dark:text-gray-400">/ {metric.total}</p>
                )}
              </div>
            </div>
          </div>
          
          {/* Progress bar for metrics with totals */}
          {metric.total && !metric.suffix && (
            <div className="mt-4">
              <div className="bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all duration-300 ${
                    metric.color === 'text-blue-600' ? 'bg-blue-500 dark:bg-blue-400' :
                    metric.color === 'text-green-600' ? 'bg-green-500 dark:bg-green-400' :
                    metric.color === 'text-purple-600' ? 'bg-purple-500 dark:bg-purple-400' :
                    'bg-emerald-500 dark:bg-emerald-400'
                  }`}
                  style={{ width: `${Math.min((metric.value / metric.total) * 100, 100)}%` }}
                ></div>
              </div>
            </div>
          )}
          
          {/* Health percentage bar */}
          {metric.suffix === '%' && (
            <div className="mt-4">
              <div className="bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                <div
                  className="h-2 rounded-full transition-all duration-300 bg-emerald-500 dark:bg-emerald-400"
                  style={{ width: `${metric.value}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
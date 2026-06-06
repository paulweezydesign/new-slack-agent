// @ts-nocheck
'use client';

import { useEffect, useState } from 'react';
import { format, subDays, isAfter, isBefore } from 'date-fns';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';
import { useProjectMetrics } from '@/stores/dashboardStore';

interface ProjectAnalyticsDashboardProps {
  className?: string;
}

export function ProjectAnalyticsDashboard({ className = '' }: ProjectAnalyticsDashboardProps) {
  const { projectMetrics, isLoading } = useProjectMetrics();
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState('30d');

  // Calculate summary metrics
  const summaryMetrics = {
    totalProjects: projectMetrics.length,
    activeProjects: projectMetrics.filter(p => p.status === 'in_progress').length,
    completedProjects: projectMetrics.filter(p => p.status === 'completed').length,
    overdueProjects: projectMetrics.filter(p => p.timeline.daysOverdue > 0).length,
    averageCompletion: projectMetrics.length > 0 
      ? Math.round(projectMetrics.reduce((sum, p) => sum + p.timeline.completionPercentage, 0) / projectMetrics.length)
      : 0,
    totalBudget: projectMetrics.reduce((sum, p) => sum + p.budget.allocated, 0),
    totalSpent: projectMetrics.reduce((sum, p) => sum + p.budget.spent, 0),
    averageBudgetUtilization: projectMetrics.length > 0
      ? Math.round(projectMetrics.reduce((sum, p) => sum + p.budget.utilizationRate, 0) / projectMetrics.length)
      : 0,
  };

  // Project status distribution data
  const statusDistribution = [
    { name: 'Active', value: summaryMetrics.activeProjects, color: '#3B82F6' },
    { name: 'Completed', value: summaryMetrics.completedProjects, color: '#10B981' },
    { name: 'Review', value: projectMetrics.filter(p => p.status === 'review').length, color: '#F59E0B' },
    { name: 'Draft', value: projectMetrics.filter(p => p.status === 'draft').length, color: '#6B7280' },
    { name: 'Cancelled', value: projectMetrics.filter(p => p.status === 'cancelled').length, color: '#EF4444' },
  ].filter(item => item.value > 0);

  // Budget utilization data
  const budgetData = projectMetrics.map(project => ({
    name: project.name.length > 15 ? project.name.substring(0, 15) + '...' : project.name,
    allocated: project.budget.allocated,
    spent: project.budget.spent,
    remaining: project.budget.remaining,
    utilization: project.budget.utilizationRate,
  }));

  // Timeline performance data
  const timelineData = projectMetrics.map(project => ({
    name: project.name.length > 15 ? project.name.substring(0, 15) + '...' : project.name,
    completion: project.timeline.completionPercentage,
    daysOverdue: project.timeline.daysOverdue,
    phasesCompleted: project.timeline.phasesCompleted,
    totalPhases: project.timeline.totalPhases,
  }));

  // Quality metrics data
  const qualityData = projectMetrics.map(project => ({
    name: project.name.length > 15 ? project.name.substring(0, 15) + '...' : project.name,
    satisfaction: project.quality.clientSatisfactionScore,
    defectRate: project.quality.defectRate,
    reworkHours: project.quality.reworkHours,
  }));

  // Performance trends (simulated data - in real app would come from historical data)
  const performanceTrends = Array.from({ length: 30 }, (_, i) => {
    const date = subDays(new Date(), 29 - i);
    return {
      date: format(date, 'MMM dd'),
      projectsCompleted: Math.floor(Math.random() * 3) + 1,
      averageCompletion: Math.floor(Math.random() * 20) + 70,
      budgetUtilization: Math.floor(Math.random() * 30) + 60,
      clientSatisfaction: Math.floor(Math.random() * 20) + 80,
    };
  });

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const formatPercentage = (value: number) => {
    return `${value.toFixed(1)}%`;
  };

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center h-64 ${className}`}>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Project Analytics</h2>
        <div className="flex space-x-4">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="1y">Last year</option>
          </select>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-blue-50">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Total Projects</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white">{summaryMetrics.totalProjects}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-green-50">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Active Projects</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white">{summaryMetrics.activeProjects}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-purple-50">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Avg. Completion</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white">{summaryMetrics.averageCompletion}%</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-lg bg-emerald-50">
              <svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Budget Utilization</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white">{summaryMetrics.averageBudgetUtilization}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Project Status Distribution */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Project Status Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={statusDistribution}
                cx="50%"
                cy="50%"
                outerRadius={100}
                dataKey="value"
                label={({ name, value }) => `${name}: ${value}`}
              >
                {statusDistribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Budget vs Spent */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Budget vs Spent</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={budgetData.slice(0, 8)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" className="dark:stroke-gray-600" />
              <XAxis dataKey="name" tick={{ fill: '#6b7280' }} className="dark:fill-gray-300" />
              <YAxis tickFormatter={formatCurrency} tick={{ fill: '#6b7280' }} className="dark:fill-gray-300" />
              <Tooltip 
                formatter={(value) => formatCurrency(Number(value))} 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px'
                }}
                className="dark:bg-gray-800 dark:border-gray-600"
              />
              <Legend wrapperStyle={{ color: '#6b7280' }} className="dark:fill-gray-300" />
              <Bar dataKey="allocated" fill="#3B82F6" name="Allocated" />
              <Bar dataKey="spent" fill="#10B981" name="Spent" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Timeline Performance */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Timeline Performance</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={timelineData.slice(0, 8)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" className="dark:stroke-gray-600" />
              <XAxis dataKey="name" tick={{ fill: '#6b7280' }} className="dark:fill-gray-300" />
              <YAxis tick={{ fill: '#6b7280' }} className="dark:fill-gray-300" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px'
                }}
                className="dark:bg-gray-800 dark:border-gray-600"
              />
              <Legend wrapperStyle={{ color: '#6b7280' }} className="dark:fill-gray-300" />
              <Bar dataKey="completion" fill="#8B5CF6" name="Completion %" />
              <Bar dataKey="daysOverdue" fill="#EF4444" name="Days Overdue" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Quality Metrics */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Quality Metrics</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={qualityData.slice(0, 8)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" className="dark:stroke-gray-600" />
              <XAxis dataKey="name" tick={{ fill: '#6b7280' }} className="dark:fill-gray-300" />
              <YAxis tick={{ fill: '#6b7280' }} className="dark:fill-gray-300" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px'
                }}
                className="dark:bg-gray-800 dark:border-gray-600"
              />
              <Legend wrapperStyle={{ color: '#6b7280' }} className="dark:fill-gray-300" />
              <Line type="monotone" dataKey="satisfaction" stroke="#10B981" name="Satisfaction Score" />
              <Line type="monotone" dataKey="defectRate" stroke="#EF4444" name="Defect Rate" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Performance Trends */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Performance Trends (Last 30 Days)</h3>
        <ResponsiveContainer width="100%" height={400}>
          <AreaChart data={performanceTrends}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" className="dark:stroke-gray-600" />
            <XAxis dataKey="date" tick={{ fill: '#6b7280' }} className="dark:fill-gray-300" />
            <YAxis tick={{ fill: '#6b7280' }} className="dark:fill-gray-300" />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'white', 
                border: '1px solid #e5e7eb',
                borderRadius: '6px'
              }}
              className="dark:bg-gray-800 dark:border-gray-600"
            />
            <Legend wrapperStyle={{ color: '#6b7280' }} className="dark:fill-gray-300" />
            <Area 
              type="monotone" 
              dataKey="averageCompletion" 
              stackId="1" 
              stroke="#3B82F6" 
              fill="#3B82F6" 
              fillOpacity={0.3}
              name="Avg Completion %"
            />
            <Area 
              type="monotone" 
              dataKey="budgetUtilization" 
              stackId="2" 
              stroke="#10B981" 
              fill="#10B981" 
              fillOpacity={0.3}
              name="Budget Utilization %"
            />
            <Area 
              type="monotone" 
              dataKey="clientSatisfaction" 
              stackId="3" 
              stroke="#8B5CF6" 
              fill="#8B5CF6" 
              fillOpacity={0.3}
              name="Client Satisfaction %"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Detailed Project Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Project Details</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Project
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Completion
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Budget
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Timeline
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Quality
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {projectMetrics.slice(0, 10).map((project) => (
                <tr key={project.projectId} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">{project.name}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      project.status === 'completed' ? 'bg-green-100 text-green-800' :
                      project.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                      project.status === 'review' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {project.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {project.timeline.completionPercentage}%
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {formatCurrency(project.budget.spent)} / {formatCurrency(project.budget.allocated)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {project.timeline.daysOverdue > 0 ? (
                      <span className="text-red-600">
                        {project.timeline.daysOverdue} days overdue
                      </span>
                    ) : (
                      <span className="text-green-600">On track</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {project.quality.clientSatisfactionScore}/5
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

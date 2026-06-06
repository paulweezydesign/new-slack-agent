'use client';

import { useEffect, useState } from 'react';
import { format, subDays } from 'date-fns';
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
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ComposedChart,
  Area,
  AreaChart,
} from 'recharts';
import { useAgentPerformanceMetrics } from '@/stores/dashboardStore';

interface AgentPerformanceTrackerProps {
  className?: string;
}

export function AgentPerformanceTracker({ className = '' }: AgentPerformanceTrackerProps) {
  const { agentPerformanceMetrics, isLoading } = useAgentPerformanceMetrics();
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'overview' | 'detailed' | 'comparison'>('overview');
  const [timeRange, setTimeRange] = useState('30d');

  // Calculate summary metrics
  const summaryMetrics = {
    totalAgents: agentPerformanceMetrics.length,
    activeAgents: agentPerformanceMetrics.filter(a => a.productivity.utilizationRate > 50).length,
    averageProductivity: agentPerformanceMetrics.length > 0
      ? Math.round(agentPerformanceMetrics.reduce((sum, a) => sum + a.productivity.throughput, 0) / agentPerformanceMetrics.length)
      : 0,
    averageQuality: agentPerformanceMetrics.length > 0
      ? Math.round(agentPerformanceMetrics.reduce((sum, a) => sum + a.quality.successRate, 0) / agentPerformanceMetrics.length)
      : 0,
    totalTasksCompleted: agentPerformanceMetrics.reduce((sum, a) => sum + a.productivity.tasksCompleted, 0),
    averageUtilization: agentPerformanceMetrics.length > 0
      ? Math.round(agentPerformanceMetrics.reduce((sum, a) => sum + a.productivity.utilizationRate, 0) / agentPerformanceMetrics.length)
      : 0,
  };

  // Agent type distribution
  const typeDistribution = agentPerformanceMetrics.reduce((acc, agent) => {
    acc[agent.type] = (acc[agent.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const typeDistributionData = Object.entries(typeDistribution).map(([type, count]) => ({
    name: type.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()),
    value: count,
    color: getTypeColor(type),
  }));

  // Productivity metrics data
  const productivityData = agentPerformanceMetrics.map(agent => ({
    name: agent.name.length > 12 ? agent.name.substring(0, 12) + '...' : agent.name,
    throughput: agent.productivity.throughput,
    utilization: agent.productivity.utilizationRate,
    tasksCompleted: agent.productivity.tasksCompleted,
    avgCompletionTime: agent.productivity.averageCompletionTime,
    velocity: agent.productivity.velocity,
  }));

  // Quality metrics data
  const qualityData = agentPerformanceMetrics.map(agent => ({
    name: agent.name.length > 12 ? agent.name.substring(0, 12) + '...' : agent.name,
    successRate: agent.quality.successRate,
    defectRate: agent.quality.defectRate,
    reworkRate: agent.quality.reworkRate,
    clientFeedback: agent.quality.clientFeedbackScore,
    peerReview: agent.quality.peerReviewScore,
  }));

  // Efficiency metrics data
  const efficiencyData = agentPerformanceMetrics.map(agent => ({
    name: agent.name.length > 12 ? agent.name.substring(0, 12) + '...' : agent.name,
    estimationAccuracy: agent.efficiency.estimationAccuracy,
    deadlineMet: agent.efficiency.deadlineMet,
    resourceOptimization: agent.efficiency.resourceOptimization,
    learningRate: agent.efficiency.learningRate,
  }));

  // Workload analysis data
  const workloadData = agentPerformanceMetrics.map(agent => ({
    name: agent.name.length > 12 ? agent.name.substring(0, 12) + '...' : agent.name,
    currentTasks: agent.workload.currentTasks,
    maxTasks: agent.workload.maxConcurrentTasks,
    workloadPercentage: (agent.workload.currentTasks / agent.workload.maxConcurrentTasks) * 100,
    avgTaskDuration: agent.workload.averageTaskDuration,
  }));

  // Performance comparison radar data for selected agent
  const selectedAgentData = selectedAgent 
    ? agentPerformanceMetrics.find(a => a.agentId === selectedAgent)
    : agentPerformanceMetrics[0];

  const radarData = selectedAgentData ? [
    {
      metric: 'Productivity',
      value: Math.min(selectedAgentData.productivity.throughput * 10, 100),
      fullMark: 100,
    },
    {
      metric: 'Quality',
      value: selectedAgentData.quality.successRate,
      fullMark: 100,
    },
    {
      metric: 'Efficiency',
      value: selectedAgentData.efficiency.estimationAccuracy,
      fullMark: 100,
    },
    {
      metric: 'Utilization',
      value: selectedAgentData.productivity.utilizationRate,
      fullMark: 100,
    },
    {
      metric: 'Learning',
      value: selectedAgentData.efficiency.learningRate,
      fullMark: 100,
    },
    {
      metric: 'Reliability',
      value: selectedAgentData.efficiency.deadlineMet,
      fullMark: 100,
    },
  ] : [];

  // Performance trends (simulated historical data)
  const performanceTrends = Array.from({ length: 30 }, (_, i) => {
    const date = subDays(new Date(), 29 - i);
    return {
      date: format(date, 'MMM dd'),
      productivity: Math.floor(Math.random() * 20) + 70,
      quality: Math.floor(Math.random() * 15) + 80,
      efficiency: Math.floor(Math.random() * 25) + 65,
      utilization: Math.floor(Math.random() * 30) + 60,
    };
  });

  function getTypeColor(type: string): string {
    const colors: Record<string, string> = {
      'project-manager': '#3B82F6',
      'frontend': '#10B981',
      'backend': '#8B5CF6',
      'designer': '#F59E0B',
      'research': '#EF4444',
      'social': '#6366F1',
    };
    return colors[type] || '#6B7280';
  }

  function getPerformanceRating(score: number): { label: string; color: string } {
    if (score >= 90) return { label: 'Excellent', color: 'text-green-600' };
    if (score >= 80) return { label: 'Good', color: 'text-blue-600' };
    if (score >= 70) return { label: 'Average', color: 'text-yellow-600' };
    if (score >= 60) return { label: 'Below Average', color: 'text-orange-600' };
    return { label: 'Poor', color: 'text-red-600' };
  }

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
        <h2 className="text-2xl font-bold text-gray-900">Agent Performance Tracker</h2>
        <div className="flex space-x-4">
          <select
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value as any)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="overview">Overview</option>
            <option value="detailed">Detailed</option>
            <option value="comparison">Comparison</option>
          </select>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-blue-50">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600">Total Agents</p>
              <p className="text-lg font-semibold text-gray-900">{summaryMetrics.totalAgents}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-green-50">
              <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600">Active Agents</p>
              <p className="text-lg font-semibold text-gray-900">{summaryMetrics.activeAgents}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-purple-50">
              <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600">Avg Productivity</p>
              <p className="text-lg font-semibold text-gray-900">{summaryMetrics.averageProductivity}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-yellow-50">
              <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600">Avg Quality</p>
              <p className="text-lg font-semibold text-gray-900">{summaryMetrics.averageQuality}%</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-indigo-50">
              <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600">Tasks Done</p>
              <p className="text-lg font-semibold text-gray-900">{summaryMetrics.totalTasksCompleted}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-emerald-50">
              <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600">Avg Utilization</p>
              <p className="text-lg font-semibold text-gray-900">{summaryMetrics.averageUtilization}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Agent Type Distribution */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Agent Type Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={typeDistributionData}
                cx="50%"
                cy="50%"
                outerRadius={100}
                dataKey="value"
                label={({ name, value }) => `${name}: ${value}`}
              >
                {typeDistributionData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Productivity Metrics */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Productivity Metrics</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={productivityData.slice(0, 8)}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="throughput" fill="#3B82F6" name="Throughput" />
              <Bar dataKey="velocity" fill="#10B981" name="Velocity" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quality Metrics */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quality Metrics</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={qualityData.slice(0, 8)}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="successRate" stroke="#10B981" name="Success Rate %" />
              <Line type="monotone" dataKey="clientFeedback" stroke="#3B82F6" name="Client Feedback" />
              <Line type="monotone" dataKey="peerReview" stroke="#8B5CF6" name="Peer Review" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Workload Analysis */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Workload Analysis</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={workloadData.slice(0, 8)}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="currentTasks" fill="#F59E0B" name="Current Tasks" />
              <Bar dataKey="maxTasks" fill="#6B7280" name="Max Tasks" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Agent Performance Radar */}
      {selectedAgentData && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Performance Analysis</h3>
              <select
                value={selectedAgent || ''}
                onChange={(e) => setSelectedAgent(e.target.value || null)}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {agentPerformanceMetrics.map((agent) => (
                  <option key={agent.agentId} value={agent.agentId}>
                    {agent.name}
                  </option>
                ))}
              </select>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="metric" />
                <PolarRadiusAxis angle={30} domain={[0, 100]} />
                <Radar
                  name={selectedAgentData.name}
                  dataKey="value"
                  stroke="#3B82F6"
                  fill="#3B82F6"
                  fillOpacity={0.3}
                />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Performance Trends */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance Trends</h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={performanceTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="productivity" stackId="1" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.3} />
                <Area type="monotone" dataKey="quality" stackId="2" stroke="#10B981" fill="#10B981" fillOpacity={0.3} />
                <Area type="monotone" dataKey="efficiency" stackId="3" stroke="#8B5CF6" fill="#8B5CF6" fillOpacity={0.3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Detailed Agent Performance Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Agent Performance Details</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Agent
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Productivity
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Quality
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Efficiency
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Utilization
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Rating
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {agentPerformanceMetrics.slice(0, 15).map((agent) => {
                const overallScore = Math.round((
                  Math.min(agent.productivity.throughput * 10, 100) +
                  agent.quality.successRate +
                  agent.efficiency.estimationAccuracy +
                  agent.productivity.utilizationRate
                ) / 4);
                const rating = getPerformanceRating(overallScore);

                return (
                  <tr key={agent.agentId} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{agent.name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
                        {agent.type.replace('-', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {agent.productivity.throughput} tasks/day
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {agent.quality.successRate}%
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {agent.efficiency.estimationAccuracy}%
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {agent.productivity.utilizationRate}%
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`text-sm font-medium ${rating.color}`}>
                        {rating.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
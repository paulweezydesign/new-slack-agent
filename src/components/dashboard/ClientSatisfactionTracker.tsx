// @ts-nocheck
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
  AreaChart,
  Area,
  ComposedChart,
} from 'recharts';
import { useClientSatisfactionMetrics } from '@/stores/dashboardStore';

interface ClientSatisfactionTrackerProps {
  className?: string;
}

export function ClientSatisfactionTracker({ className = '' }: ClientSatisfactionTrackerProps) {
  const { clientSatisfactionMetrics, isLoading } = useClientSatisfactionMetrics();
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'nps' | 'satisfaction' | 'feedback' | 'relationship'>('nps');
  const [timeRange, setTimeRange] = useState('30d');

  // Calculate summary metrics
  const summaryMetrics = {
    totalClients: clientSatisfactionMetrics.length,
    averageNPS: clientSatisfactionMetrics.length > 0
      ? Math.round(clientSatisfactionMetrics.reduce((sum, c) => sum + c.nps.score, 0) / clientSatisfactionMetrics.length)
      : 0,
    averageSatisfaction: clientSatisfactionMetrics.length > 0
      ? Math.round(clientSatisfactionMetrics.reduce((sum, c) => sum + c.satisfaction.overall, 0) / clientSatisfactionMetrics.length)
      : 0,
    highRiskClients: clientSatisfactionMetrics.filter(c => c.relationship.riskLevel === 'high').length,
    totalFeedback: clientSatisfactionMetrics.reduce((sum, c) => sum + c.feedback.totalFeedback, 0),
    averageHealthScore: clientSatisfactionMetrics.length > 0
      ? Math.round(clientSatisfactionMetrics.reduce((sum, c) => sum + c.relationship.healthScore, 0) / clientSatisfactionMetrics.length)
      : 0,
    promoters: clientSatisfactionMetrics.reduce((sum, c) => sum + c.nps.promoters, 0),
    detractors: clientSatisfactionMetrics.reduce((sum, c) => sum + c.nps.detractors, 0),
  };

  // NPS Distribution
  const npsDistribution = clientSatisfactionMetrics.map(client => ({
    name: client.clientName.length > 15 ? client.clientName.substring(0, 15) + '...' : client.clientName,
    nps: client.nps.score,
    promoters: client.nps.promoters,
    passives: client.nps.passives,
    detractors: client.nps.detractors,
    responses: client.nps.responses,
  }));

  // Satisfaction breakdown data
  const satisfactionData = clientSatisfactionMetrics.map(client => ({
    name: client.clientName.length > 12 ? client.clientName.substring(0, 12) + '...' : client.clientName,
    overall: client.satisfaction.overall,
    communication: client.satisfaction.communication,
    quality: client.satisfaction.quality,
    timeliness: client.satisfaction.timeliness,
    valueForMoney: client.satisfaction.valueForMoney,
  }));

  // Feedback sentiment analysis
  const feedbackData = clientSatisfactionMetrics.map(client => ({
    name: client.clientName.length > 12 ? client.clientName.substring(0, 12) + '...' : client.clientName,
    positive: client.feedback.positiveCount,
    negative: client.feedback.negativeCount,
    neutral: client.feedback.neutralCount,
    sentimentScore: client.feedback.sentimentScore,
    totalFeedback: client.feedback.totalFeedback,
  }));

  // Relationship health data
  const relationshipData = clientSatisfactionMetrics.map(client => ({
    name: client.clientName.length > 12 ? client.clientName.substring(0, 12) + '...' : client.clientName,
    healthScore: client.relationship.healthScore,
    renewalProbability: client.relationship.renewalProbability,
    churnRisk: client.relationship.churnRisk,
    engagementLevel: client.relationship.engagementLevel === 'high' ? 3 : 
                     client.relationship.engagementLevel === 'medium' ? 2 : 1,
    riskLevel: client.relationship.riskLevel === 'high' ? 3 : 
               client.relationship.riskLevel === 'medium' ? 2 : 1,
  }));

  // NPS trend data (simulated historical data)
  const npsTrends = Array.from({ length: 30 }, (_, i) => {
    const date = subDays(new Date(), 29 - i);
    return {
      date: format(date, 'MMM dd'),
      nps: Math.floor(Math.random() * 40) + 30,
      satisfaction: Math.floor(Math.random() * 20) + 70,
      healthScore: Math.floor(Math.random() * 30) + 60,
    };
  });

  // Risk level distribution
  const riskDistribution = [
    { 
      name: 'Low Risk', 
      value: clientSatisfactionMetrics.filter(c => c.relationship.riskLevel === 'low').length,
      color: '#10B981'
    },
    { 
      name: 'Medium Risk', 
      value: clientSatisfactionMetrics.filter(c => c.relationship.riskLevel === 'medium').length,
      color: '#F59E0B'
    },
    { 
      name: 'High Risk', 
      value: clientSatisfactionMetrics.filter(c => c.relationship.riskLevel === 'high').length,
      color: '#EF4444'
    },
  ].filter(item => item.value > 0);

  // Engagement level distribution
  const engagementDistribution = [
    { 
      name: 'High Engagement', 
      value: clientSatisfactionMetrics.filter(c => c.relationship.engagementLevel === 'high').length,
      color: '#10B981'
    },
    { 
      name: 'Medium Engagement', 
      value: clientSatisfactionMetrics.filter(c => c.relationship.engagementLevel === 'medium').length,
      color: '#F59E0B'
    },
    { 
      name: 'Low Engagement', 
      value: clientSatisfactionMetrics.filter(c => c.relationship.engagementLevel === 'low').length,
      color: '#EF4444'
    },
  ].filter(item => item.value > 0);

  // Get NPS category color
  const getNPSColor = (score: number): string => {
    if (score >= 50) return 'text-green-600';
    if (score >= 0) return 'text-yellow-600';
    return 'text-red-600';
  };

  // Get NPS category label
  const getNPSLabel = (score: number): string => {
    if (score >= 50) return 'Excellent';
    if (score >= 0) return 'Good';
    return 'Poor';
  };

  // Get satisfaction color
  const getSatisfactionColor = (score: number): string => {
    if (score >= 4.5) return 'text-green-600';
    if (score >= 3.5) return 'text-blue-600';
    if (score >= 2.5) return 'text-yellow-600';
    return 'text-red-600';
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
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Client Satisfaction Tracker</h2>
        <div className="flex space-x-4">
          <select
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value as any)}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="nps">NPS</option>
            <option value="satisfaction">Satisfaction</option>
            <option value="feedback">Feedback</option>
            <option value="relationship">Relationship</option>
          </select>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600 dark:text-gray-300">Total Clients</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">{summaryMetrics.totalClients}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-green-50 dark:bg-green-900/20">
              <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600 dark:text-gray-300">Average NPS</p>
              <p className={`text-lg font-semibold ${getNPSColor(summaryMetrics.averageNPS)}`}>
                {summaryMetrics.averageNPS}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-900/20">
              <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600 dark:text-gray-300">Satisfaction</p>
              <p className={`text-lg font-semibold ${getSatisfactionColor(summaryMetrics.averageSatisfaction)}`}>
                {summaryMetrics.averageSatisfaction}/5
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
              <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.464 0L4.35 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600 dark:text-gray-300">High Risk</p>
              <p className="text-lg font-semibold text-red-600">{summaryMetrics.highRiskClients}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-900/20">
              <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600 dark:text-gray-300">Feedback</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">{summaryMetrics.totalFeedback}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20">
              <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600 dark:text-gray-300">Health Score</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">{summaryMetrics.averageHealthScore}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-teal-50 dark:bg-teal-900/20">
              <svg className="w-5 h-5 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600 dark:text-gray-300">Promoters</p>
              <p className="text-lg font-semibold text-green-600">{summaryMetrics.promoters}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Based on View Mode */}
      {viewMode === 'nps' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* NPS Distribution */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">NPS Scores by Client</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={npsDistribution.slice(0, 10)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" className="dark:stroke-gray-600" />
                <XAxis dataKey="name" tick={{ fill: '#6b7280' }} className="dark:fill-gray-300" />
                <YAxis domain={[-100, 100]} tick={{ fill: '#6b7280' }} className="dark:fill-gray-300" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: '1px solid #e5e7eb',
                    borderRadius: '6px'
                  }}
                  className="dark:bg-gray-800 dark:border-gray-600"
                />
                <Bar dataKey="nps" fill="#3B82F6" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* NPS Breakdown */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">NPS Breakdown</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={npsDistribution.slice(0, 8)}>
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
                <Bar dataKey="promoters" stackId="a" fill="#10B981" name="Promoters" />
                <Bar dataKey="passives" stackId="a" fill="#F59E0B" name="Passives" />
                <Bar dataKey="detractors" stackId="a" fill="#EF4444" name="Detractors" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {viewMode === 'satisfaction' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Satisfaction Breakdown */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Satisfaction Categories</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={satisfactionData.slice(0, 8)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 5]} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="overall" stroke="#3B82F6" name="Overall" />
                <Line type="monotone" dataKey="communication" stroke="#10B981" name="Communication" />
                <Line type="monotone" dataKey="quality" stroke="#8B5CF6" name="Quality" />
                <Line type="monotone" dataKey="timeliness" stroke="#F59E0B" name="Timeliness" />
                <Line type="monotone" dataKey="valueForMoney" stroke="#EF4444" name="Value" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Overall Satisfaction */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Overall Satisfaction</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={satisfactionData.slice(0, 10)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 5]} />
                <Tooltip />
                <Bar dataKey="overall" fill="#3B82F6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {viewMode === 'feedback' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Feedback Sentiment */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Feedback Sentiment</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={feedbackData.slice(0, 8)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="positive" stackId="a" fill="#10B981" name="Positive" />
                <Bar dataKey="neutral" stackId="a" fill="#F59E0B" name="Neutral" />
                <Bar dataKey="negative" stackId="a" fill="#EF4444" name="Negative" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Sentiment Score */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Sentiment Score</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={feedbackData.slice(0, 10)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis domain={[-1, 1]} />
                <Tooltip />
                <Line type="monotone" dataKey="sentimentScore" stroke="#3B82F6" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {viewMode === 'relationship' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Risk Level Distribution */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Risk Level Distribution</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={riskDistribution}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {riskDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Relationship Health */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Relationship Health</h3>
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart data={relationshipData.slice(0, 8)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="healthScore" fill="#3B82F6" name="Health Score" />
                <Line type="monotone" dataKey="renewalProbability" stroke="#10B981" name="Renewal %" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Trends Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Satisfaction Trends</h3>
        <ResponsiveContainer width="100%" height={400}>
          <AreaChart data={npsTrends}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Area 
              type="monotone" 
              dataKey="nps" 
              stackId="1" 
              stroke="#3B82F6" 
              fill="#3B82F6" 
              fillOpacity={0.3}
              name="NPS Score"
            />
            <Area 
              type="monotone" 
              dataKey="satisfaction" 
              stackId="2" 
              stroke="#10B981" 
              fill="#10B981" 
              fillOpacity={0.3}
              name="Satisfaction Score"
            />
            <Area 
              type="monotone" 
              dataKey="healthScore" 
              stackId="3" 
              stroke="#8B5CF6" 
              fill="#8B5CF6" 
              fillOpacity={0.3}
              name="Relationship Health"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Client Details Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Client Satisfaction Details</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Client
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  NPS
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Satisfaction
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Health Score
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Risk Level
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Engagement
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Feedback
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {clientSatisfactionMetrics.slice(0, 15).map((client) => (
                <tr key={client.tenantId} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{client.clientName}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`text-sm font-medium ${getNPSColor(client.nps.score)}`}>
                      {client.nps.score}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {client.satisfaction.overall}/5
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {client.relationship.healthScore}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      client.relationship.riskLevel === 'low' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200' :
                      client.relationship.riskLevel === 'medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200' :
                      'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200'
                    }`}>
                      {client.relationship.riskLevel}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      client.relationship.engagementLevel === 'high' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200' :
                      client.relationship.engagementLevel === 'medium' ? 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200' :
                      'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200'
                    }`}>
                      {client.relationship.engagementLevel}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {client.feedback.totalFeedback}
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

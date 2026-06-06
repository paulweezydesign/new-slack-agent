// @ts-nocheck
'use client';

import { useEffect, useState } from 'react';
import { format, subDays, startOfMonth, endOfMonth, subMonths } from 'date-fns';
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
import { useFinancialMetrics } from '@/stores/dashboardStore';

interface FinancialReportingSystemProps {
  className?: string;
}

export function FinancialReportingSystem({ className = '' }: FinancialReportingSystemProps) {
  const { financialMetrics, isLoading } = useFinancialMetrics();
  const [viewMode, setViewMode] = useState<'revenue' | 'costs' | 'profitability' | 'billing' | 'health'>('revenue');
  const [timeRange, setTimeRange] = useState('30d');

  // Calculate summary metrics
  const summaryMetrics = financialMetrics ? {
    totalRevenue: financialMetrics.revenue.total,
    totalCosts: financialMetrics.costs.total,
    netProfit: financialMetrics.profitability.netProfit,
    grossMargin: financialMetrics.profitability.grossMargin,
    netMargin: financialMetrics.profitability.netMargin,
    totalBilled: financialMetrics.billing.totalBilled,
    totalCollected: financialMetrics.billing.totalCollected,
    outstanding: financialMetrics.billing.outstanding,
    collectionRate: financialMetrics.billing.collectionRate,
    burnRate: financialMetrics.health.burnRate,
    cashFlow: financialMetrics.health.cashFlow,
    runway: financialMetrics.health.runway,
  } : {
    totalRevenue: 0,
    totalCosts: 0,
    netProfit: 0,
    grossMargin: 0,
    netMargin: 0,
    totalBilled: 0,
    totalCollected: 0,
    outstanding: 0,
    collectionRate: 0,
    burnRate: 0,
    cashFlow: 0,
    runway: 0,
  };

  // Revenue breakdown data
  const revenueData = financialMetrics?.revenue.revenueByService || [];
  const projectRevenueData = financialMetrics?.revenue.revenueByProject || [];

  // Cost breakdown data
  const costData = financialMetrics?.costs.costByCategory || [];
  const projectCostData = financialMetrics?.costs.costByProject || [];

  // Profitability data
  const profitabilityData = financialMetrics?.profitability.profitByProject || [];

  // Billing data
  const billingStatusData = financialMetrics?.billing.billingByStatus || [];

  // Financial trends (simulated historical data)
  const financialTrends = Array.from({ length: 12 }, (_, i) => {
    const date = subMonths(new Date(), 11 - i);
    const baseRevenue = 150000 + Math.random() * 50000;
    const baseCosts = baseRevenue * (0.6 + Math.random() * 0.2);
    
    return {
      month: format(date, 'MMM yyyy'),
      revenue: Math.round(baseRevenue),
      costs: Math.round(baseCosts),
      profit: Math.round(baseRevenue - baseCosts),
      margin: Math.round(((baseRevenue - baseCosts) / baseRevenue) * 100),
      cashFlow: Math.round((baseRevenue - baseCosts) + (Math.random() - 0.5) * 20000),
    };
  });

  // Revenue vs Costs comparison
  const revenueVsCostsData = financialTrends.map(item => ({
    month: item.month,
    revenue: item.revenue,
    costs: item.costs,
    grossProfit: item.revenue - item.costs,
  }));

  // Format currency
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(value);
  };

  // Format percentage
  const formatPercentage = (value: number) => {
    return `${value.toFixed(1)}%`;
  };

  // Get health indicator color
  const getHealthColor = (value: number, type: 'margin' | 'collection' | 'cashflow'): string => {
    switch (type) {
      case 'margin':
        if (value >= 25) return 'text-green-600';
        if (value >= 15) return 'text-blue-600';
        if (value >= 5) return 'text-yellow-600';
        return 'text-red-600';
      case 'collection':
        if (value >= 95) return 'text-green-600';
        if (value >= 85) return 'text-blue-600';
        if (value >= 75) return 'text-yellow-600';
        return 'text-red-600';
      case 'cashflow':
        if (value > 50000) return 'text-green-600';
        if (value > 0) return 'text-blue-600';
        if (value > -25000) return 'text-yellow-600';
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  // Color palette for charts
  const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#6366F1', '#EC4899', '#14B8A6'];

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
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Financial Reporting</h2>
        <div className="flex space-x-4">
          <select
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value as any)}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="revenue">Revenue</option>
            <option value="costs">Costs</option>
            <option value="profitability">Profitability</option>
            <option value="billing">Billing</option>
            <option value="health">Financial Health</option>
          </select>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="1y">Last year</option>
          </select>
        </div>
      </div>

      {/* Key Financial Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-green-50">
              <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600 dark:text-gray-300">Total Revenue</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">{formatCurrency(summaryMetrics.totalRevenue)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-red-50">
              <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600 dark:text-gray-300">Total Costs</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">{formatCurrency(summaryMetrics.totalCosts)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600 dark:text-gray-300">Net Profit</p>
              <p className={`text-lg font-semibold ${summaryMetrics.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(summaryMetrics.netProfit)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-900/20">
              <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600 dark:text-gray-300">Net Margin</p>
              <p className={`text-lg font-semibold ${getHealthColor(summaryMetrics.netMargin, 'margin')}`}>
                {formatPercentage(summaryMetrics.netMargin)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
              <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600 dark:text-gray-300">Collection Rate</p>
              <p className={`text-lg font-semibold ${getHealthColor(summaryMetrics.collectionRate, 'collection')}`}>
                {formatPercentage(summaryMetrics.collectionRate)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-900/20">
              <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600 dark:text-gray-300">Cash Flow</p>
              <p className={`text-lg font-semibold ${getHealthColor(summaryMetrics.cashFlow, 'cashflow')}`}>
                {formatCurrency(summaryMetrics.cashFlow)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Based on View Mode */}
      {viewMode === 'revenue' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue by Service */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Revenue by Service Type</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={revenueData}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  dataKey="revenue"
                  label={({ serviceType, percentage }) => `${serviceType}: ${percentage}%`}
                >
                  {revenueData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Revenue by Project */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Revenue by Project</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={projectRevenueData.slice(0, 8)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" className="dark:stroke-gray-600" />
                <XAxis dataKey="projectName" tick={{ fill: '#6b7280' }} className="dark:fill-gray-300" />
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
                <Bar dataKey="revenue" fill="#3B82F6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {viewMode === 'costs' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Cost by Category */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Costs by Category</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={costData}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  dataKey="amount"
                  label={({ category, percentage }) => `${category}: ${percentage}%`}
                >
                  {costData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Cost by Project */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Costs by Project</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={projectCostData.slice(0, 8)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="projectName" />
                <YAxis tickFormatter={formatCurrency} />
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                <Bar dataKey="cost" fill="#EF4444" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {viewMode === 'profitability' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Project Profitability */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Project Profitability</h3>
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart data={profitabilityData.slice(0, 8)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="projectName" />
                <YAxis yAxisId="left" tickFormatter={formatCurrency} />
                <YAxis yAxisId="right" orientation="right" tickFormatter={formatPercentage} />
                <Tooltip 
                  formatter={(value, name) => [
                    name === 'margin' ? formatPercentage(Number(value)) : formatCurrency(Number(value)),
                    name
                  ]} 
                />
                <Legend />
                <Bar yAxisId="left" dataKey="profit" fill="#10B981" name="Profit" />
                <Line yAxisId="right" type="monotone" dataKey="margin" stroke="#3B82F6" name="Margin %" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* Revenue vs Costs */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Revenue vs Costs Trend</h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={revenueVsCostsData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={formatCurrency} />
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                <Legend />
                <Area type="monotone" dataKey="revenue" stackId="1" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.3} name="Revenue" />
                <Area type="monotone" dataKey="costs" stackId="2" stroke="#EF4444" fill="#EF4444" fillOpacity={0.3} name="Costs" />
                <Area type="monotone" dataKey="grossProfit" stackId="3" stroke="#10B981" fill="#10B981" fillOpacity={0.3} name="Gross Profit" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {viewMode === 'billing' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Billing Status */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Billing Status</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={billingStatusData}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  dataKey="amount"
                  label={({ status, amount }) => `${status}: ${formatCurrency(amount)}`}
                >
                  {billingStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Collection Performance */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Collection Performance</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Total Billed</span>
                <span className="text-lg font-semibold text-gray-900 dark:text-white">{formatCurrency(summaryMetrics.totalBilled)}</span>
              </div>
              <div className="flex justify-between items-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Total Collected</span>
                <span className="text-lg font-semibold text-green-600 dark:text-green-400">{formatCurrency(summaryMetrics.totalCollected)}</span>
              </div>
              <div className="flex justify-between items-center p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Outstanding</span>
                <span className="text-lg font-semibold text-yellow-600 dark:text-yellow-400">{formatCurrency(summaryMetrics.outstanding)}</span>
              </div>
              <div className="flex justify-between items-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Collection Rate</span>
                <span className={`text-lg font-semibold ${getHealthColor(summaryMetrics.collectionRate, 'collection')}`}>
                  {formatPercentage(summaryMetrics.collectionRate)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {viewMode === 'health' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Financial Health Indicators */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Financial Health Indicators</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Cash Flow</span>
                <span className={`text-lg font-semibold ${getHealthColor(summaryMetrics.cashFlow, 'cashflow')}`}>
                  {formatCurrency(summaryMetrics.cashFlow)}
                </span>
              </div>
              <div className="flex justify-between items-center p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Burn Rate</span>
                <span className="text-lg font-semibold text-red-600 dark:text-red-400">{formatCurrency(summaryMetrics.burnRate)}/month</span>
              </div>
              <div className="flex justify-between items-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Runway</span>
                <span className="text-lg font-semibold text-blue-600">{summaryMetrics.runway} months</span>
              </div>
              <div className="flex justify-between items-center p-4 bg-green-50 rounded-lg">
                <span className="text-sm font-medium text-gray-600">Gross Margin</span>
                <span className={`text-lg font-semibold ${getHealthColor(summaryMetrics.grossMargin, 'margin')}`}>
                  {formatPercentage(summaryMetrics.grossMargin)}
                </span>
              </div>
            </div>
          </div>

          {/* Profitability Trends */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Profitability Trend</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={financialTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis yAxisId="left" tickFormatter={formatCurrency} />
                <YAxis yAxisId="right" orientation="right" tickFormatter={formatPercentage} />
                <Tooltip 
                  formatter={(value, name) => [
                    name === 'margin' ? formatPercentage(Number(value)) : formatCurrency(Number(value)),
                    name
                  ]} 
                />
                <Legend />
                <Line yAxisId="left" type="monotone" dataKey="profit" stroke="#10B981" name="Profit" />
                <Line yAxisId="right" type="monotone" dataKey="margin" stroke="#3B82F6" name="Margin %" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Financial Trends Overview */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Financial Trends (12 Months)</h3>
        <ResponsiveContainer width="100%" height={400}>
          <ComposedChart data={financialTrends}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis yAxisId="left" tickFormatter={formatCurrency} />
            <YAxis yAxisId="right" orientation="right" tickFormatter={formatPercentage} />
            <Tooltip 
              formatter={(value, name) => [
                name === 'margin' ? formatPercentage(Number(value)) : formatCurrency(Number(value)),
                name
              ]} 
            />
            <Legend />
            <Bar yAxisId="left" dataKey="revenue" fill="#3B82F6" name="Revenue" />
            <Bar yAxisId="left" dataKey="costs" fill="#EF4444" name="Costs" />
            <Line yAxisId="left" type="monotone" dataKey="profit" stroke="#10B981" strokeWidth={3} name="Profit" />
            <Line yAxisId="right" type="monotone" dataKey="margin" stroke="#8B5CF6" strokeWidth={2} name="Margin %" />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Financial Summary Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Monthly Financial Summary</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Month
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Revenue
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Costs
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Profit
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Margin
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Cash Flow
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {financialTrends.slice(-6).map((month, index) => (
                <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                    {month.month}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {formatCurrency(month.revenue)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {formatCurrency(month.costs)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={month.profit >= 0 ? 'text-green-600' : 'text-red-600'}>
                      {formatCurrency(month.profit)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={getHealthColor(month.margin, 'margin')}>
                      {formatPercentage(month.margin)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={getHealthColor(month.cashFlow, 'cashflow')}>
                      {formatCurrency(month.cashFlow)}
                    </span>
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

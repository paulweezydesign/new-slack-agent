'use client';

import { useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Clock,
  DollarSign,
  CheckCircle2,
  Bot,
  ArrowUpRight,
  Calendar,
  Download,
  Loader2,
  WifiOff,
} from 'lucide-react';
import { useProjects, useAgents } from '@/hooks/useAgencyAPI';
import type { Project, Agent, ProjectStatus } from '@/types/agencyos';

// ─── Date helpers ───────────────────────────────────────────────────────────

type DateRange = '7d' | '30d' | '90d' | 'all';

function inRange(dateStr: string | undefined, range: DateRange): boolean {
  if (!dateStr || range === 'all') return true;
  const d = new Date(dateStr);
  const now = new Date();
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  return now.getTime() - d.getTime() <= days * 86_400_000;
}

// ─── Metric Card ────────────────────────────────────────────────────────────

function MetricCard({
  title,
  value,
  sub,
  icon: Icon,
  color,
  trend,
}: {
  title: string;
  value: string;
  sub: string;
  icon: React.ElementType;
  color: string;
  trend?: 'up' | 'down' | 'neutral';
}) {
  return (
    <div className="bg-surface border border-border p-5 hover:border-primary/20 transition-colors">
      <div className="flex items-center justify-between mb-3">
        <span className="text-textMuted text-sm font-medium">{title}</span>
        <Icon size={18} className={color} />
      </div>
      <div className="text-2xl font-bold text-white">{value}</div>
      <div className={`text-xs mt-1 flex items-center gap-1 ${
        trend === 'up' ? 'text-green-400' : trend === 'down' ? 'text-red-400' : 'text-textMuted'
      }`}>
        {trend === 'up' && <TrendingUp size={12} />}
        {trend === 'down' && <TrendingDown size={12} />}
        {sub}
      </div>
    </div>
  );
}

// ─── Simple bar chart (pure CSS) ────────────────────────────────────────────

function BarChartSimple({ data, label }: { data: { name: string; value: number; color: string }[]; label: string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div>
      <p className="text-xs text-textMuted uppercase font-bold mb-4">{label}</p>
      <div className="space-y-3">
        {data.map((d) => (
          <div key={d.name}>
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="text-white">{d.name}</span>
              <span className="text-textMuted tabular-nums">{d.value}</span>
            </div>
            <div className="h-2 bg-border rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ${d.color}`}
                style={{ width: `${(d.value / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function ReportsView() {
  const [range, setRange] = useState<DateRange>('30d');
  const { projects, loading: projLoading } = useProjects({}, 30_000);
  const { agents, loading: agentsLoading } = useAgents(10_000);

  const loading = (projLoading && projects.length === 0) || (agentsLoading && agents.length === 0);

  // ── Derived metrics ────────────────────────────────────────────────────
  const filteredProjects = projects.filter((p) => inRange(p.timeline?.startDate, range));
  const total = filteredProjects.length || 1;
  const completed = filteredProjects.filter((p) => p.status === 'completed').length;
  const inProgress = filteredProjects.filter((p) => p.status === 'in_progress').length;
  const inReview = filteredProjects.filter((p) => p.status === 'review').length;
  const draft = filteredProjects.filter((p) => p.status === 'draft').length;
  const cancelled = filteredProjects.filter((p) => p.status === 'cancelled').length;

  const totalBudget = filteredProjects.reduce((s, p) => s + (p.budget?.allocated ?? 0), 0);
  const totalSpent = filteredProjects.reduce((s, p) => s + (p.budget?.spent ?? 0), 0);
  const utilization = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

  const totalDeliverables = filteredProjects.reduce((s, p) => s + (p.deliverables?.length ?? 0), 0);
  const completedDeliverables = filteredProjects.reduce(
    (s, p) => s + (p.deliverables?.filter((d) => d.status === 'completed').length ?? 0),
    0,
  );

  const activeAgents = agents.filter((a) => ['processing', 'working', 'active'].includes(a.status)).length;
  const totalTasks = agents.reduce((s, a) => s + (a.metrics?.tasksCompleted ?? 0), 0);
  const avgSuccess = agents.length > 0
    ? Math.round((agents.reduce((s, a) => s + (a.metrics?.successRate ?? 0), 0) / agents.length) * 100)
    : 0;

  // ── Chart data ─────────────────────────────────────────────────────────
  const statusChart = [
    { name: 'In Progress', value: inProgress, color: 'bg-blue-500' },
    { name: 'In Review', value: inReview, color: 'bg-yellow-500' },
    { name: 'Completed', value: completed, color: 'bg-green-500' },
    { name: 'Draft', value: draft, color: 'bg-textMuted' },
    { name: 'Cancelled', value: cancelled, color: 'bg-red-500' },
  ].filter((d) => d.value > 0);

  const agentChart = agents
    .map((a) => ({
      name: a.name,
      value: a.metrics?.tasksCompleted ?? 0,
      color: ['processing', 'working', 'active'].includes(a.status) ? 'bg-primary' : 'bg-textMuted',
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  const budgetChart = filteredProjects
    .filter((p) => (p.budget?.allocated ?? 0) > 0)
    .map((p) => ({
      name: p.name.length > 25 ? p.name.slice(0, 25) + '…' : p.name,
      value: p.budget.spent,
      color: p.budget.spent > p.budget.allocated ? 'bg-red-500' : 'bg-primary',
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <BarChart3 size={24} className="text-primary" />
            Reports & Analytics
          </h1>
          <p className="text-textMuted text-sm mt-1">
            {loading ? 'Loading…' : `${filteredProjects.length} project${filteredProjects.length !== 1 ? 's' : ''} · ${agents.length} agents`}
          </p>
        </div>

        {/* Range selector */}
        <div className="flex items-center gap-2">
          {(['7d', '30d', '90d', 'all'] as DateRange[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 text-xs font-bold uppercase transition-colors ${
                range === r
                  ? 'bg-primary text-white'
                  : 'bg-surface border border-border text-textMuted hover:text-white'
              }`}
            >
              {r === 'all' ? 'All Time' : r}
            </button>
          ))}
        </div>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="flex items-center gap-2 text-textMuted py-12 justify-center">
          <Loader2 size={20} className="animate-spin" />
          Connecting to engine…
        </div>
      ) : (
        <>
          {/* KPI Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              title="Projects Completed"
              value={String(completed)}
              sub={`${total} total · ${Math.round((completed / total) * 100)}% completion rate`}
              icon={CheckCircle2}
              color="text-green-500"
              trend={completed > 0 ? 'up' : 'neutral'}
            />
            <MetricCard
              title="Budget Utilization"
              value={`${utilization}%`}
              sub={`$${totalSpent.toLocaleString()} of $${totalBudget.toLocaleString()}`}
              icon={DollarSign}
              color="text-yellow-500"
              trend={utilization <= 90 ? 'up' : 'down'}
            />
            <MetricCard
              title="Active Agents"
              value={`${activeAgents}/${agents.length}`}
              sub={`${totalTasks} tasks completed · ${avgSuccess}% success`}
              icon={Bot}
              color="text-primary"
              trend={activeAgents > 0 ? 'up' : 'neutral'}
            />
            <MetricCard
              title="Deliverables"
              value={`${completedDeliverables}/${totalDeliverables}`}
              sub={totalDeliverables > 0 ? `${Math.round((completedDeliverables / totalDeliverables) * 100)}% shipped` : 'None yet'}
              icon={ArrowUpRight}
              color="text-blue-500"
              trend={completedDeliverables > 0 ? 'up' : 'neutral'}
            />
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Project Status */}
            <div className="bg-surface border border-border p-6">
              <BarChartSimple data={statusChart} label="Projects by Status" />
              {statusChart.length === 0 && (
                <p className="text-textMuted text-sm">No projects in this range</p>
              )}
            </div>

            {/* Agent Performance */}
            <div className="bg-surface border border-border p-6">
              <BarChartSimple
                data={agentChart}
                label="Agent Performance (Tasks Completed)"
              />
              {agentChart.length === 0 && (
                <p className="text-textMuted text-sm">No agent data yet — start the engine</p>
              )}
            </div>

            {/* Budget by Project */}
            <div className="bg-surface border border-border p-6">
              <BarChartSimple data={budgetChart} label="Budget Spend by Project" />
              {budgetChart.length === 0 && (
                <p className="text-textMuted text-sm">No budget data yet</p>
              )}
            </div>

            {/* Quick Stats Table */}
            <div className="bg-surface border border-border p-6">
              <p className="text-xs text-textMuted uppercase font-bold mb-4">Project Overview</p>
              {filteredProjects.length === 0 ? (
                <p className="text-textMuted text-sm">No projects in this range</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-textMuted text-xs uppercase border-b border-border">
                        <th className="text-left py-2 pr-4">Project</th>
                        <th className="text-left py-2 pr-4">Status</th>
                        <th className="text-right py-2 pr-4">Budget</th>
                        <th className="text-right py-2">Agents</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProjects.slice(0, 8).map((p) => (
                        <tr key={p.projectId} className="border-b border-border/30">
                          <td className="py-2 pr-4 text-white truncate max-w-[180px]">{p.name}</td>
                          <td className="py-2 pr-4">
                            <span className={`text-xs font-bold capitalize ${
                              p.status === 'completed' ? 'text-green-400'
                                : p.status === 'in_progress' ? 'text-blue-400'
                                : p.status === 'review' ? 'text-yellow-400'
                                : p.status === 'cancelled' ? 'text-red-400'
                                : 'text-textMuted'
                            }`}>
                              {p.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="py-2 pr-4 text-right text-textMuted tabular-nums">
                            ${(p.budget?.spent ?? 0).toLocaleString()}
                          </td>
                          <td className="py-2 text-right text-textMuted tabular-nums">
                            {p.assignedAgents?.length ?? 0}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

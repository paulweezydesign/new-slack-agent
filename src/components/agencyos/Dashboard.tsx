'use client';

import {
  CheckCircle2,
  Timer,
  DollarSign,
  Smile,
  Loader2,
  WifiOff,
} from 'lucide-react';
import Link from 'next/link';
import AgentStatusGrid from './AgentStatusGrid';
import { useProjects, useAgents, useHealthCheck } from '@/hooks/useAgencyAPI';
import { useAuth } from '@/lib/auth/AuthContext';
import type { Project, ProjectStatus } from '@/types/agencyos';
import { formatPlural, formatCurrency, formatShortDate } from '@/lib/i18n';

/** First token of the signed-in user's name for the greeting (no hardcoded personas). */
function greetingName(displayName: string | undefined | null, email: string | undefined | null): string {
  const raw = displayName?.trim() || email?.split('@')[0]?.trim();
  if (!raw) return 'there';
  return raw.split(/\s+/)[0] ?? 'there';
}

// ─── Derived helpers ────────────────────────────────────────────────────────

interface Metric {
  title: string;
  /** Primary value; null for the empty / no-data case so we can render an em-dash. */
  value: string | null;
  /** Secondary line; never repeats the value. */
  change: string;
  icon: typeof CheckCircle2;
}

function deriveMetrics(projects: Project[]): Metric[] {
  const total = projects.length;

  if (total === 0) {
    // Honest empty state — no fake "0% / 1 projects" copy.
    return [
      { title: 'On-time delivery', value: null, change: 'No projects yet', icon: CheckCircle2 },
      { title: 'Active projects', value: '0', change: 'Nothing in flight', icon: Timer },
      { title: 'Total unbilled', value: formatCurrency(0), change: 'No revenue tracked', icon: DollarSign },
      { title: 'Project health', value: null, change: 'No signal yet', icon: Smile },
    ];
  }

  const completed = projects.filter((p) => p.status === 'completed').length;
  const onTrack = projects.filter((p) => ['in_progress', 'completed'].includes(p.status)).length;
  const inProgress = projects.filter((p) => p.status === 'in_progress').length;
  const needsAttention = total - onTrack;

  const totalBudget = projects.reduce((s, p) => s + (p.budget?.allocated ?? 0), 0);
  const totalSpent = projects.reduce((s, p) => s + (p.budget?.spent ?? 0), 0);
  const unbilled = totalBudget - totalSpent;

  return [
    {
      title: 'On-time delivery',
      value: `${Math.round((onTrack / total) * 100)}%`,
      change: `${formatPlural(onTrack, 'project', 'projects')} on track`,
      icon: CheckCircle2,
    },
    {
      title: 'Active projects',
      value: String(inProgress),
      change: `${formatPlural(completed, 'completed', 'completed')}`,
      icon: Timer,
    },
    {
      title: 'Total unbilled',
      value: formatCurrency(unbilled),
      change: `${formatCurrency(totalSpent)} spent`,
      icon: DollarSign,
    },
    {
      title: 'Project health',
      value: `${Math.round((onTrack / total) * 5 * 10) / 10}/5`,
      change:
        needsAttention === 0
          ? 'All clear'
          : `${formatPlural(needsAttention, 'project needs', 'projects need')} attention`,
      icon: Smile,
    },
  ];
}

/** Map engine status → UI badge label */
function statusLabel(s: ProjectStatus): string {
  switch (s) {
    case 'in_progress':
      return 'In Progress';
    case 'review':
      return 'In Review';
    case 'completed':
      return 'Completed';
    case 'cancelled':
      return 'Cancelled';
    default:
      return 'Draft';
  }
}

function statusBadge(s: ProjectStatus): string {
  switch (s) {
    case 'in_progress':
      return 'bg-green-500/20 text-green-400';
    case 'review':
      return 'bg-yellow-500/20 text-yellow-400';
    case 'completed':
      return 'bg-primary/20 text-primary';
    case 'cancelled':
      return 'bg-red-500/20 text-red-400';
    default:
      return 'bg-textMuted/20 text-textMuted';
  }
}

/** Calculate rough progress from deliverables or phases */
function projectProgress(p: Project): number {
  const phases = p.timeline?.phases ?? [];
  if (phases.length === 0) {
    if (p.status === 'completed') return 100;
    if (p.status === 'in_progress') return 50;
    return 0;
  }
  const done = phases.filter((ph) => ph.status === 'completed').length;
  return Math.round((done / phases.length) * 100);
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function Dashboard() {
  const { user } = useAuth();
  const { projects, loading: projLoading } = useProjects({}, 30_000);
  const { agents } = useAgents(30_000);
  const { online } = useHealthCheck();

  const metrics = deriveMetrics(projects);
  const loading = projLoading && projects.length === 0;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fade-in">
      {/* Header */}
      <header className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              Good{' '}
              {new Date().getHours() < 12
                ? 'morning'
                : new Date().getHours() < 18
                  ? 'afternoon'
                  : 'evening'}
              , {greetingName(user?.name, user?.email)}
            </h1>
            <p className="text-textMuted mt-1 text-sm">
              {online ? (
                <>
                  Engine online · {formatPlural(agents.length, 'agent', 'agents')} registered
                </>
              ) : (
                <span className="flex items-center gap-1">
                  <WifiOff size={14} aria-hidden="true" /> Engine offline — showing cached data
                </span>
              )}
            </p>
          </div>
        </div>
      </header>

      {/* Loading skeleton */}
      {loading ? (
        <div
          className="flex items-center gap-2 text-textMuted py-12 justify-center"
          role="status"
          aria-live="polite"
        >
          <Loader2 size={20} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
          Connecting to engine…
        </div>
      ) : (
        <>
          {/* KPI Metrics — single accent (Indicator Pink) when meaningful, muted otherwise */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {metrics.map((m, i) => {
              const Icon = m.icon;
              const hasValue = m.value !== null;
              return (
                <div
                  key={i}
                  className="bg-surface border border-border rounded-md p-5 hover:border-primary/20 transition-colors"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-textMuted text-sm font-medium">{m.title}</span>
                    <Icon
                      size={18}
                      aria-hidden="true"
                      className={hasValue ? 'text-primary' : 'text-textMuted'}
                    />
                  </div>
                  <div className="text-2xl font-bold text-white tabular-nums">
                    {hasValue ? m.value : '—'}
                  </div>
                  <div className="text-xs mt-1 text-textMuted">{m.change}</div>
                </div>
              );
            })}
          </div>

          {/* Agent Grid — pulls its own data */}
          <AgentStatusGrid />

          {/* Active Projects */}
          <div className="bg-surface border border-border rounded-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white">Active projects</h2>
              <Link
                href="/projects"
                className="text-primary hover:text-primaryHover text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-sm"
              >
                View all →
              </Link>
            </div>

            {projects.length === 0 ? (
              <p className="text-textMuted text-sm py-4">
                No projects yet. Create one via the API or the Projects page.
              </p>
            ) : (
              <div className="space-y-3">
                {projects.slice(0, 6).map((project) => {
                  const pct = projectProgress(project);
                  const agentCount = project.assignedAgents?.length ?? 0;
                  return (
                    <div
                      key={project.projectId}
                      className="flex items-center gap-4 py-2 border-b border-border/50 last:border-0"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-white font-medium text-sm truncate">
                            {project.name}
                          </span>
                          <span
                            className={`shrink-0 px-2 py-0.5 rounded-sm text-[11px] font-medium uppercase tracking-wider ${statusBadge(project.status)}`}
                          >
                            {statusLabel(project.status)}
                          </span>
                        </div>
                        <span className="text-textMuted text-xs truncate block">
                          {project.description?.slice(0, 60) || 'No description'}
                          {(project.description?.length ?? 0) > 60 ? '…' : ''}
                        </span>
                      </div>

                      {/* Progress bar */}
                      <div className="w-32 hidden sm:block shrink-0">
                        <div className="flex justify-between text-[11px] text-textMuted mb-1">
                          <span>Progress</span>
                          <span className="tabular-nums">{pct}%</span>
                        </div>
                        <div
                          className="h-1.5 bg-border rounded-full overflow-hidden"
                          role="progressbar"
                          aria-valuenow={pct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${project.name} progress`}
                        >
                          <div
                            className="h-full bg-primary transition-[width] duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      {/* Agents */}
                      <div className="text-xs text-textMuted tabular-nums whitespace-nowrap hidden lg:block shrink-0">
                        {formatPlural(agentCount, 'agent', 'agents')}
                      </div>

                      {/* Due date — locale-aware */}
                      <span className="text-xs text-textMuted tabular-nums whitespace-nowrap shrink-0">
                        {project.timeline?.expectedEndDate
                          ? formatShortDate(project.timeline.expectedEndDate)
                          : '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

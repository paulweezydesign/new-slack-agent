'use client';

/**
 * ClientPortal — the brand-grade client surface.
 *
 * Per PRODUCT.md, this is the headline value-prop: clients watch agents
 * doing real work on their projects. Wired to real data via useProjects()
 * (scoped to the client's tenantId), not the previous hardcoded demo.
 *
 * Empty state is intentional and explicit: when the agency hasn't started
 * a project for this client yet, show that honestly. No fake "Sarah Johnson"
 * progress.
 */

import { useMemo, useState } from 'react';
import { useSession, signOut } from 'next-auth/react';
import {
  Activity,
  Bot,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  LogOut,
  Folder,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { useProjects, useAgents } from '@/hooks/useAgencyAPI';
import type { Project, ProjectPhase, Agent } from '@/types/agencyos';
import { formatPlural, formatRelativeTime, formatShortDate } from '@/lib/i18n';

// ── Helpers ─────────────────────────────────────────────────────────────────

function projectProgress(project: Project): number {
  const phases = project.timeline?.phases ?? [];
  if (phases.length === 0) {
    if (project.status === 'completed') return 100;
    if (project.status === 'in_progress') return 50;
    return 0;
  }
  const done = phases.filter((p) => p.status === 'completed').length;
  return Math.round((done / phases.length) * 100);
}

function statusLabel(status: Project['status']): string {
  switch (status) {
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

function statusToneClasses(status: Project['status']): string {
  if (status === 'in_progress') return 'bg-primary/15 text-primary';
  if (status === 'review') return 'bg-primary/10 text-primary';
  if (status === 'completed') return 'bg-surfaceHighlight text-white';
  if (status === 'cancelled') return 'bg-surfaceHighlight text-textMuted';
  return 'bg-surfaceHighlight text-textMuted';
}

function phaseIcon(status: ProjectPhase['status']) {
  if (status === 'completed') return CheckCircle2;
  if (status === 'in_progress') return Loader2;
  if (status === 'cancelled') return Circle;
  return Circle;
}

function phaseTone(status: ProjectPhase['status']): string {
  if (status === 'completed') return 'text-white';
  if (status === 'in_progress') return 'text-primary';
  return 'text-textMuted';
}

// ── Component ────────────────────────────────────────────────────────────────

export function ClientPortal() {
  const { data: session } = useSession();
  const tenantId =
    (session?.user as Record<string, unknown> | undefined)?.tenantId as string | undefined;

  // Real data — same source operators see, scoped to this client's tenant.
  const { projects, loading: projectsLoading, error: projectsError } = useProjects(
    tenantId ? { tenantId } : {},
    30_000,
  );
  const { agents } = useAgents(30_000);
  const agentsById = useMemo(
    () => new Map(agents.map((a: Agent) => [a.id, a])),
    [agents],
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = useMemo(() => {
    if (projects.length === 0) return null;
    if (!selectedId) return projects[0] ?? null;
    return projects.find((p) => p.projectId === selectedId) ?? projects[0] ?? null;
  }, [projects, selectedId]);

  const [isSigningOut, setIsSigningOut] = useState(false);
  const handleSignOut = async () => {
    try {
      setIsSigningOut(true);
      await signOut({ callbackUrl: '/', redirect: true });
    } catch {
      window.location.href = '/';
    } finally {
      setIsSigningOut(false);
    }
  };

  // ── Loading state ─────────────────────────────────────────────────────────
  if (projectsLoading && projects.length === 0) {
    return (
      <div
        className="min-h-screen flex items-center justify-center bg-background"
        role="status"
        aria-live="polite"
      >
        <div className="flex flex-col items-center gap-3 text-textMuted">
          <Loader2 size={28} className="animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
          <span className="text-sm">Loading your projects…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-white">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <header className="border-b border-border bg-background">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex min-h-16 flex-col gap-4 py-4 md:flex-row md:items-center md:justify-between md:py-0">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-8 h-8 bg-primary flex items-center justify-center font-black text-white text-sm"
                aria-hidden="true"
              >
                A
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold tracking-wide text-white">
                  AGENCYOS · CLIENT PORTAL
                </h1>
                <p className="text-xs text-textMuted truncate">
                  {projects.length > 0
                    ? `Tracking ${formatPlural(projects.length, 'project', 'projects')}`
                    : 'No active projects yet'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-2" aria-label="Live updates indicator">
                <span
                  className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse motion-reduce:animate-none"
                  aria-hidden="true"
                />
                <span className="text-xs text-textMuted uppercase tracking-wider">Live</span>
              </div>

              {session?.user && (
                <div className="flex items-center gap-3">
                  <div className="text-right hidden sm:block min-w-0 max-w-[200px]">
                    <p className="truncate text-sm font-medium text-white">
                      {session.user.name}
                    </p>
                    <p className="truncate text-xs text-textMuted capitalize">
                      {(session.user as Record<string, unknown>).role as string}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={isSigningOut}
                    aria-busy={isSigningOut}
                    className="flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-surfaceHighlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSigningOut ? (
                      <>
                        <Loader2 size={14} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                        <span>Signing out…</span>
                      </>
                    ) : (
                      <>
                        <LogOut size={14} aria-hidden="true" />
                        <span>Sign out</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ── Error banner (engine unreachable) ───────────────────────────── */}
      {projectsError && (
        <div
          role="alert"
          className="border-b border-border bg-background"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-8 py-3 flex items-center gap-3 text-sm">
            <AlertTriangle size={16} className="text-primary shrink-0" aria-hidden="true" />
            <p className="text-textMuted">
              Live data is temporarily unavailable. Showing what we last knew.
            </p>
          </div>
        </div>
      )}

      {/* ── Empty state (no projects) ────────────────────────────────────── */}
      {projects.length === 0 ? (
        <main className="max-w-2xl mx-auto px-6 lg:px-8 py-24">
          <div className="border border-border bg-surface rounded-md p-10 text-center">
            <Folder size={28} className="mx-auto text-textMuted" aria-hidden="true" />
            <h2 className="mt-4 text-xl font-semibold text-white">
              No active projects yet
            </h2>
            <p className="mt-2 text-sm text-textMuted leading-relaxed max-w-md mx-auto">
              When your agency starts a project for you, it&apos;ll appear here
              with live updates from the agents working on it.
            </p>
          </div>
        </main>
      ) : (
        // ── Main grid ───────────────────────────────────────────────────────
        <main className="max-w-7xl mx-auto px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Project list */}
            <aside className="lg:col-span-1 min-w-0" aria-label="Your projects">
              <h2 className="text-xs font-medium uppercase tracking-wider text-textMuted mb-3">
                Your projects
              </h2>
              <ul className="space-y-2">
                {projects.map((project) => {
                  const isActive =
                    selected?.projectId === project.projectId;
                  return (
                    <li key={project.projectId}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(project.projectId)}
                        aria-current={isActive ? 'true' : undefined}
                        className={`w-full text-left p-3 border rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                          isActive
                            ? 'border-primary/40 bg-surface'
                            : 'border-border bg-surface hover:bg-surfaceHighlight'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="truncate text-sm font-medium text-white min-w-0">
                            {project.name}
                          </span>
                          <span
                            className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-medium tracking-wider uppercase ${statusToneClasses(
                              project.status,
                            )}`}
                          >
                            {statusLabel(project.status)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-textMuted tabular-nums">
                          <span className="truncate">
                            {project.timeline?.phases?.length
                              ? `${formatPlural(
                                  project.timeline.phases.length,
                                  'phase',
                                  'phases',
                                )}`
                              : 'No phases yet'}
                          </span>
                          <span className="shrink-0">{projectProgress(project)}%</span>
                        </div>
                        <div className="mt-2 h-1 bg-border rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary transition-[width] duration-300"
                            style={{ width: `${projectProgress(project)}%` }}
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </aside>

            {/* Project detail */}
            <section className="lg:col-span-3 min-w-0 space-y-6">
              {selected && (
                <>
                  {/* Header card */}
                  <div className="border border-border bg-surface rounded-md p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="flex-1 min-w-0">
                        <h2 className="text-2xl font-bold text-white tracking-tight">
                          {selected.name}
                        </h2>
                        <p className="mt-2 text-sm text-textMuted leading-relaxed max-w-2xl">
                          {selected.description || 'No description provided yet.'}
                        </p>

                        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-textMuted">
                          {selected.timeline?.startDate && (
                            <div className="flex items-center gap-1.5">
                              <Calendar size={14} aria-hidden="true" />
                              <dt className="sr-only">Started</dt>
                              <dd>Started {formatShortDate(selected.timeline.startDate)}</dd>
                            </div>
                          )}
                          {selected.timeline?.expectedEndDate && (
                            <div className="flex items-center gap-1.5">
                              <Clock size={14} aria-hidden="true" />
                              <dt className="sr-only">Due</dt>
                              <dd>
                                Due {formatShortDate(selected.timeline.expectedEndDate)}
                              </dd>
                            </div>
                          )}
                          {selected.timeline?.actualEndDate && (
                            <div className="flex items-center gap-1.5 text-white">
                              <CheckCircle2 size={14} aria-hidden="true" />
                              <dt className="sr-only">Completed</dt>
                              <dd>
                                Completed{' '}
                                {formatShortDate(selected.timeline.actualEndDate)}
                              </dd>
                            </div>
                          )}
                        </dl>
                      </div>

                      <div className="text-left lg:text-right shrink-0">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-medium tracking-wider uppercase ${statusToneClasses(
                            selected.status,
                          )}`}
                        >
                          {statusLabel(selected.status)}
                        </span>
                        <div className="mt-3">
                          <div className="text-3xl font-bold text-white tabular-nums">
                            {projectProgress(selected)}%
                          </div>
                          <div className="text-xs text-textMuted uppercase tracking-wider">
                            Complete
                          </div>
                        </div>
                      </div>
                    </div>

                    <div
                      className="mt-6 h-1.5 bg-border rounded-full overflow-hidden"
                      role="progressbar"
                      aria-valuenow={projectProgress(selected)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${selected.name} progress`}
                    >
                      <div
                        className="h-full bg-primary transition-[width] duration-500"
                        style={{ width: `${projectProgress(selected)}%` }}
                      />
                    </div>
                  </div>

                  {/* Team + Phases */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Team — resolved from real Agent records */}
                    <div className="border border-border bg-surface rounded-md p-6">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-textMuted mb-4 flex items-center gap-2">
                        <Bot size={14} className="text-primary" aria-hidden="true" />
                        Working on this project
                      </h3>
                      {selected.assignedAgents.length === 0 ? (
                        <p className="text-sm text-textMuted">
                          No agents assigned yet.
                        </p>
                      ) : (
                        <ul className="space-y-3">
                          {selected.assignedAgents.map((agentId) => {
                            const agent = agentsById.get(agentId);
                            const initials = (agent?.name ?? agentId)
                              .split(/\s+/)
                              .map((w) => w[0])
                              .filter(Boolean)
                              .slice(0, 2)
                              .join('')
                              .toUpperCase();
                            return (
                              <li
                                key={agentId}
                                className="flex items-center gap-3 min-w-0"
                              >
                                <div className="w-9 h-9 shrink-0 bg-surfaceHighlight text-primary rounded-md flex items-center justify-center font-mono text-sm">
                                  {initials || '··'}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-white">
                                    {agent?.name ?? agentId}
                                  </p>
                                  <p className="truncate text-xs text-textMuted capitalize">
                                    {agent?.type ?? 'agent'}
                                    {agent?.status === 'working' && ' · working now'}
                                  </p>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>

                    {/* Phases — the real activity log derived from project.timeline.phases */}
                    <div className="border border-border bg-surface rounded-md p-6">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-textMuted mb-4 flex items-center gap-2">
                        <Activity size={14} className="text-primary" aria-hidden="true" />
                        Phases
                      </h3>
                      {selected.timeline?.phases?.length ? (
                        <ol className="space-y-3">
                          {selected.timeline.phases.map((phase) => {
                            const Icon = phaseIcon(phase.status);
                            const isLive = phase.status === 'in_progress';
                            return (
                              <li
                                key={phase.phaseId}
                                className="flex items-center justify-between gap-3"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <Icon
                                    size={14}
                                    aria-hidden="true"
                                    className={`shrink-0 ${phaseTone(phase.status)} ${
                                      isLive ? 'animate-spin motion-reduce:animate-none' : ''
                                    }`}
                                  />
                                  <div className="min-w-0">
                                    <p
                                      className={`truncate text-sm ${
                                        phase.status === 'completed'
                                          ? 'text-white'
                                          : phase.status === 'in_progress'
                                            ? 'text-white font-medium'
                                            : 'text-textMuted'
                                      }`}
                                    >
                                      {phase.name}
                                    </p>
                                    {phase.endDate && (
                                      <p className="text-xs text-textMuted">
                                        {formatShortDate(phase.endDate)}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                <span
                                  className={`shrink-0 text-[11px] font-medium uppercase tracking-wider ${phaseTone(
                                    phase.status,
                                  )}`}
                                >
                                  {phase.status.replace('_', ' ')}
                                </span>
                              </li>
                            );
                          })}
                        </ol>
                      ) : (
                        <p className="text-sm text-textMuted">
                          No phases defined yet.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Deliverables (real, when present) */}
                  {selected.deliverables && selected.deliverables.length > 0 && (
                    <div className="border border-border bg-surface rounded-md p-6">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-textMuted mb-4">
                        Deliverables
                      </h3>
                      <ul className="space-y-2">
                        {selected.deliverables.map((d) => (
                          <li
                            key={d.id}
                            className="flex items-center justify-between gap-3 py-2 border-b border-border/50 last:border-0"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="font-mono text-xs text-textMuted uppercase tracking-wider shrink-0">
                                {d.type}
                              </span>
                              <span className="truncate text-sm text-white">
                                {d.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span
                                className={`text-xs uppercase tracking-wider ${
                                  d.status === 'completed'
                                    ? 'text-white'
                                    : d.status === 'in_progress'
                                      ? 'text-primary'
                                      : 'text-textMuted'
                                }`}
                              >
                                {d.status.replace('_', ' ')}
                              </span>
                              {d.url && (
                                <a
                                  href={d.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-primary hover:text-primaryHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-sm"
                                  aria-label={`Open deliverable ${d.name}`}
                                >
                                  <ArrowRight size={14} />
                                </a>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* When this phase last changed — uses relative time, locale-aware */}
                  {selected.timeline?.actualEndDate && (
                    <p className="text-xs text-textMuted text-right">
                      Last updated{' '}
                      {formatRelativeTime(new Date(selected.timeline.actualEndDate))}
                    </p>
                  )}
                </>
              )}
            </section>
          </div>
        </main>
      )}
    </div>
  );
}

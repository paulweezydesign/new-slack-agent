'use client';

import {
  Bot,
  Zap,
  WifiOff,
  Loader2,
  ClipboardList,
  Code2,
  Server,
  Palette,
  TestTube2,
  BookOpen,
  Megaphone,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import { useAgents } from '@/hooks/useAgencyAPI';
import type { Agent, AgentStatus } from '@/types/agencyos';

// Icon map per agent type — using lucide-react instead of emoji per
// PRODUCT.md ("No emoji as visual flourish").
const AGENT_ICONS: Record<string, LucideIcon> = {
  'project-manager': ClipboardList,
  frontend: Code2,
  backend: Server,
  designer: Palette,
  qa: TestTube2,
  research: BookOpen,
  social: Megaphone,
  coordinator: Workflow,
};

// Statuses that count as "busy"
const BUSY_STATUSES: AgentStatus[] = ['processing', 'working', 'active'];

function statusColor(status: AgentStatus) {
  if (BUSY_STATUSES.includes(status)) return 'bg-primary animate-pulse';
  if (status === 'error') return 'bg-red-500 animate-pulse';
  if (status === 'offline') return 'bg-textMuted/30';
  return 'bg-textMuted/50'; // idle / ready / initializing
}

function statusText(status: AgentStatus) {
  if (BUSY_STATUSES.includes(status)) return 'text-primary';
  if (status === 'error') return 'text-red-400';
  return 'text-textMuted';
}

export default function AgentStatusGrid() {
  const { agents, loading, error } = useAgents(5_000); // poll every 5 s

  const activeCount = agents.filter((a) => BUSY_STATUSES.includes(a.status)).length;

  // ─── Loading state ────────────────────────────────────────────────────────
  if (loading && agents.length === 0) {
    return (
      <div className="bg-surface border border-border p-6">
        <div className="flex items-center gap-2 text-textMuted">
          <Loader2 size={16} className="animate-spin" />
          <span className="text-sm">Loading agents…</span>
        </div>
      </div>
    );
  }

  // ─── Empty / offline state ────────────────────────────────────────────────
  if (agents.length === 0) {
    return (
      <div className="bg-surface border border-border p-6">
        <div className="flex items-center gap-2 text-textMuted">
          <WifiOff size={16} />
          <span className="text-sm">
            {error ? 'Agent system offline — start the engine to see real agents' : 'No agents registered yet'}
          </span>
        </div>
      </div>
    );
  }

  // ─── Live grid ────────────────────────────────────────────────────────────
  return (
    <div className="bg-surface border border-border p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Bot size={20} className="text-primary" />
          AI Agent Roster
          {activeCount > 0 && (
            <span className="ml-2 px-2 py-0.5 text-xs font-bold bg-primary/10 text-primary rounded-sm flex items-center gap-1">
              <Zap size={12} />
              {activeCount} active
            </span>
          )}
          {error && (
            <span className="ml-2 px-2 py-0.5 text-xs bg-yellow-500/10 text-yellow-400 rounded-sm">
              stale
            </span>
          )}
        </h2>
        <span className="text-textMuted text-xs tabular-nums">
          {agents.length} agent{agents.length !== 1 ? 's' : ''} registered
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        {agents.map((agent: Agent) => {
          const Icon = AGENT_ICONS[agent.type] ?? Bot;
          const isBusy = BUSY_STATUSES.includes(agent.status);
          const successPct = Math.round((agent.metrics?.successRate ?? 0) * 100);
          return (
            <button
              key={agent.id}
              type="button"
              aria-label={`${agent.name}, ${agent.type}, ${agent.status}. ${agent.metrics?.tasksCompleted ?? 0} tasks completed, ${successPct}% success rate.`}
              title={`${agent.name} — ${agent.currentTask || 'idle'}\n${agent.metrics?.tasksCompleted ?? 0} tasks completed (${successPct}% success)`}
              className="border border-border rounded-md p-3 text-center hover:bg-surfaceHighlight hover:border-primary/30 transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <Icon
                size={20}
                aria-hidden="true"
                className={`mx-auto mb-2 ${isBusy ? 'text-primary' : 'text-textMuted group-hover:text-white transition-colors'}`}
              />
              <div className="text-xs font-medium text-white truncate group-hover:text-primary transition-colors">
                {agent.name}
              </div>
              <div className="flex items-center justify-center gap-1 mt-2">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${statusColor(agent.status)}`}
                  aria-hidden="true"
                />
                <span className={`text-[11px] font-medium capitalize ${statusText(agent.status)}`}>
                  {agent.status}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

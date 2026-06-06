'use client';

import { AppShell } from '@/components/agencyos/AppShell';
import { AgentManager } from '@/components/dashboard/AgentManager';
import AgentStatusGrid from '@/components/agencyos/AgentStatusGrid';

export default function AgentsClient() {
  return (
    <AppShell>
      <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fade-in">
        <header>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Agent Management
          </h1>
          <p className="text-textMuted mt-1">
            Monitor and manage AI agents across your development teams
          </p>
        </header>

        {/* Live agent grid — polls every 5s */}
        <AgentStatusGrid />

        {/* Full agent manager from original dashboard */}
        <AgentManager />
      </div>
    </AppShell>
  );
}

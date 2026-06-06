'use client';

import { useState } from 'react';
import { AppShell } from '@/components/agencyos/AppShell';
import { WorkflowVisualization } from '@/components/dashboard/WorkflowVisualization';
import { WorkflowAutomationControls } from '@/components/dashboard/WorkflowAutomationControls';
import { WorkflowCreationModal } from '@/components/dashboard/WorkflowCreationModal';

export default function WorkflowsClient() {
  const [showCreateModal, setShowCreateModal] = useState(false);

  return (
    <AppShell>
      <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fade-in">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              Workflow Orchestration
            </h1>
            <p className="text-textMuted mt-1">
              Visualize and control automated development workflows
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center px-4 py-2 text-sm font-bold uppercase tracking-wider text-white bg-[#FF1493] hover:bg-[#FF1493]/90 transition-colors"
          >
            + New Workflow
          </button>
        </header>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2">
            <WorkflowVisualization />
          </div>
          <div className="xl:col-span-1">
            <WorkflowAutomationControls />
          </div>
        </div>

        <WorkflowCreationModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onWorkflowCreated={(wf: any) => {
            console.log('New workflow created:', wf);
          }}
        />
      </div>
    </AppShell>
  );
}

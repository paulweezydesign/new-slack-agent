'use client';

import { useState } from 'react';
import { WorkflowVisualization } from '@/components/dashboard/WorkflowVisualization';
import { WorkflowAutomationControls } from '@/components/dashboard/WorkflowAutomationControls';
import { WorkflowCreationModal } from '@/components/dashboard/WorkflowCreationModal';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

export default function WorkflowsPage() {
  const [showCreateModal, setShowCreateModal] = useState(false);

  const handleWorkflowCreated = (workflow: any) => {
    console.log('New workflow created:', workflow);
    // Workflow is automatically added to store by the modal
    // Could trigger additional actions here like notifications
  };

  return (
    <ProtectedRoute requiredRoles={['admin', 'agent']}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Workflow Orchestration</h1>
            <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
              Visualize and control automated development workflows across teams
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <div className="hidden sm:block text-sm text-gray-500 dark:text-gray-400">
              Last updated: {new Date().toLocaleTimeString()}
            </div>
            <button 
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700 dark:bg-purple-600 dark:hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 dark:focus:ring-offset-gray-800"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              New Workflow
            </button>
          </div>
        </div>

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
          onWorkflowCreated={handleWorkflowCreated}
        />
      </div>
    </ProtectedRoute>
  );
}

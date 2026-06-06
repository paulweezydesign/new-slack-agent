'use client';

import { useState } from 'react';
import { WorkflowOrchestrator } from '@/lib/workflow/WorkflowOrchestrator';
import { useDashboardStore } from '@/stores/dashboardStore';

interface WorkflowCreationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onWorkflowCreated?: (workflow: any) => void;
}

export function WorkflowCreationModal({ isOpen, onClose, onWorkflowCreated }: WorkflowCreationModalProps) {
  const addWorkflow = useDashboardStore((state) => state.addWorkflow);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    template: 'agile',
    priority: 'medium' as 'low' | 'medium' | 'high',
    estimatedDuration: '4-6 weeks',
    teamStructure: {
      projectManager: true,
      frontend: 1,
      backend: 1,
      designer: 1,
      research: 1,
      social: 0,
      qa: 1,
    },
  });
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    setError(null);

    try {
      const orchestrator = new WorkflowOrchestrator();
      const projectId = `workflow-${Date.now()}`;
      const tenantId = 'default-tenant';

      const result = await orchestrator.createProjectWorkflow(projectId, tenantId, {
        name: formData.name,
        description: formData.description,
        template: formData.template,
        teamStructure: formData.teamStructure,
        customConfig: {
          priority: formData.priority,
          estimatedDuration: formData.estimatedDuration,
        },
      });

      console.log('✅ Workflow created successfully:', result);
      console.log('✅ Workflow object:', result.workflow);
      
      // Persist workflow to database via API
      console.log('💾 Persisting workflow to database...');
      const persistResponse = await fetch('/api/workflows', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(result.workflow)
      });

      if (!persistResponse.ok) {
        const errorData = await persistResponse.json();
        throw new Error(errorData.error || 'Failed to persist workflow to database');
      }

      const persistResult = await persistResponse.json();
      console.log('✅ Workflow persisted to database:', persistResult);
      
      // Add workflow to store so it appears in the dashboard immediately
      addWorkflow(persistResult.workflow);
      
      console.log('✅ Workflow added to store');
      
      onWorkflowCreated?.(result.workflow);
      onClose();
      
      // Reset form
      setFormData({
        name: '',
        description: '',
        template: 'agile',
        priority: 'medium',
        estimatedDuration: '4-6 weeks',
        teamStructure: {
          projectManager: true,
          frontend: 1,
          backend: 1,
          designer: 1,
          research: 1,
          social: 0,
          qa: 1,
        },
      });
    } catch (error) {
      console.error('❌ Failed to create workflow:', error);
      setError(error instanceof Error ? error.message : 'Failed to create workflow');
    } finally {
      setIsCreating(false);
    }
  };

  const updateTeamStructure = (role: string, value: number | boolean) => {
    setFormData(prev => ({
      ...prev,
      teamStructure: {
        ...prev.teamStructure,
        [role]: value,
      },
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 transition-opacity bg-gray-500 dark:bg-gray-900 bg-opacity-75 dark:bg-opacity-75" onClick={onClose} />

        <div className="inline-block w-full max-w-2xl p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white dark:bg-gray-800 shadow-xl rounded-lg">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Create New Workflow</h3>
            <button
              onClick={onClose}
              className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 focus:outline-none"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <div className="grid grid-cols-1 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Workflow Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 dark:focus:ring-purple-400"
                  placeholder="Enter workflow name"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 dark:focus:ring-purple-400"
                  placeholder="Describe the workflow purpose and goals"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Template
                  </label>
                  <select
                    value={formData.template}
                    onChange={(e) => setFormData(prev => ({ ...prev, template: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 dark:focus:ring-purple-400"
                  >
                    <option value="agile">Agile Development</option>
                    <option value="waterfall">Waterfall</option>
                    <option value="scrum">Scrum</option>
                    <option value="kanban">Kanban</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Priority
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value as 'low' | 'medium' | 'high' }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 dark:focus:ring-purple-400"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Team Structure */}
            <div>
              <h4 className="text-md font-medium text-gray-900 dark:text-gray-100 mb-4">Team Structure</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center justify-between">
                  <label className="text-sm text-gray-700 dark:text-gray-300">Project Manager</label>
                  <input
                    type="checkbox"
                    checked={formData.teamStructure.projectManager}
                    onChange={(e) => updateTeamStructure('projectManager', e.target.checked)}
                    className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <label className="text-sm text-gray-700 dark:text-gray-300">Frontend Developers</label>
                  <input
                    type="number"
                    min="0"
                    max="5"
                    value={formData.teamStructure.frontend}
                    onChange={(e) => updateTeamStructure('frontend', parseInt(e.target.value))}
                    className="w-16 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 dark:focus:ring-purple-400"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <label className="text-sm text-gray-700 dark:text-gray-300">Backend Developers</label>
                  <input
                    type="number"
                    min="0"
                    max="5"
                    value={formData.teamStructure.backend}
                    onChange={(e) => updateTeamStructure('backend', parseInt(e.target.value))}
                    className="w-16 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 dark:focus:ring-purple-400"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <label className="text-sm text-gray-700 dark:text-gray-300">Designers</label>
                  <input
                    type="number"
                    min="0"
                    max="5"
                    value={formData.teamStructure.designer}
                    onChange={(e) => updateTeamStructure('designer', parseInt(e.target.value))}
                    className="w-16 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 dark:focus:ring-purple-400"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <label className="text-sm text-gray-700 dark:text-gray-300">Research Agents</label>
                  <input
                    type="number"
                    min="0"
                    max="3"
                    value={formData.teamStructure.research}
                    onChange={(e) => updateTeamStructure('research', parseInt(e.target.value))}
                    className="w-16 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 dark:focus:ring-purple-400"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <label className="text-sm text-gray-700 dark:text-gray-300">QA Engineers</label>
                  <input
                    type="number"
                    min="0"
                    max="3"
                    value={formData.teamStructure.qa}
                    onChange={(e) => updateTeamStructure('qa', parseInt(e.target.value))}
                    className="w-16 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 dark:focus:ring-purple-400"
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="p-3 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
                {error}
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 dark:focus:ring-purple-400"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isCreating}
                className="px-4 py-2 text-sm font-medium text-white bg-purple-600 dark:bg-purple-700 border border-transparent rounded-md hover:bg-purple-700 dark:hover:bg-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-500 dark:focus:ring-purple-400 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isCreating ? 'Creating...' : 'Create Workflow'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
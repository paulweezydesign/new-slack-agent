// @ts-nocheck
'use client';

import { useState, useEffect } from 'react';
import { useWorkflowData, useDashboardStore } from '@/stores/dashboardStore';
import { WorkflowOrchestrator } from '@/lib/workflow/WorkflowOrchestrator';
import { WorkflowAutomationControls } from './WorkflowAutomationControls';
import type { ProjectWorkflow } from '@/lib/workflow/types';

export function WorkflowVisualization() {
  const workflows = useDashboardStore((state) => state.workflows);
  const isLoading = useDashboardStore((state) => state.isLoadingWorkflows);
  const setWorkflows = useDashboardStore((state) => state.setWorkflows);
  const setLoadingState = useDashboardStore((state) => state.setLoadingState);
  const [orchestrator] = useState(() => new WorkflowOrchestrator());
  const [selectedWorkflow, setSelectedWorkflow] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'timeline' | 'kanban' | 'automation'>('timeline');
  const [initialized, setInitialized] = useState(false);

  // Debug log workflows changes
  useEffect(() => {
    console.log('📊 WorkflowVisualization: workflows updated', workflows.length, workflows);
  }, [workflows]);

  useEffect(() => {
    const loadWorkflows = async () => {
      if (initialized) return; // Prevent multiple initializations
      
      setLoadingState('isLoadingWorkflows', true);
      try {
        // Try to load workflows from API first
        console.log('📡 Loading workflows from API...');
        
        const response = await fetch('/api/workflows?tenantId=default-tenant');
        
        if (response.ok) {
          const data = await response.json();
          console.log('✅ Loaded workflows from API:', data.workflows.length);
          
          if (data.workflows.length > 0) {
            setWorkflows(data.workflows);
          } else {
            // Fallback to sample workflows if no workflows exist
            console.log('📊 No workflows found, using sample data');
            const sampleWorkflows = getSampleWorkflows();
            setWorkflows(sampleWorkflows);
          }
        } else {
          // Fallback to sample workflows if API fails
          console.log('⚠️ API failed, using sample workflows');
          const sampleWorkflows = getSampleWorkflows();
          setWorkflows(sampleWorkflows);
        }
        
        setInitialized(true);
      } catch (error) {
        console.error('❌ Failed to load workflows:', error);
        // Fallback to sample workflows on error
        const sampleWorkflows = getSampleWorkflows();
        setWorkflows(sampleWorkflows);
        setInitialized(true);
      } finally {
        setLoadingState('isLoadingWorkflows', false);
      }
    };

    loadWorkflows();
  }, [workflows.length, initialized, setWorkflows, setLoadingState]);

  const getSampleWorkflows = (): ProjectWorkflow[] => [
    {
      id: 'wf-1',
      projectId: 'proj-1',
      tenantId: 'demo-tenant',
      name: 'E-commerce Platform Workflow',
      description: 'End-to-end development workflow for e-commerce platform',
      currentPhase: 'development',
      status: 'in-progress',
      phases: [
        {
          id: 'phase-1',
          name: 'research-discovery',
          displayName: 'Research & Discovery',
          description: 'Market research and requirements gathering',
          status: 'completed',
          order: 1,
          estimatedDuration: 14,
          tasks: [],
          dependencies: [],
        },
        {
          id: 'phase-2',
          name: 'design',
          displayName: 'Design',
          description: 'UI/UX design and prototyping',
          status: 'completed',
          order: 2,
          estimatedDuration: 21,
          tasks: [],
          dependencies: ['phase-1'],
        },
        {
          id: 'phase-3',
          name: 'development',
          displayName: 'Development',
          description: 'Frontend and backend development',
          status: 'in-progress',
          order: 3,
          estimatedDuration: 42,
          tasks: [],
          dependencies: ['phase-2'],
        },
        {
          id: 'phase-4',
          name: 'integration-testing',
          displayName: 'Integration & Testing',
          description: 'System integration and comprehensive testing',
          status: 'pending',
          order: 4,
          estimatedDuration: 14,
          tasks: [],
          dependencies: ['phase-3'],
        },
        {
          id: 'phase-5',
          name: 'launch',
          displayName: 'Launch',
          description: 'Deployment and go-live activities',
          status: 'pending',
          order: 5,
          estimatedDuration: 7,
          tasks: [],
          dependencies: ['phase-4'],
        },
      ],
      tasks: [],
      teamConfiguration: {
        agents: [
          { type: 'project-manager', agentId: 'pm-1' },
          { type: 'frontend', agentId: 'fe-1' },
          { type: 'backend', agentId: 'be-1' },
          { type: 'designer', agentId: 'design-1' },
        ],
      },
      timeline: {
        startDate: new Date('2024-01-15'),
        estimatedEndDate: new Date('2024-04-15'),
      },
    },
    {
      id: 'wf-2',
      projectId: 'proj-2',
      tenantId: 'demo-tenant',
      name: 'Healthcare Portal Workflow',
      description: 'Patient management system development workflow',
      currentPhase: 'design',
      status: 'in-progress',
      phases: [
        {
          id: 'phase-1',
          name: 'research-discovery',
          displayName: 'Research & Discovery',
          description: 'Healthcare compliance and requirements research',
          status: 'completed',
          order: 1,
          estimatedDuration: 21,
          tasks: [],
          dependencies: [],
        },
        {
          id: 'phase-2',
          name: 'design',
          displayName: 'Design',
          description: 'HIPAA-compliant UI/UX design',
          status: 'in-progress',
          order: 2,
          estimatedDuration: 28,
          tasks: [],
          dependencies: ['phase-1'],
        },
        {
          id: 'phase-3',
          name: 'development',
          displayName: 'Development',
          description: 'Secure healthcare system development',
          status: 'pending',
          order: 3,
          estimatedDuration: 56,
          tasks: [],
          dependencies: ['phase-2'],
        },
        {
          id: 'phase-4',
          name: 'integration-testing',
          displayName: 'Integration & Testing',
          description: 'Security testing and compliance validation',
          status: 'pending',
          order: 4,
          estimatedDuration: 21,
          tasks: [],
          dependencies: ['phase-3'],
        },
        {
          id: 'phase-5',
          name: 'launch',
          displayName: 'Launch',
          description: 'Secure deployment and certification',
          status: 'pending',
          order: 5,
          estimatedDuration: 14,
          tasks: [],
          dependencies: ['phase-4'],
        },
      ],
      tasks: [],
      teamConfiguration: {
        agents: [
          { type: 'project-manager', agentId: 'pm-2' },
          { type: 'research', agentId: 'research-1' },
          { type: 'designer', agentId: 'design-2' },
          { type: 'frontend', agentId: 'fe-2' },
          { type: 'backend', agentId: 'be-2' },
        ],
      },
      timeline: {
        startDate: new Date('2024-02-01'),
        estimatedEndDate: new Date('2024-07-01'),
      },
    },
  ];

  const displayWorkflows = workflows.length > 0 ? workflows : getSampleWorkflows();
  const selectedWorkflowData = selectedWorkflow 
    ? displayWorkflows.find(w => w.id === selectedWorkflow)
    : displayWorkflows[0];

  const getPhaseColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500';
      case 'in-progress': return 'bg-blue-500';
      case 'pending': return 'bg-gray-300';
      case 'blocked': return 'bg-red-500';
      default: return 'bg-gray-300';
    }
  };

  const getPhaseTextColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-700';
      case 'in-progress': return 'text-blue-700';
      case 'pending': return 'text-gray-500';
      case 'blocked': return 'text-red-700';
      default: return 'text-gray-500';
    }
  };

  const TimelineView = ({ workflow }: { workflow: ProjectWorkflow }) => (
    <div className="space-y-6">
      <div className="relative">
        {/* Timeline Line */}
        <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gray-300"></div>
        
        {workflow.phases.map((phase) => {
          const isActive = phase.status === 'in-progress';
          const isCompleted = phase.status === 'completed';
          
          return (
            <div key={phase.id} className="relative flex items-start space-x-4 pb-8">
              {/* Phase Indicator */}
              <div className={`relative z-10 flex items-center justify-center w-16 h-16 rounded-full border-4 ${
                isCompleted ? 'bg-green-100 border-green-500' :
                isActive ? 'bg-blue-100 border-blue-500 animate-pulse' :
                'bg-gray-100 border-gray-300'
              }`}>
                {isCompleted ? (
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : isActive ? (
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                ) : (
                  <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
                )}
              </div>
              
              {/* Phase Content */}
              <div className="flex-1 min-w-0">
                <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className={`text-lg font-semibold ${getPhaseTextColor(phase.status)}`}>
                        {phase.displayName}
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">{phase.description}</p>
                    </div>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      phase.status === 'completed' ? 'bg-green-100 text-green-800' :
                      phase.status === 'in-progress' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {phase.status}
                    </span>
                  </div>
                  
                  <div className="flex items-center space-x-4 text-sm text-gray-500">
                    <span className="flex items-center">
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {phase.estimatedDuration} days
                    </span>
                    <span>Order: {phase.order}</span>
                    {phase.dependencies.length > 0 && (
                      <span className="flex items-center">
                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18" />
                        </svg>
                        Depends on: {phase.dependencies.length}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const KanbanView = ({ workflow }: { workflow: ProjectWorkflow }) => (
    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
      {workflow.phases.map((phase) => (
        <div key={phase.id} className="bg-gray-50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900 text-sm">{phase.displayName}</h3>
            <span className={`w-3 h-3 rounded-full ${getPhaseColor(phase.status)}`}></span>
          </div>
          
          <div className="bg-white border border-gray-200 rounded-lg p-4 mb-3">
            <p className="text-xs text-gray-600 mb-2">{phase.description}</p>
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>{phase.estimatedDuration}d</span>
              <span className={`px-2 py-1 rounded-full ${getPhaseTextColor(phase.status)} bg-opacity-10`}>
                {phase.status}
              </span>
            </div>
          </div>
          
          {/* Placeholder for tasks */}
          <div className="text-xs text-gray-400 text-center py-2">
            {phase.tasks?.length || 0} tasks
          </div>
        </div>
      ))}
    </div>
  );

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-6"></div>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
                <div className="flex-1 h-20 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Workflow Visualization</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {displayWorkflows.length} active workflows
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          {/* Workflow Selector */}
          <select
            value={selectedWorkflow || displayWorkflows[0]?.id || ''}
            onChange={(e) => setSelectedWorkflow(e.target.value)}
            className="border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
          >
            {displayWorkflows.map(workflow => (
              <option key={workflow.id} value={workflow.id}>
                {workflow.name}
              </option>
            ))}
          </select>
          
          {/* View Mode Toggle */}
          <div className="flex border border-gray-300 dark:border-gray-600 rounded-md">
            <button
              onClick={() => setViewMode('timeline')}
              className={`px-3 py-2 text-sm font-medium rounded-l-md ${
                viewMode === 'timeline' 
                  ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-600' 
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 bg-white dark:bg-gray-700'
              }`}
            >
              Timeline
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`px-3 py-2 text-sm font-medium ${
                viewMode === 'kanban' 
                  ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-600' 
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 bg-white dark:bg-gray-700'
              }`}
            >
              Kanban
            </button>
            <button
              onClick={() => setViewMode('automation')}
              className={`px-3 py-2 text-sm font-medium rounded-r-md ${
                viewMode === 'automation' 
                  ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-600' 
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 bg-white dark:bg-gray-700'
              }`}
            >
              Automation
            </button>
          </div>
        </div>
      </div>

      {/* Workflow Details */}
      {selectedWorkflowData && (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100">{selectedWorkflowData.name}</h3>
              <p className="text-gray-600 dark:text-gray-400 mt-1">{selectedWorkflowData.description}</p>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300">
                {selectedWorkflowData.status}
              </span>
              <p className="text-sm text-gray-500 mt-1">
                Current: {selectedWorkflowData.currentPhase?.replace('-', ' ')}
              </p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900">
                {selectedWorkflowData.phases.filter(p => p.status === 'completed').length}
              </div>
              <div className="text-sm text-gray-600">Completed Phases</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {selectedWorkflowData.phases.filter(p => p.status === 'in-progress').length}
              </div>
              <div className="text-sm text-gray-600">Active Phases</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-600">
                {selectedWorkflowData.teamConfiguration?.agents?.length || 0}
              </div>
              <div className="text-sm text-gray-600">Team Members</div>
            </div>
          </div>
        </div>
      )}

      {/* Workflow Visualization */}
      {viewMode === 'automation' ? (
        <WorkflowAutomationControls />
      ) : selectedWorkflowData ? (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          {viewMode === 'timeline' ? (
            <TimelineView workflow={selectedWorkflowData} />
          ) : (
            <KanbanView workflow={selectedWorkflowData} />
          )}
        </div>
      ) : null}
    </div>
  );
}

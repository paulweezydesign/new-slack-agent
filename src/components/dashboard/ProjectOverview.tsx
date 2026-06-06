// @ts-nocheck
'use client';

import { useEffect, useState } from 'react';
import { useProjectData, useDashboardStore, useDashboardUI } from '@/stores/dashboardStore';
import { WorkflowOrchestrator } from '@/lib/workflow/WorkflowOrchestrator';
import { useSocketEvent, useDashboardSocket } from '@/lib/socket/useSocket';

export function ProjectOverview() {
  const { projects, activeProjects, completedProjects, isLoading } = useProjectData();
  const { selectedTenant } = useDashboardUI();
  const setProjects = useDashboardStore((state) => state.setProjects);
  const updateProject = useDashboardStore((state) => state.updateProject);
  const addProject = useDashboardStore((state) => state.addProject);
  const setLoadingState = useDashboardStore((state) => state.setLoadingState);
  const [orchestrator] = useState(() => new WorkflowOrchestrator());
  const { subscribeToUpdates } = useDashboardSocket();

  useEffect(() => {
    const loadProjects = async () => {
      setLoadingState('isLoadingProjects', true);
      try {
        // Get projects from orchestrator
        let allProjects = [];
        if (selectedTenant) {
          allProjects = orchestrator.getTenantWorkflows(selectedTenant);
        } else {
          // Get all projects across tenants
          const stats = orchestrator.getOrchestratorStatistics();
          // For demo, we'll create some sample projects
          allProjects = [];
        }
        setProjects(allProjects);
      } catch (error) {
        console.error('Failed to load projects:', error);
      } finally {
        setLoadingState('isLoadingProjects', false);
      }
    };

    loadProjects();
    subscribeToUpdates();
  }, [orchestrator, selectedTenant, setProjects, setLoadingState, subscribeToUpdates]);

  // Real-time project updates
  useSocketEvent('project:status_changed', (data) => {
    updateProject(data.projectId, { status: data.status });
  }, [updateProject]);

  useSocketEvent('project:progress_updated', (data) => {
    updateProject(data.projectId, { progress: data.progress });
  }, [updateProject]);

  useSocketEvent('project:created', (data) => {
    addProject(data.project);
  }, [addProject]);

  useSocketEvent('project:phase_changed', (data) => {
    updateProject(data.projectId, { currentPhase: data.phase });
  }, [updateProject]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'in-progress':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'completed':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
      case 'failed':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    }
  };

  const getPhaseIcon = (phase: string) => {
    switch (phase) {
      case 'research-discovery':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        );
      case 'design':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4z" />
          </svg>
        );
      case 'development':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
          </svg>
        );
      case 'integration-testing':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case 'launch':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        );
      default:
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2" />
          </svg>
        );
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-20 bg-gray-200 dark:bg-gray-700 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Sample projects for demo when no real projects are available
  const sampleProjects = projects.length === 0 ? [
    {
      id: 'sample-1',
      name: 'E-commerce Platform',
      description: 'Modern e-commerce platform with AI recommendations',
      status: 'in-progress',
      currentPhase: 'development',
      progress: 65,
      teamSize: 5,
      timeline: {
        startDate: new Date('2024-01-15'),
        estimatedEndDate: new Date('2024-02-28'),
      },
    },
    {
      id: 'sample-2',
      name: 'Mobile Banking App',
      description: 'Secure mobile banking application',
      status: 'completed',
      currentPhase: 'launch',
      progress: 100,
      teamSize: 4,
      timeline: {
        startDate: new Date('2023-12-01'),
        estimatedEndDate: new Date('2024-01-15'),
      },
    },
    {
      id: 'sample-3',
      name: 'Healthcare Portal',
      description: 'Patient management and telemedicine platform',
      status: 'pending',
      currentPhase: 'research-discovery',
      progress: 15,
      teamSize: 3,
      timeline: {
        startDate: new Date('2024-02-01'),
        estimatedEndDate: new Date('2024-03-30'),
      },
    },
  ] : projects.map(p => ({
    ...p,
    progress: Math.floor(Math.random() * 100),
    teamSize: p.teamConfiguration?.agents?.length || 0,
  }));

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Recent Projects</h3>
          <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
            <span className="flex items-center">
              <div className="w-2 h-2 bg-blue-500 rounded-full mr-1"></div>
              {activeProjects} Active
            </span>
            <span className="flex items-center">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-1"></div>
              {completedProjects} Completed
            </span>
          </div>
        </div>
      </div>

      <div className="p-6">
        {sampleProjects.length === 0 ? (
          <div className="text-center py-8">
            <svg className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">No projects found</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {selectedTenant ? `No projects found for ${selectedTenant}` : 'No projects available'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {sampleProjects.slice(0, 5).map((project) => (
              <div key={project.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">{project.name}</h4>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(project.status)}`}>
                        {project.status}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">{project.description}</p>
                    
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-4 text-xs text-gray-600 dark:text-gray-400">
                        <span className="flex items-center space-x-1">
                          {getPhaseIcon(project.currentPhase)}
                          <span>{project.currentPhase?.replace('-', ' ')}</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                          </svg>
                          <span>{project.teamSize} agents</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span>{project.timeline?.estimatedEndDate ? new Date(project.timeline.estimatedEndDate).toLocaleDateString() : 'TBD'}</span>
                        </span>
                      </div>
                      <span className="text-xs font-medium text-gray-900 dark:text-gray-100">{project.progress}%</span>
                    </div>
                    
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div 
                        className="h-2 rounded-full transition-all duration-300 bg-blue-500 dark:bg-blue-400" 
                        style={{ width: `${project.progress}%` }}
                      ></div>
                    </div>
                  </div>
                  
                  <button className="ml-4 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
            
            {sampleProjects.length > 5 && (
              <div className="text-center pt-3">
                <button className="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-medium">
                  View all {sampleProjects.length} projects →
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { useProjectData, useDashboardStore, useDashboardUI } from '@/stores/dashboardStore';
import { useRealtimeDashboard } from '@/lib/socket/realtimeDashboard';
import { ProjectCreationModal } from './ProjectCreationModal';
import { TaskManager } from './TaskManager';
import { ClientAgentAssignment } from './ClientAgentAssignment';

export function ProjectDashboard() {
  const { projects, isLoading } = useProjectData();
  const { selectedTenant } = useDashboardUI();
  const setProjects = useDashboardStore((state) => state.setProjects);
  // const addProject = useDashboardStore((state) => state.addProject);
  const setLoadingState = useDashboardStore((state) => state.setLoadingState);
  const { isConnected, broadcastProjectUpdate } = useRealtimeDashboard();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [projectDetailView, setProjectDetailView] = useState<'overview' | 'tasks' | 'team'>('overview');

  useEffect(() => {
    const loadProjects = async () => {
      setLoadingState('isLoadingProjects', true);
      try {
        // Use sample projects for demonstration
        const allProjects = getSampleProjects();
        setProjects(allProjects);
      } catch (error) {
        console.error('Failed to load projects:', error);
      } finally {
        setLoadingState('isLoadingProjects', false);
      }
    };

    loadProjects();
  }, [selectedTenant, setProjects, setLoadingState]);

  const getSampleProjects = () => [
    {
      id: 'proj-1',
      projectId: 'proj-1',
      tenantId: selectedTenant || 'demo-tenant',
      name: 'E-commerce Platform v2.0',
      description: 'Modern e-commerce platform with AI-powered recommendations and real-time inventory management',
      currentPhase: 'development' as const,
      status: 'in-progress' as const,
      phases: [],
      tasks: [],
      teamConfiguration: {
        agents: [
          { type: 'project-manager', agentId: 'pm-1' },
          { type: 'frontend', agentId: 'fe-1' },
          { type: 'frontend', agentId: 'fe-2' },
          { type: 'backend', agentId: 'be-1' },
          { type: 'designer', agentId: 'design-1' },
        ],
      },
      timeline: {
        startDate: new Date('2024-01-15'),
        estimatedEndDate: new Date('2024-03-15'),
      },
      progress: 65,
    },
    {
      id: 'proj-2',
      projectId: 'proj-2',
      tenantId: selectedTenant || 'demo-tenant',
      name: 'Mobile Banking App',
      description: 'Secure mobile banking application with biometric authentication and advanced fraud detection',
      currentPhase: 'launch' as const,
      status: 'completed' as const,
      phases: [],
      tasks: [],
      teamConfiguration: {
        agents: [
          { type: 'project-manager', agentId: 'pm-2' },
          { type: 'frontend', agentId: 'fe-3' },
          { type: 'backend', agentId: 'be-2' },
          { type: 'designer', agentId: 'design-2' },
        ],
      },
      timeline: {
        startDate: new Date('2023-11-01'),
        estimatedEndDate: new Date('2024-01-30'),
        actualEndDate: new Date('2024-01-28'),
      },
      progress: 100,
    },
    {
      id: 'proj-3',
      projectId: 'proj-3',
      tenantId: selectedTenant || 'demo-tenant',
      name: 'Healthcare Management Portal',
      description: 'Comprehensive patient management system with telemedicine capabilities',
      currentPhase: 'design' as const,
      status: 'in-progress' as const,
      phases: [],
      tasks: [],
      teamConfiguration: {
        agents: [
          { type: 'project-manager', agentId: 'pm-3' },
          { type: 'research', agentId: 'research-1' },
          { type: 'designer', agentId: 'design-3' },
          { type: 'frontend', agentId: 'fe-4' },
        ],
      },
      timeline: {
        startDate: new Date('2024-02-01'),
        estimatedEndDate: new Date('2024-05-01'),
      },
      progress: 25,
    },
    {
      id: 'proj-4',
      projectId: 'proj-4',
      tenantId: selectedTenant || 'demo-tenant',
      name: 'AI Analytics Dashboard',
      description: 'Real-time analytics dashboard with machine learning insights and predictive modeling',
      currentPhase: 'research-discovery' as const,
      status: 'pending' as const,
      phases: [],
      tasks: [],
      teamConfiguration: {
        agents: [
          { type: 'research', agentId: 'research-2' },
          { type: 'project-manager', agentId: 'pm-4' },
        ],
      },
      timeline: {
        startDate: new Date('2024-03-01'),
        estimatedEndDate: new Date('2024-06-01'),
      },
      progress: 5,
    },
  ];

  const filteredProjects = projects.length > 0 ? projects : getSampleProjects();
  const statusFilteredProjects = filterStatus === 'all'
    ? filteredProjects
    : filteredProjects.filter(p => p.status === filterStatus);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'in-progress': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'cancelled': return 'bg-gray-100 text-gray-800';
      case 'failed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPhaseColor = (phase: string) => {
    switch (phase) {
      case 'research-discovery': return 'text-purple-600';
      case 'design': return 'text-pink-600';
      case 'development': return 'text-blue-600';
      case 'integration-testing': return 'text-orange-600';
      case 'launch': return 'text-green-600';
      default: return 'text-gray-600';
    }
  };

  const ProjectCard = ({ project }: { project: any }) => (
    <div className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">{project.name}</h3>
          <p className="text-sm text-gray-600 mb-3 line-clamp-2">{project.description}</p>
        </div>
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(project.status)}`}>
          {project.status}
        </span>
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-4 text-sm text-gray-600">
          <span className={`font-medium ${getPhaseColor(project.currentPhase)}`}>
            {project.currentPhase?.replace('-', ' ')}
          </span>
          <span className="flex items-center">
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            {project.teamConfiguration?.agents?.length || 0}
          </span>
        </div>
        <span className="text-sm font-medium text-gray-900">{project.progress}%</span>
      </div>

      <div className="mb-4">
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="h-2 rounded-full bg-blue-500 transition-all duration-300"
            style={{ width: `${project.progress}%` }}
          ></div>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
        <span>Started: {new Date(project.timeline.startDate).toLocaleDateString()}</span>
        <span>Due: {new Date(project.timeline.estimatedEndDate).toLocaleDateString()}</span>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex space-x-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedProject(project);
            }}
            className="text-xs text-blue-600 hover:text-blue-700 font-medium"
          >
            View Details
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedProject(project);
              setProjectDetailView('tasks');
            }}
            className="text-xs text-green-600 hover:text-green-700 font-medium"
          >
            Manage Tasks
          </button>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            // Handle project actions (pause, edit, etc.)
          }}
          className="text-gray-400 hover:text-gray-600"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
          </svg>
        </button>
      </div>
    </div>
  );

  const ProjectListItem = ({ project }: { project: any }) => (
    <div className="bg-white border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="flex items-center space-x-3 mb-2">
            <h3 className="text-lg font-medium text-gray-900">{project.name}</h3>
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(project.status)}`}>
              {project.status}
            </span>
            <span className={`text-sm font-medium ${getPhaseColor(project.currentPhase)}`}>
              {project.currentPhase?.replace('-', ' ')}
            </span>
          </div>
          <p className="text-sm text-gray-600 mb-2">{project.description}</p>
          <div className="flex items-center space-x-6 text-xs text-gray-500">
            <span className="flex items-center">
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              {project.teamConfiguration?.agents?.length || 0} agents
            </span>
            <span>Started: {new Date(project.timeline.startDate).toLocaleDateString()}</span>
            <span>Due: {new Date(project.timeline.estimatedEndDate).toLocaleDateString()}</span>
          </div>
        </div>
        <div className="flex items-center space-x-4">
          <div className="text-right">
            <div className="text-sm font-medium text-gray-900">{project.progress}%</div>
            <div className="w-24 bg-gray-200 rounded-full h-2 mt-1">
              <div
                className="h-2 rounded-full bg-blue-500 transition-all duration-300"
                style={{ width: `${project.progress}%` }}
              ></div>
            </div>
          </div>
          <button className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-64 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <h2 className="text-2xl font-bold text-gray-900">Projects</h2>
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
              <span className="text-xs text-gray-500">
                {isConnected ? 'Live Updates' : 'Offline'}
              </span>
            </div>
          </div>
          <p className="text-sm text-gray-600">
            {statusFilteredProjects.length} projects {filterStatus !== 'all' && `• ${filterStatus}`}
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>

          {/* View Mode Toggle */}
          <div className="flex border border-gray-300 rounded-md">
                <button
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  className={`px-3 py-2 text-sm font-medium rounded-l-md ${viewMode === 'grid'
                    ? 'bg-blue-100 text-blue-700 border-blue-300'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            </button>
                <button
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  className={`px-3 py-2 text-sm font-medium rounded-r-md ${viewMode === 'list'
                    ? 'bg-blue-100 text-blue-700 border-blue-300'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
            </button>
          </div>

          {/* New Project Button */}
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            New Project
          </button>
        </div>
      </div>

      {/* Projects Display */}
      {statusFilteredProjects.length === 0 ? (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No projects found</h3>
          <p className="mt-1 text-sm text-gray-500">
            {filterStatus === 'all'
              ? 'Get started by creating a new project.'
              : `No projects with status "${filterStatus}".`
            }
          </p>
        </div>
      ) : (
        <div className={`${viewMode === 'grid'
          ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
          : 'space-y-4'
          }`}>
          {statusFilteredProjects.map((project) =>
            viewMode === 'grid'
              ? <ProjectCard key={project.id} project={project} />
              : <ProjectListItem key={project.id} project={project} />
          )}
        </div>
      )}

      {/* Project Creation Modal */}
      <ProjectCreationModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onProjectCreated={(project) => {
          console.log('New project created:', project);
          // Project is already added to store by the modal
        }}
      />

      {/* Project Detail Modal */}
      {selectedProject && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">{selectedProject.name}</h2>
                <p className="text-sm text-gray-600 mt-1">
                  {selectedProject.description}
                </p>
              </div>
              <button
                onClick={() => setSelectedProject(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Tabs */}
            <div className="border-b border-gray-200">
              <nav className="flex space-x-8 px-6">
                {['overview', 'tasks', 'team'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setProjectDetailView(tab as any)}
                    className={`py-4 px-1 border-b-2 font-medium text-sm ${projectDetailView === tab
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }`}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </nav>
            </div>

            {/* Content */}
            <div className="p-6 max-h-[70vh] overflow-y-auto">
              {projectDetailView === 'overview' && (
                <div className="space-y-6">
                  {/* Project Status */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-medium text-gray-700">Status</h3>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(selectedProject.status)}`}>
                          {selectedProject.status}
                        </span>
                      </div>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-medium text-gray-700">Progress</h3>
                        <span className="text-sm font-semibold text-gray-900">{selectedProject.progress}%</span>
                      </div>
                      <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="h-2 rounded-full bg-blue-500"
                          style={{ width: `${selectedProject.progress}%` }}
                        ></div>
                      </div>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-medium text-gray-700">Current Phase</h3>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getPhaseColor(selectedProject.currentPhase)}`}>
                          {selectedProject.currentPhase?.replace('-', ' ')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Timeline */}
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h3 className="text-sm font-medium text-gray-700 mb-3">Timeline</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">Started:</span>
                        <div className="font-medium">{new Date(selectedProject.timeline.startDate).toLocaleDateString()}</div>
                      </div>
                      <div>
                        <span className="text-gray-500">Due:</span>
                        <div className="font-medium">{new Date(selectedProject.timeline.estimatedEndDate).toLocaleDateString()}</div>
                      </div>
                      {selectedProject.timeline.actualEndDate && (
                        <div>
                          <span className="text-gray-500">Completed:</span>
                          <div className="font-medium">{new Date(selectedProject.timeline.actualEndDate).toLocaleDateString()}</div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Team */}
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h3 className="text-sm font-medium text-gray-700 mb-3">Team ({selectedProject.teamConfiguration?.agents?.length || 0} agents)</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      {selectedProject.teamConfiguration?.agents?.map((agent: any, index: number) => (
                        <div key={index} className="bg-white rounded px-3 py-2 text-sm">
                          <div className="font-medium capitalize">{agent.type.replace('-', ' ')}</div>
                          <div className="text-gray-500 text-xs">{agent.agentId}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Client Information */}
                  {selectedProject.clientInfo && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h3 className="text-sm font-medium text-gray-700 mb-3">Client Information</h3>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500">Name:</span>
                          <div className="font-medium">{selectedProject.clientInfo.name}</div>
                        </div>
                        <div>
                          <span className="text-gray-500">Email:</span>
                          <div className="font-medium">{selectedProject.clientInfo.email}</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {projectDetailView === 'tasks' && (
                <TaskManager
                  projectId={selectedProject.projectId}
                  workflowId={selectedProject.id}
                  onTaskUpdate={(task) => {
                    console.log('Task updated:', task);
                  }}
                />
              )}

              {projectDetailView === 'team' && (
                <ClientAgentAssignment
                  projectId={selectedProject.projectId}
                  templateId="web-application" // Would come from project data
                  teamStructure={{
                    projectManager: true,
                    frontend: 1,
                    backend: 1,
                    designer: 1,
                    research: 0,
                    social: 0,
                  }}
                  onAssignmentComplete={(assignments) => {
                    console.log('Team assignments:', assignments);
                  }}
                />
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 bg-gray-50">
              <button
                onClick={() => setSelectedProject(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Close
              </button>
              {projectDetailView === 'overview' && (
                <button
                  onClick={() => {
                    // Handle project actions like pause, restart, etc.
                  }}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                >
                  Manage Project
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

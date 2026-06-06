import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { shallow } from 'zustand/shallow';
import { useEffect, useState } from 'react';
import type { ProjectWorkflow, WorkflowMetrics } from '@/lib/workflow/types';
import type { BaseAgent } from '@/lib/agents/BaseAgent';
import type { Agent } from '@/types/agent';
import type { Task } from '@/types/project';
import type {
  DashboardAnalytics,
  ProjectMetrics,
  AgentPerformanceMetrics,
  ClientSatisfactionMetrics,
  FinancialMetrics,
  TimeRange,
  AnalyticsFilters
} from '@/types/analytics';

interface DashboardState {
  // Agent State (BaseAgent for factory, Agent for UI)
  agents: Agent[];
  activeAgents: number;
  totalAgents: number;
  agentsByType: Record<string, number>;

  // Task State
  tasks: Task[];
  tasksByAgent: Record<string, Task[]>;
  tasksByStatus: Record<string, number>;

  // Project State
  projects: ProjectWorkflow[];
  activeProjects: number;
  completedProjects: number;

  // Workflow State
  workflows: ProjectWorkflow[];
  workflowMetrics: Record<string, WorkflowMetrics>;

  // System Metrics
  systemHealth: {
    uptime: number;
    memoryUsage: number;
    cpuUsage: number;
    activeConnections: number;
  };

  // Analytics State
  analytics: DashboardAnalytics | null;
  projectMetrics: ProjectMetrics[];
  agentPerformanceMetrics: AgentPerformanceMetrics[];
  clientSatisfactionMetrics: ClientSatisfactionMetrics[];
  financialMetrics: FinancialMetrics | null;
  analyticsFilters: AnalyticsFilters;
  analyticsTimeRange: TimeRange;

  // UI State
  selectedTenant: string | null;
  dashboardView: 'overview' | 'agents' | 'projects' | 'workflows' | 'analytics' | 'outputs';
  analyticsView: 'dashboard' | 'projects' | 'agents' | 'clients' | 'financial';
  refreshInterval: number;
  lastRefresh: Date;

  // Loading States
  isLoadingAgents: boolean;
  isLoadingProjects: boolean;
  isLoadingWorkflows: boolean;
  isLoadingTasks: boolean;
  isLoadingAnalytics: boolean;
}

interface DashboardActions {
  // Agent Actions
  setAgents: (agents: Agent[] | BaseAgent[]) => void;
  addAgent: (agent: Agent) => void;
  updateAgent: (agentId: string, updates: Partial<Agent>) => void;
  removeAgent: (agentId: string) => void;
  updateAgentCounts: () => void;

  // Task Actions
  setTasks: (tasks: Task[]) => void;
  addTask: (task: Task) => void;
  updateTask: (taskId: string, updates: Partial<Task>) => void;
  removeTask: (taskId: string) => void;
  assignTask: (taskId: string, agentId: string) => void;
  updateTasksByAgent: () => void;
  updateTaskCounts: () => void;

  // Project Actions
  setProjects: (projects: ProjectWorkflow[]) => void;
  addProject: (project: ProjectWorkflow) => void;
  updateProject: (projectId: string, updates: Partial<ProjectWorkflow>) => void;

  // Workflow Actions
  setWorkflows: (workflows: ProjectWorkflow[]) => void;
  addWorkflow: (workflow: ProjectWorkflow) => void;
  updateWorkflowMetrics: (workflowId: string, metrics: WorkflowMetrics) => void;

  // System Actions
  updateSystemHealth: (health: Partial<DashboardState['systemHealth']>) => void;

  // Analytics Actions
  setAnalytics: (analytics: DashboardAnalytics) => void;
  setProjectMetrics: (metrics: ProjectMetrics[]) => void;
  setAgentPerformanceMetrics: (metrics: AgentPerformanceMetrics[]) => void;
  setClientSatisfactionMetrics: (metrics: ClientSatisfactionMetrics[]) => void;
  setFinancialMetrics: (metrics: FinancialMetrics) => void;
  updateAnalyticsFilters: (filters: Partial<AnalyticsFilters>) => void;
  setAnalyticsTimeRange: (timeRange: TimeRange) => void;
  refreshAnalytics: () => Promise<void>;

  // UI Actions
  setSelectedTenant: (tenantId: string | null) => void;
  setDashboardView: (view: DashboardState['dashboardView']) => void;
  setAnalyticsView: (view: DashboardState['analyticsView']) => void;
  setRefreshInterval: (interval: number) => void;
  refreshData: () => void;

  // Loading Actions
  setLoadingState: (key: keyof Pick<DashboardState, 'isLoadingAgents' | 'isLoadingProjects' | 'isLoadingWorkflows' | 'isLoadingTasks' | 'isLoadingAnalytics'>, loading: boolean) => void;
}

type DashboardStore = DashboardState & DashboardActions;

/**
 * Dashboard store that manages the application's dashboard state using Zustand.
 * 
 * @remarks
 * This store handles all dashboard-related state including agents, tasks, projects, 
 * workflows, system health metrics, and analytics data. It provides actions for managing
 * each of these entities and tracking their relationships.
 * 
 * @example
 * ```tsx
 * const { agents, tasks, projects, isLoadingAgents, setAgents } = useDashboardStore();
 * ```
 * 
 * @state
 * - Agents - Track active/total counts and group by type
 * - Tasks - Track assignments and status counts
 * - Projects - Track active/completed projects
 * - Workflows - Track workflow metrics
 * - System health - Uptime, memory usage, CPU usage, connections
 * - Analytics - Various metrics with time range filtering
 * - UI state - Selected tenant, view modes, loading states
 * 
 * @actions
 * - Agent management: setAgents, addAgent, updateAgent, removeAgent
 * - Task management: setTasks, addTask, updateTask, removeTask, assignTask
 * - Project management: setProjects, addProject, updateProject
 * - Workflow management: setWorkflows, updateWorkflowMetrics
 * - Analytics: refreshAnalytics, setAnalyticsTimeRange
 * - UI state: setDashboardView, setAnalyticsView, setSelectedTenant
 */
export const useDashboardStore = create<DashboardStore>()(
  subscribeWithSelector((set, get) => ({
    // Initial State
    agents: [],
    activeAgents: 0,
    totalAgents: 0,
    agentsByType: {},

    tasks: [],
    tasksByAgent: {},
    tasksByStatus: {},

    projects: [],
    activeProjects: 0,
    completedProjects: 0,

    workflows: [],
    workflowMetrics: {},

    systemHealth: {
      uptime: 0,
      memoryUsage: 0,
      cpuUsage: 0,
      activeConnections: 0,
    },

    // Analytics Initial State
    analytics: null,
    projectMetrics: [],
    agentPerformanceMetrics: [],
    clientSatisfactionMetrics: [],
    financialMetrics: null,
    analyticsFilters: {
      timeRange: {
        start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
        end: new Date(),
        period: 'month'
      }
    },
    analyticsTimeRange: {
      start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      end: new Date(),
      period: 'month'
    },

    selectedTenant: null,
    dashboardView: 'overview',
    analyticsView: 'dashboard',
    refreshInterval: 30000, // 30 seconds
    lastRefresh: new Date(),

    isLoadingAgents: false,
    isLoadingProjects: false,
    isLoadingWorkflows: false,
    isLoadingTasks: false,
    isLoadingAnalytics: false,

    // Actions
    setAgents: (agents) => {
      // Ensure agents is an array
      const agentsArray = Array.isArray(agents) ? agents : [];

      // Convert BaseAgent[] to Agent[] if necessary
      const uiAgents = agentsArray.map(agent => {
        if ('capabilities' in agent && Array.isArray(agent.capabilities) && agent.capabilities.length > 0 && typeof agent.capabilities[0] === 'object') {
          // This is a BaseAgent, convert to Agent
          return {
            id: agent.id,
            name: agent.name,
            type: agent.type,
            status: agent.status,
            capabilities: agent.capabilities.map(cap => typeof cap === 'object' && cap !== null ? cap.name : String(cap)),
            configuration: {
              maxConcurrentTasks: 5,
              timeoutMinutes: 30,
              retryPolicy: {
                maxRetries: 3,
                backoffMs: 1000
              }
            },
            metadata: {
              version: '1.0.0',
              lastUpdated: new Date(),
              createdAt: new Date(),
              performanceMetrics: {
                tasksCompleted: 0,
                averageExecutionTime: 0,
                successRate: 100
              },
              projectId: 'context' in agent ? agent.context?.projectId : undefined,
              teamRole: 'context' in agent ? agent.context?.teamRole : undefined
            }
          } as Agent;
        }
        return agent as Agent;
      });

      set({ agents: uiAgents });
      get().updateAgentCounts();
    },

    addAgent: (agent) => {
      set((state) => ({ agents: [...state.agents, agent] }));
      get().updateAgentCounts();
    },

    updateAgent: (agentId, updates) => {
      set((state) => ({
        agents: state.agents.map(agent =>
          agent.id === agentId ? { ...agent, ...updates, metadata: { ...agent.metadata, lastUpdated: new Date() } } : agent
        )
      }));
      get().updateAgentCounts();
    },

    removeAgent: (agentId) => {
      set((state) => ({ agents: state.agents.filter(agent => agent.id !== agentId) }));
      get().updateAgentCounts();
      get().updateTasksByAgent();
    },

    updateAgentCounts: () => {
      const { agents } = get();
      const activeAgents = agents.filter(a => a.status === 'active').length;
      const agentsByType = agents.reduce((acc, agent) => {
        acc[agent.type] = (acc[agent.type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      set({
        totalAgents: agents.length,
        activeAgents,
        agentsByType,
      });
    },

    // Task Actions
    setTasks: (tasks) => {
      set({ tasks });
      get().updateTasksByAgent();
      get().updateTaskCounts();
    },

    addTask: (task) => {
      set((state) => ({ tasks: [...state.tasks, task] }));
      get().updateTasksByAgent();
      get().updateTaskCounts();
    },

    updateTask: (taskId, updates) => {
      set((state) => ({
        tasks: state.tasks.map(task =>
          task.id === taskId ? { ...task, ...updates, updatedAt: new Date() } : task
        )
      }));
      get().updateTasksByAgent();
      get().updateTaskCounts();
    },

    removeTask: (taskId) => {
      set((state) => ({ tasks: state.tasks.filter(task => task.id !== taskId) }));
      get().updateTasksByAgent();
      get().updateTaskCounts();
    },

    assignTask: (taskId, agentId) => {
      set((state) => ({
        tasks: state.tasks.map(task =>
          task.id === taskId ? { ...task, assignedAgent: agentId, updatedAt: new Date() } : task
        )
      }));
      get().updateTasksByAgent();
    },

    updateTasksByAgent: () => {
      const { tasks } = get();
      const tasksByAgent = tasks.reduce((acc, task) => {
        if (task.assignedAgent) {
          if (!acc[task.assignedAgent]) {
            acc[task.assignedAgent] = [];
          }
          acc[task.assignedAgent]!.push(task);
        }
        return acc;
      }, {} as Record<string, Task[]>);

      set({ tasksByAgent });
    },

    updateTaskCounts: () => {
      const { tasks } = get();
      const tasksByStatus = tasks.reduce((acc, task) => {
        acc[task.status] = (acc[task.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      set({ tasksByStatus });
    },

    setProjects: (projects) => {
      const activeProjects = projects.filter(p => p.status === 'in-progress').length;
      const completedProjects = projects.filter(p => p.status === 'completed').length;

      set({
        projects,
        activeProjects,
        completedProjects,
      });
    },

    addProject: (project) => {
      set((state) => ({
        projects: [...state.projects, project],
      }));
      get().setProjects(get().projects);
    },

    updateProject: (projectId, updates) => {
      set((state) => ({
        projects: state.projects.map(p =>
          p.projectId === projectId ? { ...p, ...updates } : p
        ),
      }));
      get().setProjects(get().projects);
    },

    setWorkflows: (workflows) => {
      set({ workflows });
    },

    addWorkflow: (workflow) => {
      console.log('🏪 Store: addWorkflow called with:', workflow);
      set((state) => {
        const newWorkflows = [...state.workflows, workflow];
        console.log('🏪 Store: new workflows array:', newWorkflows);
        return {
          workflows: newWorkflows
        };
      });
    },

    updateWorkflowMetrics: (workflowId, metrics) => {
      set((state) => ({
        workflowMetrics: {
          ...state.workflowMetrics,
          [workflowId]: metrics,
        },
      }));
    },

    updateSystemHealth: (health) => {
      set((state) => ({
        systemHealth: {
          ...state.systemHealth,
          ...health,
        },
      }));
    },

    // Analytics Actions
    setAnalytics: (analytics) => {
      set({ analytics });
    },

    setProjectMetrics: (metrics) => {
      set({ projectMetrics: metrics });
    },

    setAgentPerformanceMetrics: (metrics) => {
      set({ agentPerformanceMetrics: metrics });
    },

    setClientSatisfactionMetrics: (metrics) => {
      set({ clientSatisfactionMetrics: metrics });
    },

    setFinancialMetrics: (metrics) => {
      set({ financialMetrics: metrics });
    },

    updateAnalyticsFilters: (filters) => {
      set((state) => ({
        analyticsFilters: {
          ...state.analyticsFilters,
          ...filters,
        },
      }));
    },

    setAnalyticsTimeRange: (timeRange) => {
      set({
        analyticsTimeRange: timeRange,
        analyticsFilters: {
          ...get().analyticsFilters,
          timeRange
        }
      });
    },

    refreshAnalytics: async () => {
      const { selectedTenant, analyticsFilters, setLoadingState } = get();
      if (!selectedTenant) return;

      setLoadingState('isLoadingAnalytics', true);

      try {
        // Fetch analytics data from API
        const response = await fetch(`/api/analytics/${selectedTenant}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filters: analyticsFilters }),
        });

        if (response.ok) {
          const data = await response.json();
          get().setAnalytics(data.analytics);
          get().setProjectMetrics(data.projectMetrics);
          get().setAgentPerformanceMetrics(data.agentPerformanceMetrics);
          get().setClientSatisfactionMetrics(data.clientSatisfactionMetrics);
          get().setFinancialMetrics(data.financialMetrics);
        }
      } catch (error) {
        console.error('Failed to refresh analytics:', error);
      } finally {
        setLoadingState('isLoadingAnalytics', false);
      }
    },

    setSelectedTenant: (tenantId) => {
      set({ selectedTenant: tenantId });
    },

    setDashboardView: (view) => {
      set({ dashboardView: view });
    },

    setAnalyticsView: (view) => {
      set({ analyticsView: view });
    },

    setRefreshInterval: (interval) => {
      set({ refreshInterval: interval });
    },

    refreshData: () => {
      set({ lastRefresh: new Date() });
      // Trigger data refresh logic here
    },

    setLoadingState: (key, loading) => {
      set({ [key]: loading });
    },
  }))
);

// Cached selectors to prevent hydration issues
const agentDataSelector = (state: DashboardStore) => ({
  agents: state.agents,
  activeAgents: state.activeAgents,
  totalAgents: state.totalAgents,
  agentsByType: state.agentsByType,
  isLoading: state.isLoadingAgents,
});

const taskDataSelector = (state: DashboardStore) => ({
  tasks: state.tasks,
  tasksByAgent: state.tasksByAgent,
  tasksByStatus: state.tasksByStatus,
  isLoading: state.isLoadingTasks,
});

const projectDataSelector = (state: DashboardStore) => ({
  projects: state.projects,
  activeProjects: state.activeProjects,
  completedProjects: state.completedProjects,
  isLoading: state.isLoadingProjects,
});

const workflowDataSelector = (state: DashboardStore) => ({
  workflows: state.workflows,
  workflowMetrics: state.workflowMetrics,
  isLoading: state.isLoadingWorkflows,
});

const systemDataSelector = (state: DashboardStore) => ({
  systemHealth: state.systemHealth,
  lastRefresh: state.lastRefresh,
  refreshInterval: state.refreshInterval,
});

// SSR-safe selector hooks that prevent hydration issues
export const useAgentData = () => {
  const [store, setStore] = useState<ReturnType<typeof agentDataSelector> | null>(null);

  useEffect(() => {
    setStore(agentDataSelector(useDashboardStore.getState()));
  }, []);

  useEffect(() => {
    if (!store) return;
    const unsubscribe = useDashboardStore.subscribe(
      (state) => agentDataSelector(state),
      (newStore) => setStore(newStore),
      { equalityFn: shallow }
    );
    return unsubscribe;
  }, [store]);

  if (!store) {
    return {
      agents: [],
      activeAgents: 0,
      totalAgents: 0,
      agentsByType: {},
      isLoading: false,
    };
  }

  return store;
};

export const useTaskData = () => {
  const [store, setStore] = useState<ReturnType<typeof taskDataSelector> | null>(null);

  useEffect(() => {
    setStore(taskDataSelector(useDashboardStore.getState()));
  }, []);

  useEffect(() => {
    if (!store) return;
    const unsubscribe = useDashboardStore.subscribe(
      (state) => taskDataSelector(state),
      (newStore) => setStore(newStore),
      { equalityFn: shallow }
    );
    return unsubscribe;
  }, [store]);

  if (!store) {
    return {
      tasks: [],
      tasksByAgent: {},
      tasksByStatus: {},
      isLoading: false,
    };
  }

  return store;
};

export const useProjectData = () => {
  const [store, setStore] = useState<ReturnType<typeof projectDataSelector> | null>(null);

  useEffect(() => {
    setStore(projectDataSelector(useDashboardStore.getState()));
  }, []);

  useEffect(() => {
    if (!store) return;
    const unsubscribe = useDashboardStore.subscribe(
      (state) => projectDataSelector(state),
      (newStore) => setStore(newStore),
      { equalityFn: shallow }
    );
    return unsubscribe;
  }, [store]);

  if (!store) {
    return {
      projects: [],
      activeProjects: 0,
      completedProjects: 0,
      isLoading: false,
    };
  }

  return store;
};

export const useWorkflowData = () => {
  const [store, setStore] = useState<ReturnType<typeof workflowDataSelector> | null>(null);

  useEffect(() => {
    setStore(workflowDataSelector(useDashboardStore.getState()));
  }, []);

  useEffect(() => {
    if (!store) return;
    const unsubscribe = useDashboardStore.subscribe(
      (state) => workflowDataSelector(state),
      (newStore) => setStore(newStore),
      { equalityFn: shallow }
    );
    return unsubscribe;
  }, [store]);

  if (!store) {
    return {
      workflows: [],
      workflowMetrics: {},
      isLoading: false,
    };
  }

  return store;
};

export const useSystemData = () => {
  const [store, setStore] = useState<ReturnType<typeof systemDataSelector> | null>(null);

  useEffect(() => {
    setStore(systemDataSelector(useDashboardStore.getState()));
  }, []);

  useEffect(() => {
    if (!store) return;
    const unsubscribe = useDashboardStore.subscribe(
      (state) => systemDataSelector(state),
      (newStore) => setStore(newStore),
      { equalityFn: shallow }
    );
    return unsubscribe;
  }, [store]);

  if (!store) {
    return {
      systemHealth: {
        uptime: 0,
        memoryUsage: 0,
        cpuUsage: 0,
        activeConnections: 0,
      },
      lastRefresh: new Date(),
      refreshInterval: 30000,
    };
  }

  return store;
};
// Move the selector outside the hook and cache it
const dashboardUISelector = (state: DashboardStore) => ({
  selectedTenant: state.selectedTenant,
  dashboardView: state.dashboardView,
  analyticsView: state.analyticsView,
  setSelectedTenant: state.setSelectedTenant,
  setDashboardView: state.setDashboardView,
  setAnalyticsView: state.setAnalyticsView,
});

// SSR-safe hook that prevents hydration issues
export const useDashboardUI = () => {
  const [store, setStore] = useState<ReturnType<typeof dashboardUISelector> | null>(null);

  useEffect(() => {
    // On mount, we set the store to the actual client-side store.
    // This will cause a re-render with the correct data.
    setStore(useDashboardStore.getState());
  }, []);

  // Subscribe to changes in the store
  useEffect(() => {
    if (!store) return;
    const unsubscribe = useDashboardStore.subscribe(
      (state) => dashboardUISelector(state),
      (newStore) => setStore(newStore),
      { equalityFn: shallow }
    );
    return unsubscribe;
  }, [store]);

  if (!store) {
    // Return default values during SSR and on initial client render
    return {
      selectedTenant: null,
      dashboardView: 'overview' as const,
      analyticsView: 'dashboard' as const,
      setSelectedTenant: () => { },
      setDashboardView: () => { },
      setAnalyticsView: () => { },
    };
  }

  return store;
};
// Analytics selectors
const analyticsDataSelector = (state: DashboardStore) => ({
  analytics: state.analytics,
  projectMetrics: state.projectMetrics,
  agentPerformanceMetrics: state.agentPerformanceMetrics,
  clientSatisfactionMetrics: state.clientSatisfactionMetrics,
  financialMetrics: state.financialMetrics,
  analyticsFilters: state.analyticsFilters,
  analyticsTimeRange: state.analyticsTimeRange,
  isLoading: state.isLoadingAnalytics,
  refreshAnalytics: state.refreshAnalytics,
  updateAnalyticsFilters: state.updateAnalyticsFilters,
  setAnalyticsTimeRange: state.setAnalyticsTimeRange,
});

const projectMetricsSelector = (state: DashboardStore) => ({
  projectMetrics: state.projectMetrics,
  isLoading: state.isLoadingAnalytics,
});

const agentPerformanceMetricsSelector = (state: DashboardStore) => ({
  agentPerformanceMetrics: state.agentPerformanceMetrics,
  isLoading: state.isLoadingAnalytics,
});

const clientSatisfactionMetricsSelector = (state: DashboardStore) => ({
  clientSatisfactionMetrics: state.clientSatisfactionMetrics,
  isLoading: state.isLoadingAnalytics,
});

const financialMetricsSelector = (state: DashboardStore) => ({
  financialMetrics: state.financialMetrics,
  isLoading: state.isLoadingAnalytics,
});

// SSR-safe analytics selector hooks
export const useAnalyticsData = () => {
  const [store, setStore] = useState<ReturnType<typeof analyticsDataSelector> | null>(null);

  useEffect(() => {
    setStore(analyticsDataSelector(useDashboardStore.getState()));
  }, []);

  useEffect(() => {
    if (!store) return;
    const unsubscribe = useDashboardStore.subscribe(
      (state) => analyticsDataSelector(state),
      (newStore) => setStore(newStore),
      { equalityFn: shallow }
    );
    return unsubscribe;
  }, [store]);

  if (!store) {
    return {
      analytics: null,
      projectMetrics: [],
      agentPerformanceMetrics: [],
      clientSatisfactionMetrics: [],
      financialMetrics: null,
      analyticsFilters: {
        timeRange: {
          start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          end: new Date(),
          period: 'month' as const
        }
      },
      analyticsTimeRange: {
        start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        end: new Date(),
        period: 'month' as const
      },
      isLoading: false,
      refreshAnalytics: () => Promise.resolve(),
      updateAnalyticsFilters: () => { },
      setAnalyticsTimeRange: () => { },
    };
  }

  return store;
};

export const useProjectMetrics = () => {
  const [store, setStore] = useState<ReturnType<typeof projectMetricsSelector> | null>(null);

  useEffect(() => {
    setStore(projectMetricsSelector(useDashboardStore.getState()));
  }, []);

  useEffect(() => {
    if (!store) return;
    const unsubscribe = useDashboardStore.subscribe(
      (state) => projectMetricsSelector(state),
      (newStore) => setStore(newStore),
      { equalityFn: shallow }
    );
    return unsubscribe;
  }, [store]);

  if (!store) {
    return {
      projectMetrics: [],
      isLoading: false,
    };
  }

  return store;
};

export const useAgentPerformanceMetrics = () => {
  const [store, setStore] = useState<ReturnType<typeof agentPerformanceMetricsSelector> | null>(null);

  useEffect(() => {
    setStore(agentPerformanceMetricsSelector(useDashboardStore.getState()));
  }, []);

  useEffect(() => {
    if (!store) return;
    const unsubscribe = useDashboardStore.subscribe(
      (state) => agentPerformanceMetricsSelector(state),
      (newStore) => setStore(newStore),
      { equalityFn: shallow }
    );
    return unsubscribe;
  }, [store]);

  if (!store) {
    return {
      agentPerformanceMetrics: [],
      isLoading: false,
    };
  }

  return store;
};

export const useClientSatisfactionMetrics = () => {
  const [store, setStore] = useState<ReturnType<typeof clientSatisfactionMetricsSelector> | null>(null);

  useEffect(() => {
    setStore(clientSatisfactionMetricsSelector(useDashboardStore.getState()));
  }, []);

  useEffect(() => {
    if (!store) return;
    const unsubscribe = useDashboardStore.subscribe(
      (state) => clientSatisfactionMetricsSelector(state),
      (newStore) => setStore(newStore),
      { equalityFn: shallow }
    );
    return unsubscribe;
  }, [store]);

  if (!store) {
    return {
      clientSatisfactionMetrics: [],
      isLoading: false,
    };
  }

  return store;
};

export const useFinancialMetrics = () => {
  const [store, setStore] = useState<ReturnType<typeof financialMetricsSelector> | null>(null);

  useEffect(() => {
    setStore(financialMetricsSelector(useDashboardStore.getState()));
  }, []);

  useEffect(() => {
    if (!store) return;
    const unsubscribe = useDashboardStore.subscribe(
      (state) => financialMetricsSelector(state),
      (newStore) => setStore(newStore),
      { equalityFn: shallow }
    );
    return unsubscribe;
  }, [store]);

  if (!store) {
    return {
      financialMetrics: null,
      isLoading: false,
    };
  }

  return store;
};

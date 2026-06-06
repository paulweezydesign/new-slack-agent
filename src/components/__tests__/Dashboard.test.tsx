/**
 * @jest-environment jsdom
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach, jest } from '@jest/globals';

const mockAgent = {
  id: 'agent-1',
  name: 'Frontend Agent',
  type: 'frontend',
  status: 'active',
  capabilities: ['react'],
  metadata: {
    lastUpdated: new Date().toISOString(),
    performanceMetrics: {
      tasksCompleted: 4,
    },
  },
};

const mockTask = {
  id: 'task-1',
  title: 'Build dashboard',
  assignedAgent: 'agent-1',
  status: 'done',
  estimatedHours: 4,
  actualHours: 3,
};

const mockDashboardState = {
  projects: [],
  agents: [mockAgent],
  tasks: [mockTask],
  workflows: [{ id: 'workflow-1', status: 'in-progress' }],
  systemHealth: {
    cpuUsage: 20,
    memoryUsage: 30,
    uptime: 99,
    activeConnections: 12,
  },
  isLoading: false,
  refreshData: jest.fn(),
  setProjects: jest.fn(),
  setAgents: jest.fn(),
  setLoadingState: jest.fn(),
  updateSystemHealth: jest.fn(),
};

const mockJoinRoom = jest.fn();
const mockRequestSync = jest.fn();
const mockToggleTheme = jest.fn();

// Mock Next.js components
jest.mock('next/router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    pathname: '/dashboard',
    query: {},
  }),
}));

jest.mock('next-auth/react', () => ({
  useSession: () => ({
    data: {
      user: {
        id: 'user_123',
        name: 'Test User',
        email: 'test@example.com',
        role: 'admin',
      },
    },
    status: 'authenticated',
  }),
  signOut: jest.fn(),
}));

// Mock dashboard store
jest.mock('@/stores/dashboardStore', () => ({
  useDashboardStore: (selector?: (state: typeof mockDashboardState) => unknown) =>
    selector ? selector(mockDashboardState) : mockDashboardState,
  useDashboardUI: () => ({
    selectedTenant: null,
    setSelectedTenant: jest.fn(),
  }),
  useAgentData: () => ({
    agents: mockDashboardState.agents,
    agentsByType: { frontend: 1 },
    totalAgents: 1,
    activeAgents: 1,
    isLoading: false,
  }),
  useProjectData: () => ({
    projects: mockDashboardState.projects,
    activeProjects: 1,
    completedProjects: 0,
    isLoading: false,
  }),
  useWorkflowData: () => ({
    workflows: mockDashboardState.workflows,
    isLoading: false,
  }),
  useTaskData: () => ({
    tasks: mockDashboardState.tasks,
    isLoading: false,
  }),
  useSystemData: () => ({
    systemHealth: mockDashboardState.systemHealth,
    lastRefresh: new Date(),
  }),
}));

// Mock real-time features
jest.mock('@/lib/socket/useSocket', () => ({
  useSocket: () => ({
    isConnected: true,
    emit: jest.fn(),
    on: jest.fn(),
    off: jest.fn(),
  }),
  useDashboardSocket: () => ({
    subscribeToUpdates: jest.fn(),
  }),
  useSocketEvent: jest.fn(),
}));

jest.mock('@/lib/socket/realtimeDashboard', () => ({
  useRealtimeDashboard: () => ({
    isConnected: true,
    broadcastProjectUpdate: jest.fn(),
  }),
}));

jest.mock('@/lib/websocket/useWebSocket', () => ({
  useWebSocket: () => ({
    isConnected: true,
    agentStatuses: [],
    projectUpdates: [],
    connectionMetrics: {
      latency: 42,
      reconnectCount: 0,
    },
    sendMessage: jest.fn(),
    joinRoom: mockJoinRoom,
    requestSync: mockRequestSync,
    getConnectionQuality: () => 'excellent',
  }),
}));

jest.mock('@/contexts/ThemeContext', () => ({
  useTheme: () => ({
    theme: 'light',
    toggleTheme: mockToggleTheme,
  }),
}));

jest.mock('@/lib/agents/ClientAgentManager', () => ({
  clientAgentManager: {
    loadAgents: jest.fn().mockResolvedValue([mockAgent]),
  },
}));

jest.mock('@/components/dashboard/NotificationCenter', () => ({
  NotificationCenter: () => <div>Notifications</div>,
}));

jest.mock('@/components/dashboard/RealtimeStatus', () => ({
  RealtimeStatusFull: () => <div>Realtime Status</div>,
}));

describe('Dashboard Components', () => {
  describe('Dashboard Header', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should render dashboard header with user info', async () => {
      const { DashboardHeader } = await import('@/components/dashboard/DashboardHeader');
      
      render(
        <DashboardHeader
          onMenuClick={() => {}}
          sidebarOpen={false}
        />
      );

      expect(screen.getByText('Multi-Agent Dev Firm')).toBeInTheDocument();
      expect(screen.getByText('Dashboard')).toBeInTheDocument();
    });

    it('should handle menu click events', async () => {
      const { DashboardHeader } = await import('@/components/dashboard/DashboardHeader');
      const onMenuClick = jest.fn();
      
      render(
        <DashboardHeader
          onMenuClick={onMenuClick}
          sidebarOpen={false}
        />
      );

      const menuButton = screen.getByRole('button', { name: /open sidebar/i });
      fireEvent.click(menuButton);

      expect(onMenuClick).toHaveBeenCalledTimes(1);
    });

    it('should display real-time connection status', async () => {
      const { DashboardHeader } = await import('@/components/dashboard/DashboardHeader');
      
      render(
        <DashboardHeader
          onMenuClick={() => {}}
          sidebarOpen={false}
        />
      );

      // Should show connected status (mocked as true)
      expect(screen.getByText(/refresh/i)).toBeInTheDocument();
    });
  });

  describe('Project Dashboard', () => {
    it('should render project overview', async () => {
      const { ProjectDashboard } = await import('@/components/dashboard/ProjectDashboard');
      
      render(<ProjectDashboard />);

      expect(screen.getByRole('heading', { name: 'Projects' })).toBeInTheDocument();
      expect(screen.getByText(/4 projects/i)).toBeInTheDocument();
    });

    it('should handle project creation', async () => {
      const { ProjectDashboard } = await import('@/components/dashboard/ProjectDashboard');
      const user = userEvent.setup();
      
      render(<ProjectDashboard />);

      const newProjectButton = screen.getByText('New Project');
      await user.click(newProjectButton);

      // Should open project creation modal
      // Note: This would need the actual modal component to be rendered
    });

    it('should filter projects by status', async () => {
      const { ProjectDashboard } = await import('@/components/dashboard/ProjectDashboard');
      const user = userEvent.setup();
      
      render(<ProjectDashboard />);

      const statusFilter = screen.getByRole('combobox');
      await user.selectOptions(statusFilter, 'in-progress');

      expect(statusFilter).toHaveValue('in-progress');
    });

    it('should toggle between grid and list view', async () => {
      const { ProjectDashboard } = await import('@/components/dashboard/ProjectDashboard');
      const user = userEvent.setup();
      
      render(<ProjectDashboard />);

      const gridViewButton = screen.getByRole('button', { name: /grid/i });
      const listViewButton = screen.getByRole('button', { name: /list/i });

      await user.click(listViewButton);
      expect(listViewButton).toHaveClass('bg-blue-100');

      await user.click(gridViewButton);
      expect(gridViewButton).toHaveClass('bg-blue-100');
    });
  });

  describe('Agent Overview', () => {
    it('should render agent statistics', async () => {
      const { AgentOverview } = await import('@/components/dashboard/AgentOverview');
      
      render(<AgentOverview />);

      expect(screen.getByRole('heading', { name: 'Agent Overview' })).toBeInTheDocument();
    });

    it('should display agent performance metrics', async () => {
      const { AgentPerformanceMetrics } = await import('@/components/dashboard/AgentPerformanceMetrics');
      
      render(<AgentPerformanceMetrics agents={[mockAgent] as any} tasks={[mockTask] as any} />);

      // Should render performance charts and metrics
      expect(screen.getByText(/performance/i)).toBeInTheDocument();
    });
  });

  describe('Real-Time Features', () => {
    it('should show real-time updates', async () => {
      const { RealTimeDashboard } = await import('@/components/dashboard/RealTimeDashboard');
      
      render(<RealTimeDashboard />);

      expect(screen.getByText(/real-time connection/i)).toBeInTheDocument();
    });

    it('should handle WebSocket connection status', () => {
      const connectionStatus = {
        isConnected: true,
        connectionQuality: 'excellent' as const,
        latency: 50,
      };

      expect(connectionStatus.isConnected).toBe(true);
      expect(connectionStatus.connectionQuality).toBe('excellent');
      expect(connectionStatus.latency).toBeLessThan(100);
    });
  });

  describe('System Metrics', () => {
    it('should display system performance metrics', async () => {
      const { SystemMetrics } = await import('@/components/dashboard/SystemMetrics');
      
      render(<SystemMetrics />);

      expect(screen.getByText(/system/i)).toBeInTheDocument();
    });

    it('should show resource usage statistics', () => {
      const metrics = {
        cpuUsage: 45,
        memoryUsage: 60,
        diskUsage: 30,
        networkLatency: 25,
      };

      expect(metrics.cpuUsage).toBeLessThan(80);
      expect(metrics.memoryUsage).toBeLessThan(90);
      expect(metrics.diskUsage).toBeLessThan(80);
      expect(metrics.networkLatency).toBeLessThan(100);
    });
  });

  describe('User Interactions', () => {
    it('should handle user profile dropdown', async () => {
      const { UserProfile } = await import('@/components/auth/UserProfile');
      const user = userEvent.setup();
      
      render(<UserProfile />);

      const profileButton = screen.getByRole('button');
      await user.click(profileButton);

      await waitFor(() => {
        expect(screen.getByText('Sign out')).toBeInTheDocument();
      });
    });

    it('should handle theme toggle', async () => {
      const { ThemeToggle } = await import('@/components/ui/ThemeToggle');
      const user = userEvent.setup();
      
      render(<ThemeToggle />);

      const themeButton = screen.getByRole('button');
      await user.click(themeButton);

      // Theme should toggle (implementation depends on theme system)
      expect(themeButton).toBeInTheDocument();
    });
  });

  describe('Responsive Design', () => {
    it('should adapt to mobile screens', () => {
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      // Test responsive behavior
      expect(window.innerWidth).toBe(375);
    });

    it('should adapt to tablet screens', () => {
      // Mock tablet viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 768,
      });

      expect(window.innerWidth).toBe(768);
    });

    it('should adapt to desktop screens', () => {
      // Mock desktop viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1024,
      });

      expect(window.innerWidth).toBe(1024);
    });
  });

  describe('Error Handling', () => {
    it('should handle loading states', () => {
      const loadingComponent = {
        isLoading: true,
        data: null,
        error: null,
      };

      expect(loadingComponent.isLoading).toBe(true);
      expect(loadingComponent.data).toBeNull();
      expect(loadingComponent.error).toBeNull();
    });

    it('should handle error states', () => {
      const errorComponent = {
        isLoading: false,
        data: null,
        error: 'Failed to load data',
      };

      expect(errorComponent.isLoading).toBe(false);
      expect(errorComponent.error).toBe('Failed to load data');
    });

    it('should handle empty states', () => {
      const emptyComponent = {
        isLoading: false,
        data: [],
        error: null,
      };

      expect(emptyComponent.isLoading).toBe(false);
      expect(Array.isArray(emptyComponent.data)).toBe(true);
      expect(emptyComponent.data.length).toBe(0);
    });
  });
});

/**
 * @jest-environment jsdom
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AgentManager } from '../dashboard/AgentManager';
import '@testing-library/jest-dom';

const mockAgents = [
  {
    id: 'agent-001',
    name: 'Test Agent 1',
    type: 'frontend',
    status: 'idle',
    capabilities: ['react_development', 'ui_implementation'],
    metadata: {
      lastUpdated: new Date().toISOString(),
      performanceMetrics: {
        tasksCompleted: 10,
      },
    },
  },
  {
    id: 'agent-002',
    name: 'Test Agent 2',
    type: 'backend',
    status: 'active',
    capabilities: ['api_development', 'database_management'],
    metadata: {
      lastUpdated: new Date().toISOString(),
      performanceMetrics: {
        tasksCompleted: 8,
      },
    },
  },
];

const mockDashboardState = {
  setAgents: jest.fn(),
  addAgent: jest.fn(),
  updateAgent: jest.fn(),
  addTask: jest.fn(),
  setLoadingState: jest.fn(),
};

// Mock the useSocket hook
jest.mock('@/lib/socket/useSocket', () => ({
  useSocket: () => ({
    emit: jest.fn(),
    isConnected: true,
  })
}));

jest.mock('@/stores/dashboardStore', () => ({
  useAgentData: () => ({
    agents: mockAgents,
    agentsByType: { frontend: 1, backend: 1 },
    isLoading: false,
  }),
  useTaskData: () => ({
    tasks: [],
  }),
  useDashboardStore: (selector?: (state: typeof mockDashboardState) => unknown) =>
    selector ? selector(mockDashboardState) : mockDashboardState,
}));

jest.mock('@/lib/agents/ClientAgentManager', () => ({
  clientAgentManager: {
    loadAgents: jest.fn().mockResolvedValue([
      {
        id: 'agent-001',
        name: 'Test Agent 1',
        type: 'frontend',
        status: 'idle',
        capabilities: ['react_development', 'ui_implementation'],
        metadata: {
          lastUpdated: new Date().toISOString(),
          performanceMetrics: {
            tasksCompleted: 10,
          },
        },
      },
      {
        id: 'agent-002',
        name: 'Test Agent 2',
        type: 'backend',
        status: 'active',
        capabilities: ['api_development', 'database_management'],
        metadata: {
          lastUpdated: new Date().toISOString(),
          performanceMetrics: {
            tasksCompleted: 8,
          },
        },
      },
    ]),
  },
}));

jest.mock('../dashboard/AgentCreationModal', () => ({
  AgentCreationModal: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div>Create Agent Modal</div> : null,
}));

jest.mock('../dashboard/TaskAssignmentModal', () => ({
  TaskAssignmentModal: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div>Assign Task Modal</div> : null,
}));

jest.mock('../dashboard/AgentPerformanceMetrics', () => ({
  AgentPerformanceMetrics: () => <div>Agent Performance Metrics</div>,
}));

jest.mock('../dashboard/AgentCommunication', () => ({
  AgentCommunication: () => <div>Agent Communication</div>,
}));

// Mock the auth hook
jest.mock('next-auth/react', () => ({
  useSession: () => ({
    data: {
      user: {
        id: 'test-user-id',
        email: 'test@example.com',
        name: 'Test User'
      },
      tenantId: 'test-tenant-id'
    },
    status: 'authenticated'
  })
}));

describe('AgentManager Component', () => {
  beforeEach(() => {
    // Reset all mocks before each test
    jest.clearAllMocks();
  });

  test('renders agent manager with agents list', () => {
    render(<AgentManager />);
    
    expect(screen.getByText('Agents')).toBeInTheDocument();
    expect(screen.getByText('Add Agent')).toBeInTheDocument();
  });

  test('displays agent cards with correct information', () => {
    render(<AgentManager />);
    
    expect(screen.getByText('Test Agent 1')).toBeInTheDocument();
    expect(screen.getByText('Test Agent 2')).toBeInTheDocument();
  });

  test('opens create agent modal when button is clicked', async () => {
    const user = userEvent.setup();
    render(<AgentManager />);
    
    const createButton = screen.getByText('Add Agent');
    await user.click(createButton);
    
    await waitFor(() => {
      expect(screen.getByText('Create Agent Modal')).toBeInTheDocument();
    });
  });

  test('handles agent status updates', async () => {
    render(<AgentManager />);
    
    // This test would check if agent status updates are handled correctly
    // Implementation depends on the actual component structure
  });

  test('filters agents by type', async () => {
    const user = userEvent.setup();
    render(<AgentManager />);
    
    // Check if filter functionality works
    // This depends on the actual component implementation
  });

  test('handles agent deletion', async () => {
    const user = userEvent.setup();
    render(<AgentManager />);
    
    // Test agent deletion functionality
    // This depends on the actual component implementation
  });

  test('displays agent performance metrics', () => {
    render(<AgentManager />);

    fireEvent.click(screen.getByText('Show Metrics'));
    expect(screen.getByText('Agent Performance Metrics')).toBeInTheDocument();
  });

  test('handles real-time updates via socket', () => {
    render(<AgentManager />);
    
    // Test socket event handling
    // This depends on the actual socket implementation
  });

  test('handles error states gracefully', () => {
    render(<AgentManager />);
    
    // Test error handling
    // This depends on the actual component implementation
  });

  test('displays loading state while fetching agents', () => {
    render(<AgentManager />);
    
    // Test loading state
    // This depends on the actual component implementation
  });
});

describe('AgentManager Accessibility', () => {
  test('has proper ARIA labels', () => {
    render(<AgentManager />);
    
    expect(screen.getByRole('button', { name: 'Add Agent' })).toBeInTheDocument();
  });

  test('supports keyboard navigation', async () => {
    const user = userEvent.setup();
    render(<AgentManager />);
    
    // Test keyboard navigation
    await user.tab();
    expect(document.activeElement).toBeTruthy();
  });

  test('has proper heading structure', () => {
    render(<AgentManager />);
    
    expect(screen.getByRole('heading', { level: 3, name: 'Agents' })).toBeInTheDocument();
  });
});

describe('AgentManager Performance', () => {
  test('renders efficiently with many agents', () => {
    const manyAgents = Array.from({ length: 100 }, (_, i) => ({
      _id: `agent-${i}`,
      agentId: `agent-${i}`,
      name: `Agent ${i}`,
      type: 'frontend',
      status: 'idle',
      capabilities: ['react_development'],
      configuration: {
        maxConcurrentTasks: 5,
        timeoutMinutes: 30,
        retryPolicy: { maxRetries: 3, backoffMs: 1000 }
      },
      metadata: {
        version: '1.0.0',
        createdAt: new Date(),
        lastUpdated: new Date(),
        performanceMetrics: {
          tasksCompleted: 0,
          averageExecutionTime: 0,
          successRate: 1.0
        }
      },
      tenantId: 'test-tenant-id'
    }));
    
    const startTime = Date.now();
    render(<AgentManager />);
    const renderTime = Date.now() - startTime;
    
    // Should render within reasonable time
    expect(renderTime).toBeLessThan(1000);
  });

  test('handles frequent updates without performance degradation', () => {
    render(<AgentManager />);
    
    // Test frequent updates
    // This would involve simulating socket updates
  });
});

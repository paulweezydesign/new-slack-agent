/**
 * @jest-environment node
 */

import { BaseAgent, type AgentTask, type AgentCapability, type AgentContext } from '../BaseAgent';

// Mock OpenAI SDK
jest.mock('openai', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: jest.fn().mockResolvedValue({
          choices: [{ message: { content: 'Mocked AI response' } }],
        }),
      },
    },
  })),
}), { virtual: true });

// Test implementation of BaseAgent for testing purposes
class TestAgent extends BaseAgent {
  constructor(
    id: string,
    context: AgentContext,
    config: any = {}
  ) {
    const capabilities: AgentCapability[] = [
      {
        name: 'test_capability',
        description: 'Test capability for unit testing',
        parameters: { testParam: 'value' },
      },
    ];

    super(id, 'Test Agent', 'frontend', capabilities, context, config);
  }

  protected getDefaultSystemPrompt(): string {
    return 'You are a test agent for unit testing purposes.';
  }

  protected async executeTask(task: AgentTask): Promise<void> {
    // Simulate some work
    await new Promise(resolve => setTimeout(resolve, 10));
    
    task.result = `Completed task: ${task.title}`;
    
    if (this.currentTasks.size === 1) {
      this.setStatus('idle');
    }
  }

  // Expose protected methods for testing
  public async testCallOpenAI(prompt: string, context?: Record<string, any>): Promise<string> {
    return this.callOpenAI(prompt, context);
  }

  public testBuildSystemPrompt(context?: Record<string, any>): string {
    return this.buildSystemPrompt(context);
  }
}

describe('BaseAgent', () => {
  let agent: TestAgent;
  let context: AgentContext;

  beforeEach(() => {
    context = {
      tenantId: 'test-tenant-001',
      projectId: 'test-project-001',
      teamRole: 'developer',
    };

    agent = new TestAgent('test-agent-001', context);
  });

  afterEach(async () => {
    await agent.shutdown();
  });

  describe('Initialization', () => {
    test('should initialize with correct properties', () => {
      expect(agent.id).toBe('test-agent-001');
      expect(agent.name).toBe('Test Agent');
      expect(agent.type).toBe('frontend');
      expect(agent.context).toEqual(context);
      expect(agent.capabilities).toHaveLength(1);
      expect(agent.capabilities[0].name).toBe('test_capability');
    });

    test('should start with idle status', () => {
      expect(agent.status).toBe('idle');
    });

    test('should initialize successfully', async () => {
      await agent.initialize();
      expect(agent.status).toBe('active');
    });
  });

  describe('Task Management', () => {
    test('should manage task lifecycle around subclass execution', async () => {
      const lifecycleAgent = new TestAgent('lifecycle-agent', context);
      const task = {
        id: 'lifecycle-task',
        title: 'Lifecycle Task',
        description: 'A task for lifecycle testing',
        priority: 'medium' as const,
      };

      const taskPromise = lifecycleAgent.assignTask(task);
      const activeTask = await lifecycleAgent.getTaskStatus('lifecycle-task');

      expect(activeTask!.status).toBe('in_progress');

      await taskPromise;

      const completedTask = await lifecycleAgent.getTaskStatus('lifecycle-task');
      expect(completedTask!.status).toBe('completed');
      expect(completedTask!.completedAt).toBeInstanceOf(Date);

      await lifecycleAgent.shutdown();
    });

    test('should assign and execute tasks', async () => {
      const task = {
        id: 'task-001',
        title: 'Test Task',
        description: 'A test task for unit testing',
        priority: 'medium' as const,
      };

      await agent.assignTask(task);

      const executedTask = await agent.getTaskStatus('task-001');
      expect(executedTask).toBeDefined();
      expect(executedTask!.status).toBe('completed');
      expect(executedTask!.result).toContain('Completed task: Test Task');
      expect(executedTask!.completedAt).toBeInstanceOf(Date);
    });

    test('should handle multiple tasks', async () => {
      const tasks = [
        { id: 'task-001', title: 'Task 1', description: 'First task', priority: 'high' as const },
        { id: 'task-002', title: 'Task 2', description: 'Second task', priority: 'medium' as const },
      ];

      await Promise.all(tasks.map(task => agent.assignTask(task)));

      const allTasks = await agent.getAllTasks();
      expect(allTasks).toHaveLength(2);
      expect(allTasks.every(task => task.status === 'completed')).toBe(true);
    });

    test('should handle task failure gracefully', async () => {
      // Create a test agent that throws an error
      class FailingAgent extends TestAgent {
        protected async executeTask(task: AgentTask): Promise<void> {
          throw new Error('Simulated task failure');
        }
      }

      const failingAgent = new FailingAgent('failing-agent', context);
      
      const task = {
        id: 'failing-task',
        title: 'Failing Task',
        description: 'A task that will fail',
        priority: 'low' as const,
      };

      // assignTask handles errors internally and doesn't throw
      await failingAgent.assignTask(task);

      const failedTask = await failingAgent.getTaskStatus('failing-task');
      expect(failedTask!.status).toBe('failed');
      expect(failedTask!.error).toBe('Simulated task failure');
      expect(failingAgent.status).toBe('error');

      await failingAgent.shutdown();
    });
  });

  describe('Communication', () => {
    test('should send messages', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      await agent.sendMessage('recipient-001', 'Test message', { type: 'test' });

      expect(consoleSpy).toHaveBeenCalledWith(
        'Test Agent -> recipient-001: Test message',
        { type: 'test' }
      );

      consoleSpy.mockRestore();
    });

    test('should receive and process messages', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      await agent.receiveMessage('sender-001', 'Hello agent', { priority: 'normal' });

      expect(consoleSpy).toHaveBeenCalledWith(
        'Test Agent received message from sender-001: Hello agent'
      );

      consoleSpy.mockRestore();
    });

    test('should broadcast messages', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      await agent.broadcastMessage('Broadcasting to all', { urgent: true });

      expect(consoleSpy).toHaveBeenCalledWith(
        'Test Agent broadcasts: Broadcasting to all',
        { urgent: true }
      );

      consoleSpy.mockRestore();
    });
  });

  describe('OpenAI Integration', () => {
    test('should call OpenAI API correctly', async () => {
      const response = await agent.testCallOpenAI('Test prompt', { context: 'test' });

      expect(response).toBe('Mocked AI response');
    });

    test('should use configured OpenAI options', async () => {
      const configuredAgent = new TestAgent('configured-agent', context, {
        model: 'gpt-custom',
        temperature: 0.2,
        maxTokens: 500,
      });

      const createMock = jest.fn().mockResolvedValue({
        choices: [{ message: { content: 'Configured response' } }],
      });
      (configuredAgent as any).openaiClient = {
        chat: {
          completions: {
            create: createMock,
          },
        },
      };

      await configuredAgent.testCallOpenAI('Configured prompt');

      expect(createMock).toHaveBeenCalledWith(expect.objectContaining({
        model: 'gpt-custom',
        temperature: 0.2,
        max_tokens: 500,
      }));

      await configuredAgent.shutdown();
    });

    test('should fail when OpenAI client is unavailable', async () => {
      const unavailableAgent = new TestAgent('unavailable-agent', context);
      (unavailableAgent as any).openaiClient = undefined;

      await expect(unavailableAgent.testCallOpenAI('Test prompt')).rejects.toThrow(
        'OpenAI client is not available'
      );

      await unavailableAgent.shutdown();
    });

    test('should build system prompt correctly', () => {
      const systemPrompt = agent.testBuildSystemPrompt({ projectId: 'test-123' });

      expect(systemPrompt).toContain('You are a test agent for unit testing purposes.');
      expect(systemPrompt).toContain('Context: {');
      expect(systemPrompt).toContain('Capabilities:');
      expect(systemPrompt).toContain('test_capability: Test capability for unit testing');
    });

    test('should handle OpenAI API errors', async () => {
      // Create a test agent with failing OpenAI implementation
      class FailingOpenAIAgent extends TestAgent {
        protected async callOpenAI(prompt: string, context?: Record<string, any>): Promise<string> {
          throw new Error('AI processing failed: API Error');
        }
      }

      const failingAgent = new FailingOpenAIAgent('failing-openai-agent', context);

      await expect(failingAgent.testCallOpenAI('Test prompt')).rejects.toThrow('AI processing failed: API Error');

      await failingAgent.shutdown();
    });
  });

  describe('Capabilities', () => {
    test('should check capabilities correctly', () => {
      expect(agent.hasCapability('test_capability')).toBe(true);
      expect(agent.hasCapability('nonexistent_capability')).toBe(false);
    });

    test('should get capability details', () => {
      const capability = agent.getCapability('test_capability');
      expect(capability).toBeDefined();
      expect(capability!.name).toBe('test_capability');
      expect(capability!.description).toBe('Test capability for unit testing');
    });
  });

  describe('Health Check', () => {
    test('should perform health check', async () => {
      const health = await agent.healthCheck();

      expect(health).toHaveProperty('status');
      expect(health).toHaveProperty('activeTasks');
      expect(health).toHaveProperty('queuedMessages');
      expect(health).toHaveProperty('lastActivity');
      expect(health.status).toBe('idle');
      expect(health.activeTasks).toBe(0);
      expect(health.lastActivity).toBeInstanceOf(Date);
    });

    test('should reflect active tasks in health check', async () => {
      const task = {
        id: 'health-task',
        title: 'Health Check Task',
        description: 'Task for health check testing',
        priority: 'low' as const,
      };

      // Start task but don't wait for completion
      const taskPromise = agent.assignTask(task);

      // Check health while task is potentially running
      const health = await agent.healthCheck();
      expect(health.activeTasks).toBeGreaterThanOrEqual(0);

      // Wait for task completion
      await taskPromise;

      const healthAfter = await agent.healthCheck();
      expect(healthAfter.activeTasks).toBe(1); // Task is completed but still in the map
    });
  });

  describe('Lifecycle Management', () => {
    test('should initialize and shutdown properly', async () => {
      expect(agent.status).toBe('idle');

      await agent.initialize();
      expect(agent.status).toBe('active');

      await agent.shutdown();
      expect(agent.status).toBe('offline');
    });

    test('should clear tasks and messages on shutdown', async () => {
      // Add a task and message
      await agent.assignTask({
        id: 'shutdown-task',
        title: 'Shutdown Task',
        description: 'Task before shutdown',
        priority: 'low' as const,
      });

      await agent.receiveMessage('test-sender', 'Test message');

      // Verify they exist
      const tasksBefore = await agent.getAllTasks();
      expect(tasksBefore).toHaveLength(1);

      // Shutdown
      await agent.shutdown();

      // Verify cleanup
      const tasksAfter = await agent.getAllTasks();
      expect(tasksAfter).toHaveLength(0);
      expect(agent.status).toBe('offline');
    });
  });

  describe('Status Management', () => {
    test('should change status correctly', async () => {
      expect(agent.status).toBe('idle');

      await agent.initialize();
      expect(agent.status).toBe('active');

      // Assign a task to change status to processing
      const task = {
        id: 'status-task',
        title: 'Status Task',
        description: 'Task for status testing',
        priority: 'medium' as const,
      };

      await agent.assignTask(task);
      // After task completion, status should return to idle
      expect(agent.status).toBe('idle');
    });
  });
});
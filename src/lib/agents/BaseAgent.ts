declare const require: any;
declare const process: { env: Record<string, string | undefined> };

// Conditional imports for Node.js modules (server-side only)
let OpenAI: any;
if (typeof window === 'undefined') {
  try {
    // Server-side import. Keep this optional so tests/builds do not crash
    // when the OpenAI SDK package is not installed in local environments.
    OpenAI = require('openai').default;
  } catch {
    OpenAI = undefined;
  }
}
import type { AgentType, AgentStatus } from '@/types/agent';

export interface BaseAgentConfig {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
}

export interface AgentCapability {
  name: string;
  description: string;
  parameters?: Record<string, any>;
}

export interface AgentTask {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  assignedAt: Date;
  completedAt?: Date;
  result?: any;
  error?: string;
}

export interface AgentCommunication {
  sendMessage(recipientId: string, message: string, metadata?: Record<string, any>): Promise<void>;
  receiveMessage(senderId: string, message: string, metadata?: Record<string, any>): Promise<void>;
  broadcastMessage(message: string, metadata?: Record<string, any>): Promise<void>;
}

export interface AgentContext {
  tenantId: string;
  projectId?: string;
  teamRole?: string;
  workingDirectory?: string;
  resources?: Record<string, any>;
}

export abstract class BaseAgent implements AgentCommunication {
  protected openaiClient: any;
  protected _status: AgentStatus = 'idle';
  protected currentTasks: Map<string, AgentTask> = new Map();
  protected messageQueue: Array<{ from: string; message: string; metadata?: Record<string, any> }> = [];

  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly type: AgentType,
    public readonly capabilities: AgentCapability[],
    public readonly context: AgentContext,
    protected readonly config: BaseAgentConfig = {}
  ) {
    // Initialize OpenAI Client with configuration (server-side only)
    if (OpenAI) {
      this.openaiClient = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });
    }
  }

  // Status management
  get status(): AgentStatus {
    return this._status;
  }

  protected setStatus(status: AgentStatus): void {
    this._status = status;
    this.onStatusChange(status);
  }

  protected onStatusChange(status: AgentStatus): void {
    // Override in subclasses for custom status change handling
    console.log(`Agent ${this.name} (${this.id}) status changed to: ${status}`);
  }

  // Task management
  async assignTask(task: Omit<AgentTask, 'status' | 'assignedAt'>): Promise<void> {
    const fullTask: AgentTask = {
      ...task,
      status: 'pending',
      assignedAt: new Date(),
    };

    this.currentTasks.set(task.id, fullTask);
    fullTask.status = 'in_progress';
    this.setStatus('processing');

    try {
      await this.executeTask(fullTask);
      const executedTask = fullTask as AgentTask;
      if (executedTask.status !== 'failed') {
        executedTask.status = 'completed';
        executedTask.completedAt = executedTask.completedAt || new Date();
        this.setStatus('idle');
      }
    } catch (error) {
      fullTask.status = 'failed';
      fullTask.error = error instanceof Error ? error.message : 'Unknown error';
      this.setStatus('error');
    }
  }

  protected abstract executeTask(task: AgentTask): Promise<void>;

  async getTaskStatus(taskId: string): Promise<AgentTask | undefined> {
    return this.currentTasks.get(taskId);
  }

  async getAllTasks(): Promise<AgentTask[]> {
    return Array.from(this.currentTasks.values());
  }

  // Communication interface implementation
  async sendMessage(recipientId: string, message: string, metadata?: Record<string, any>): Promise<void> {
    // In a real implementation, this would integrate with a message broker
    console.log(`${this.name} -> ${recipientId}: ${message}`, metadata);
  }

  async receiveMessage(senderId: string, message: string, metadata?: Record<string, any>): Promise<void> {
    this.messageQueue.push({ from: senderId, message, metadata });
    await this.processMessage(senderId, message, metadata);
  }

  async broadcastMessage(message: string, metadata?: Record<string, any>): Promise<void> {
    // In a real implementation, this would broadcast to all team members
    console.log(`${this.name} broadcasts: ${message}`, metadata);
  }

  protected async processMessage(senderId: string, message: string, metadata?: Record<string, any>): Promise<void> {
    // Override in subclasses for custom message processing
    console.log(`${this.name} received message from ${senderId}: ${message}`);
  }

  // OpenAI SDK integration
  protected async callOpenAI(prompt: string, context?: Record<string, any>): Promise<string> {
    try {
      // Check if OpenAI client is available (server-side only)
      if (!this.openaiClient) {
        throw new Error('OpenAI client is not available in this environment');
      }

      const systemPrompt = this.buildSystemPrompt(context);

      // Use the standard OpenAI SDK to process the request
      const response = await this.openaiClient.chat.completions.create({
        model: this.config.model || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt }
        ],
        temperature: this.config.temperature ?? 0.7,
        max_tokens: this.config.maxTokens ?? 2000,
      });

      return response.choices[0]?.message?.content || 'No response generated';
    } catch (error) {
      console.error(`OpenAI API call failed for agent ${this.name}:`, error);
      throw new Error(`AI processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  protected buildSystemPrompt(context?: Record<string, any>): string {
    const basePrompt = this.config.systemPrompt || this.getDefaultSystemPrompt();
    const contextInfo = context ? `\n\nContext: ${JSON.stringify(context, null, 2)}` : '';
    const capabilitiesInfo = `\n\nCapabilities: ${this.capabilities.map(cap => `- ${cap.name}: ${cap.description}`).join('\n')}`;
    
    return `${basePrompt}${contextInfo}${capabilitiesInfo}`;
  }

  protected abstract getDefaultSystemPrompt(): string;

  // Capability management
  hasCapability(capabilityName: string): boolean {
    return this.capabilities.some(cap => cap.name === capabilityName);
  }

  getCapability(capabilityName: string): AgentCapability | undefined {
    return this.capabilities.find(cap => cap.name === capabilityName);
  }

  // Lifecycle methods
  async initialize(): Promise<void> {
    this.setStatus('active');
    console.log(`Agent ${this.name} initialized successfully`);
  }

  async shutdown(): Promise<void> {
    this.setStatus('offline');
    this.currentTasks.clear();
    this.messageQueue.length = 0;
    console.log(`Agent ${this.name} shut down successfully`);
  }

  // Health check
  async healthCheck(): Promise<{
    status: AgentStatus;
    activeTasks: number;
    queuedMessages: number;
    lastActivity: Date;
  }> {
    return {
      status: this._status,
      activeTasks: this.currentTasks.size,
      queuedMessages: this.messageQueue.length,
      lastActivity: new Date(),
    };
  }
}
// @ts-nocheck
import { EventEmitter } from 'events';
import type { AgentType, AgentStatus } from '@/types/agent';

export interface AgentMessage {
  id: string;
  from: string;
  to: string | string[]; // Single recipient or broadcast
  type: MessageType;
  content: string;
  metadata?: Record<string, any>;
  timestamp: Date;
  priority: MessagePriority;
  replyTo?: string;
  correlationId?: string;
  ttl?: number; // Time to live in milliseconds
}

export enum MessageType {
  TASK_ASSIGNMENT = 'task_assignment',
  TASK_UPDATE = 'task_update',
  TASK_COMPLETION = 'task_completion',
  COLLABORATION_REQUEST = 'collaboration_request',
  COLLABORATION_RESPONSE = 'collaboration_response',
  RESOURCE_REQUEST = 'resource_request',
  RESOURCE_RESPONSE = 'resource_response',
  STATUS_UPDATE = 'status_update',
  HANDOFF_REQUEST = 'handoff_request',
  HANDOFF_RESPONSE = 'handoff_response',
  CONFLICT_NOTIFICATION = 'conflict_notification',
  CONSENSUS_REQUEST = 'consensus_request',
  CONSENSUS_RESPONSE = 'consensus_response',
  BROADCAST = 'broadcast',
  DIRECT_MESSAGE = 'direct_message',
  WORKFLOW_EVENT = 'workflow_event',
  SYSTEM_NOTIFICATION = 'system_notification'
}

export enum MessagePriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent'
}

export interface MessageFilter {
  type?: MessageType[];
  priority?: MessagePriority[];
  from?: string[];
  maxAge?: number; // In milliseconds
}

export interface CommunicationChannel {
  id: string;
  name: string;
  type: 'direct' | 'group' | 'broadcast';
  participants: string[];
  metadata?: Record<string, any>;
  created: Date;
  lastActivity: Date;
}

export interface AgentSubscription {
  agentId: string;
  messageTypes: MessageType[];
  filter?: MessageFilter;
  callback: (message: AgentMessage) => Promise<void>;
}

export class AgentCommunicationSystem extends EventEmitter {
  private static instance: AgentCommunicationSystem;
  private messages: Map<string, AgentMessage> = new Map();
  private channels: Map<string, CommunicationChannel> = new Map();
  private subscriptions: Map<string, AgentSubscription[]> = new Map();
  private messageHistory: AgentMessage[] = [];
  private maxHistorySize = 10000;
  private cleanupInterval: NodeJS.Timeout;

  private constructor() {
    super();
    this.setupCleanupInterval();
  }

  static getInstance(): AgentCommunicationSystem {
    if (!AgentCommunicationSystem.instance) {
      AgentCommunicationSystem.instance = new AgentCommunicationSystem();
    }
    return AgentCommunicationSystem.instance;
  }

  /**
   * Send a message from one agent to another or multiple agents
   */
  async sendMessage(message: Omit<AgentMessage, 'id' | 'timestamp'>): Promise<string> {
    const messageId = this.generateMessageId();
    const fullMessage: AgentMessage = {
      ...message,
      id: messageId,
      timestamp: new Date(),
    };

    // Store message
    this.messages.set(messageId, fullMessage);
    this.addToHistory(fullMessage);

    // Handle TTL
    if (fullMessage.ttl) {
      setTimeout(() => {
        this.messages.delete(messageId);
      }, fullMessage.ttl);
    }

    // Route message to recipients
    const recipients = Array.isArray(message.to) ? message.to : [message.to];
    
    for (const recipientId of recipients) {
      await this.routeMessage(fullMessage, recipientId);
    }

    // Emit event for monitoring
    this.emit('message_sent', fullMessage);

    return messageId;
  }

  /**
   * Subscribe an agent to specific message types
   */
  subscribe(subscription: AgentSubscription): void {
    const agentSubscriptions = this.subscriptions.get(subscription.agentId) || [];
    agentSubscriptions.push(subscription);
    this.subscriptions.set(subscription.agentId, agentSubscriptions);

    this.emit('agent_subscribed', subscription);
  }

  /**
   * Unsubscribe an agent from message types
   */
  unsubscribe(agentId: string, messageTypes?: MessageType[]): void {
    const agentSubscriptions = this.subscriptions.get(agentId) || [];
    
    if (!messageTypes) {
      // Remove all subscriptions for this agent
      this.subscriptions.delete(agentId);
    } else {
      // Remove specific message type subscriptions
      const filteredSubscriptions = agentSubscriptions.filter(sub => 
        !messageTypes.some(type => sub.messageTypes.includes(type))
      );
      this.subscriptions.set(agentId, filteredSubscriptions);
    }

    this.emit('agent_unsubscribed', { agentId, messageTypes });
  }

  /**
   * Create a communication channel
   */
  createChannel(
    name: string,
    type: 'direct' | 'group' | 'broadcast',
    participants: string[],
    metadata?: Record<string, any>
  ): string {
    const channelId = this.generateChannelId();
    const channel: CommunicationChannel = {
      id: channelId,
      name,
      type,
      participants,
      metadata,
      created: new Date(),
      lastActivity: new Date(),
    };

    this.channels.set(channelId, channel);
    this.emit('channel_created', channel);

    return channelId;
  }

  /**
   * Add participants to a channel
   */
  addToChannel(channelId: string, participants: string[]): void {
    const channel = this.channels.get(channelId);
    if (!channel) {
      throw new Error(`Channel ${channelId} not found`);
    }

    channel.participants.push(...participants);
    channel.lastActivity = new Date();
    this.emit('channel_updated', channel);
  }

  /**
   * Remove participants from a channel
   */
  removeFromChannel(channelId: string, participants: string[]): void {
    const channel = this.channels.get(channelId);
    if (!channel) {
      throw new Error(`Channel ${channelId} not found`);
    }

    channel.participants = channel.participants.filter(p => !participants.includes(p));
    channel.lastActivity = new Date();
    this.emit('channel_updated', channel);
  }

  /**
   * Send a message to a channel
   */
  async sendToChannel(
    channelId: string,
    from: string,
    content: string,
    type: MessageType = MessageType.DIRECT_MESSAGE,
    metadata?: Record<string, any>
  ): Promise<string> {
    const channel = this.channels.get(channelId);
    if (!channel) {
      throw new Error(`Channel ${channelId} not found`);
    }

    const recipients = channel.participants.filter(p => p !== from);
    
    return this.sendMessage({
      from,
      to: recipients,
      type,
      content,
      metadata: {
        ...metadata,
        channelId,
        channelName: channel.name,
      },
      priority: MessagePriority.MEDIUM,
    });
  }

  /**
   * Broadcast a message to all registered agents
   */
  async broadcast(
    from: string,
    content: string,
    type: MessageType = MessageType.BROADCAST,
    metadata?: Record<string, any>
  ): Promise<string> {
    const allAgents = Array.from(this.subscriptions.keys());
    
    return this.sendMessage({
      from,
      to: allAgents,
      type,
      content,
      metadata,
      priority: MessagePriority.MEDIUM,
    });
  }

  /**
   * Get messages for an agent with optional filtering
   */
  getMessages(agentId: string, filter?: MessageFilter): AgentMessage[] {
    const messages = this.messageHistory.filter(msg => {
      const isRecipient = Array.isArray(msg.to) ? msg.to.includes(agentId) : msg.to === agentId;
      const isSender = msg.from === agentId;
      
      if (!isRecipient && !isSender) return false;

      if (filter) {
        if (filter.type && !filter.type.includes(msg.type)) return false;
        if (filter.priority && !filter.priority.includes(msg.priority)) return false;
        if (filter.from && !filter.from.includes(msg.from)) return false;
        if (filter.maxAge && (Date.now() - msg.timestamp.getTime()) > filter.maxAge) return false;
      }

      return true;
    });

    return messages.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * Get conversation between two agents
   */
  getConversation(agentId1: string, agentId2: string): AgentMessage[] {
    return this.messageHistory.filter(msg => {
      const isFromAgent1 = msg.from === agentId1;
      const isFromAgent2 = msg.from === agentId2;
      const isToAgent1 = Array.isArray(msg.to) ? msg.to.includes(agentId1) : msg.to === agentId1;
      const isToAgent2 = Array.isArray(msg.to) ? msg.to.includes(agentId2) : msg.to === agentId2;

      return (isFromAgent1 && isToAgent2) || (isFromAgent2 && isToAgent1);
    }).sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }

  /**
   * Get all channels for an agent
   */
  getChannelsForAgent(agentId: string): CommunicationChannel[] {
    return Array.from(this.channels.values()).filter(channel => 
      channel.participants.includes(agentId)
    );
  }

  /**
   * Get channel by ID
   */
  getChannel(channelId: string): CommunicationChannel | undefined {
    return this.channels.get(channelId);
  }

  /**
   * Get communication statistics
   */
  getStatistics(): {
    totalMessages: number;
    messagesByType: Record<MessageType, number>;
    activeChannels: number;
    activeSubscriptions: number;
    messagesLast24h: number;
  } {
    const messagesByType = Object.values(MessageType).reduce((acc, type) => {
      acc[type] = this.messageHistory.filter(msg => msg.type === type).length;
      return acc;
    }, {} as Record<MessageType, number>);

    const now = Date.now();
    const messagesLast24h = this.messageHistory.filter(msg => 
      now - msg.timestamp.getTime() < 24 * 60 * 60 * 1000
    ).length;

    return {
      totalMessages: this.messageHistory.length,
      messagesByType,
      activeChannels: this.channels.size,
      activeSubscriptions: Array.from(this.subscriptions.values()).flat().length,
      messagesLast24h,
    };
  }

  /**
   * Clean up old messages and expired data
   */
  cleanup(): void {
    const now = Date.now();
    
    // Clean up expired messages
    for (const [messageId, message] of this.messages.entries()) {
      if (message.ttl && now - message.timestamp.getTime() > message.ttl) {
        this.messages.delete(messageId);
      }
    }

    // Trim message history if it exceeds max size
    if (this.messageHistory.length > this.maxHistorySize) {
      this.messageHistory = this.messageHistory
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, this.maxHistorySize);
    }

    this.emit('cleanup_completed', { messagesRemoved: this.messageHistory.length });
  }

  private async routeMessage(message: AgentMessage, recipientId: string): Promise<void> {
    const subscriptions = this.subscriptions.get(recipientId) || [];
    
    for (const subscription of subscriptions) {
      if (this.matchesSubscription(message, subscription)) {
        try {
          await subscription.callback(message);
        } catch (error) {
          console.error(`Error delivering message to ${recipientId}:`, error);
          this.emit('message_delivery_failed', { message, recipientId, error });
        }
      }
    }
  }

  private matchesSubscription(message: AgentMessage, subscription: AgentSubscription): boolean {
    if (!subscription.messageTypes.includes(message.type)) {
      return false;
    }

    if (subscription.filter) {
      const filter = subscription.filter;
      if (filter.type && !filter.type.includes(message.type)) return false;
      if (filter.priority && !filter.priority.includes(message.priority)) return false;
      if (filter.from && !filter.from.includes(message.from)) return false;
      if (filter.maxAge && (Date.now() - message.timestamp.getTime()) > filter.maxAge) return false;
    }

    return true;
  }

  private addToHistory(message: AgentMessage): void {
    this.messageHistory.push(message);
    
    // Keep history size manageable
    if (this.messageHistory.length > this.maxHistorySize) {
      this.messageHistory.shift();
    }
  }

  private generateMessageId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateChannelId(): string {
    return `channel_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private setupCleanupInterval(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 60000); // Clean up every minute
  }

  /**
   * Shutdown the communication system
   */
  shutdown(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.messages.clear();
    this.channels.clear();
    this.subscriptions.clear();
    this.messageHistory = [];
    this.removeAllListeners();
  }
}

export const agentCommunication = AgentCommunicationSystem.getInstance();

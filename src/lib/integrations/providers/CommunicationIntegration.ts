// @ts-nocheck
// Communication Integration
// Handles Slack and other team communication platforms

import { BaseIntegration } from '../BaseIntegration';
import { 
  APIConnectionConfig, 
  SyncResult, 
  WebhookPayload, 
  UserData, 
  NotificationData 
} from '../types';

export class CommunicationIntegration extends BaseIntegration {
  constructor(config: APIConnectionConfig) {
    super(config);
  }

  async authenticate(): Promise<boolean> {
    try {
      const response = await this.makeRequest('GET', '/auth.test');
      return response.success && response.data?.ok;
    } catch (error) {
      console.error(`Authentication failed for ${this.config.name}:`, error);
      return false;
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      if (this.config.name.includes('slack')) {
        return this.testSlackConnection();
      }
      return false;
    } catch (error) {
      console.error(`Connection test failed for ${this.config.name}:`, error);
      return false;
    }
  }

  async syncData(): Promise<SyncResult> {
    const startTime = Date.now();
    const result: SyncResult = {
      success: false,
      recordsProcessed: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      errors: [],
      duration: 0,
      timestamp: new Date()
    };

    try {
      // Sync channels
      const channelsResult = await this.syncChannels();
      result.recordsProcessed += channelsResult.recordsProcessed;
      result.recordsCreated += channelsResult.recordsCreated;
      result.recordsUpdated += channelsResult.recordsUpdated;
      result.recordsSkipped += channelsResult.recordsSkipped;
      result.errors.push(...channelsResult.errors);

      // Sync users
      const usersResult = await this.syncUsers();
      result.recordsProcessed += usersResult.recordsProcessed;
      result.recordsCreated += usersResult.recordsCreated;
      result.recordsUpdated += usersResult.recordsUpdated;
      result.recordsSkipped += usersResult.recordsSkipped;
      result.errors.push(...usersResult.errors);

      result.success = result.errors.length === 0;
      result.duration = Date.now() - startTime;

      return result;
    } catch (error) {
      result.errors.push(error instanceof Error ? error.message : 'Unknown error');
      result.duration = Date.now() - startTime;
      return result;
    }
  }

  async handleWebhook(payload: WebhookPayload): Promise<void> {
    try {
      const eventType = payload.event;
      const data = payload.data;

      switch (eventType) {
        case 'message':
          await this.handleMessage(data);
          break;
        case 'channel_created':
          await this.handleChannelCreated(data);
          break;
        case 'channel_deleted':
          await this.handleChannelDeleted(data);
          break;
        case 'user_joined':
          await this.handleUserJoined(data);
          break;
        case 'user_left':
          await this.handleUserLeft(data);
          break;
        case 'app_mention':
          await this.handleAppMention(data);
          break;
        default:
          console.warn(`Unhandled webhook event: ${eventType}`);
      }
    } catch (error) {
      console.error('Webhook handling failed:', error);
      throw error;
    }
  }

  async getProviderSpecificData(endpoint: string, params?: any): Promise<any> {
    try {
      const response = await this.makeRequest('GET', endpoint, params);
      return response.data;
    } catch (error) {
      console.error('Failed to get provider-specific data:', error);
      throw error;
    }
  }

  // Slack-specific methods
  private async testSlackConnection(): Promise<boolean> {
    try {
      const response = await this.makeRequest('GET', '/auth.test');
      return response.success && response.data?.ok;
    } catch (error) {
      return false;
    }
  }

  private async syncChannels(): Promise<SyncResult> {
    const result: SyncResult = {
      success: false,
      recordsProcessed: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      errors: [],
      duration: 0,
      timestamp: new Date()
    };

    try {
      const response = await this.makeRequest('GET', '/conversations.list', {
        types: 'public_channel,private_channel',
        limit: 100
      });

      if (response.success && response.data?.ok && response.data?.channels) {
        for (const channel of response.data.channels) {
          try {
            const channelData = {
              id: channel.id,
              name: channel.name,
              purpose: channel.purpose?.value || '',
              topic: channel.topic?.value || '',
              is_private: channel.is_private,
              is_archived: channel.is_archived,
              member_count: channel.num_members,
              created: new Date(channel.created * 1000),
              updated: new Date()
            };

            // Store or update channel in your system
            await this.storeChannel(channelData);
            result.recordsProcessed++;
            result.recordsCreated++; // Assume new for simplicity
          } catch (error) {
            result.errors.push(`Failed to sync channel ${channel.name}: ${error}`);
          }
        }
      }

      result.success = result.errors.length === 0;
      return result;
    } catch (error) {
      result.errors.push(error instanceof Error ? error.message : 'Unknown error');
      return result;
    }
  }

  private async syncUsers(): Promise<SyncResult> {
    const result: SyncResult = {
      success: false,
      recordsProcessed: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      errors: [],
      duration: 0,
      timestamp: new Date()
    };

    try {
      const response = await this.makeRequest('GET', '/users.list', {
        limit: 100
      });

      if (response.success && response.data?.ok && response.data?.members) {
        for (const member of response.data.members) {
          try {
            // Skip bots and deleted users
            if (member.is_bot || member.deleted) {
              result.recordsSkipped++;
              continue;
            }

            const userData: UserData = {
              id: member.id,
              email: member.profile?.email || '',
              name: member.profile?.real_name || member.name,
              avatar: member.profile?.image_72,
              role: member.is_admin ? 'admin' : member.is_owner ? 'owner' : 'user',
              isActive: !member.deleted,
              lastActive: member.updated ? new Date(member.updated * 1000) : undefined
            };

            // Store or update user in your system
            await this.storeUser(userData);
            result.recordsProcessed++;
            result.recordsCreated++; // Assume new for simplicity
          } catch (error) {
            result.errors.push(`Failed to sync user ${member.name}: ${error}`);
          }
        }
      }

      result.success = result.errors.length === 0;
      return result;
    } catch (error) {
      result.errors.push(error instanceof Error ? error.message : 'Unknown error');
      return result;
    }
  }

  // Message handling methods
  async sendMessage(channel: string, text: string, options: any = {}): Promise<boolean> {
    try {
      const response = await this.makeRequest('POST', '/chat.postMessage', {
        channel,
        text,
        ...options
      });
      
      return response.success && response.data?.ok;
    } catch (error) {
      console.error('Failed to send message:', error);
      return false;
    }
  }

  async sendNotification(notification: NotificationData): Promise<boolean> {
    try {
      // Convert notification to Slack message format
      const slackMessage = {
        text: notification.title,
        attachments: [
          {
            color: this.getSlackColor(notification.type),
            title: notification.title,
            text: notification.message,
            footer: 'Dev Agency',
            ts: Math.floor(notification.createdAt.getTime() / 1000)
          }
        ]
      };

      // Send to default channel or user
      const channel = this.config.settings.fieldMappings?.defaultChannel || '#general';
      return this.sendMessage(channel, notification.message, slackMessage);
    } catch (error) {
      console.error('Failed to send notification:', error);
      return false;
    }
  }

  async createChannel(name: string, isPrivate: boolean = false): Promise<string | null> {
    try {
      const response = await this.makeRequest('POST', '/conversations.create', {
        name,
        is_private: isPrivate
      });
      
      if (response.success && response.data?.ok) {
        return response.data.channel.id;
      }
      return null;
    } catch (error) {
      console.error('Failed to create channel:', error);
      return null;
    }
  }

  async inviteToChannel(channelId: string, userIds: string[]): Promise<boolean> {
    try {
      const response = await this.makeRequest('POST', '/conversations.invite', {
        channel: channelId,
        users: userIds.join(',')
      });
      
      return response.success && response.data?.ok;
    } catch (error) {
      console.error('Failed to invite users to channel:', error);
      return false;
    }
  }

  async getChannelHistory(channelId: string, limit: number = 100): Promise<any[]> {
    try {
      const response = await this.makeRequest('GET', '/conversations.history', {
        channel: channelId,
        limit
      });
      
      if (response.success && response.data?.ok) {
        return response.data.messages || [];
      }
      return [];
    } catch (error) {
      console.error('Failed to get channel history:', error);
      return [];
    }
  }

  // Helper methods
  private getSlackColor(type: string): string {
    switch (type) {
      case 'error':
        return 'danger';
      case 'warning':
        return 'warning';
      case 'success':
        return 'good';
      case 'info':
      default:
        return '#36a64f';
    }
  }

  private async storeChannel(channelData: any): Promise<void> {
    // This would integrate with your channel storage system
    this.emitEvent('channel.synced', channelData);
  }

  private async storeUser(userData: UserData): Promise<void> {
    // This would integrate with your user storage system
    this.emitEvent('user.synced', userData);
  }

  // Webhook handlers
  private async handleMessage(data: any): Promise<void> {
    if (data.subtype === 'bot_message') {
      return; // Skip bot messages
    }

    const messageData = {
      id: data.ts,
      channel: data.channel,
      user: data.user,
      text: data.text,
      timestamp: new Date(parseFloat(data.ts) * 1000),
      thread_ts: data.thread_ts,
      reply_count: data.reply_count || 0
    };

    this.emitEvent('message.received', messageData);
  }

  private async handleChannelCreated(data: any): Promise<void> {
    this.emitEvent('channel.created', data.channel);
  }

  private async handleChannelDeleted(data: any): Promise<void> {
    this.emitEvent('channel.deleted', data.channel);
  }

  private async handleUserJoined(data: any): Promise<void> {
    this.emitEvent('user.joined', data.user);
  }

  private async handleUserLeft(data: any): Promise<void> {
    this.emitEvent('user.left', data.user);
  }

  private async handleAppMention(data: any): Promise<void> {
    const mentionData = {
      channel: data.channel,
      user: data.user,
      text: data.text,
      timestamp: new Date(parseFloat(data.ts) * 1000),
      event_ts: data.event_ts
    };

    this.emitEvent('app.mentioned', mentionData);
    
    // Auto-respond to mentions if configured
    if (this.config.settings.fieldMappings?.autoRespond) {
      await this.handleAutoResponse(mentionData);
    }
  }

  private async handleAutoResponse(mentionData: any): Promise<void> {
    try {
      const response = 'Hello! I\'m the Dev Agency bot. How can I help you today?';
      await this.sendMessage(mentionData.channel, response);
    } catch (error) {
      console.error('Failed to send auto-response:', error);
    }
  }

  // BaseIntegration abstract method implementations
  protected getDefaultBaseUrl(): string {
    return 'https://slack.com/api';
  }

  protected async executeRequest(
    method: string,
    url: string,
    data: any,
    headers: Record<string, string>,
    timeout: number
  ): Promise<any> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      let requestOptions: RequestInit = {
        method,
        headers,
        signal: controller.signal
      };

      if (method === 'POST' && data) {
        if (headers['Content-Type'] === 'application/json') {
          requestOptions.body = JSON.stringify(data);
        } else {
          // Use form data for Slack API
          const formData = new FormData();
          Object.keys(data).forEach(key => {
            formData.append(key, data[key]);
          });
          requestOptions.body = formData;
          delete headers['Content-Type']; // Let browser set multipart boundary
        }
      }

      const response = await fetch(url, requestOptions);
      clearTimeout(timeoutId);

      const responseData = await response.json();
      
      return {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries()),
        data: responseData,
        url
      };
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  protected extractRateLimitInfo(response: any): any {
    return {
      limit: response.headers['x-ratelimit-limit'] ? parseInt(response.headers['x-ratelimit-limit']) : undefined,
      remaining: response.headers['x-ratelimit-remaining'] ? parseInt(response.headers['x-ratelimit-remaining']) : undefined,
      reset: response.headers['x-ratelimit-reset'] ? parseInt(response.headers['x-ratelimit-reset']) : undefined
    };
  }

  protected updateRateLimitInfo(response: any): void {
    const rateLimitInfo = this.extractRateLimitInfo(response);
    if (rateLimitInfo.remaining !== undefined && rateLimitInfo.remaining < 10) {
      this.emitEvent('rate_limit.low', rateLimitInfo);
    }
  }
}

export default CommunicationIntegration;

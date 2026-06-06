// @ts-nocheck
// Project Management Integration
// Handles Jira, Asana, and other project management tools

import { BaseIntegration } from '../BaseIntegration';
import { 
  APIConnectionConfig, 
  SyncResult, 
  WebhookPayload, 
  ProjectData, 
  TaskData 
} from '../types';

export class ProjectManagementIntegration extends BaseIntegration {
  constructor(config: APIConnectionConfig) {
    super(config);
  }

  async authenticate(): Promise<boolean> {
    try {
      const response = await this.makeRequest('GET', '/auth/test');
      return response.success;
    } catch (error) {
      console.error(`Authentication failed for ${this.config.name}:`, error);
      return false;
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      if (this.config.type === 'project_management') {
        if (this.config.name.includes('jira')) {
          return this.testJiraConnection();
        } else if (this.config.name.includes('asana')) {
          return this.testAsanaConnection();
        }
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
      // Sync projects
      const projectsResult = await this.syncProjects();
      result.recordsProcessed += projectsResult.recordsProcessed;
      result.recordsCreated += projectsResult.recordsCreated;
      result.recordsUpdated += projectsResult.recordsUpdated;
      result.recordsSkipped += projectsResult.recordsSkipped;
      result.errors.push(...projectsResult.errors);

      // Sync tasks
      const tasksResult = await this.syncTasks();
      result.recordsProcessed += tasksResult.recordsProcessed;
      result.recordsCreated += tasksResult.recordsCreated;
      result.recordsUpdated += tasksResult.recordsUpdated;
      result.recordsSkipped += tasksResult.recordsSkipped;
      result.errors.push(...tasksResult.errors);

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
        case 'project.created':
          await this.handleProjectCreated(data);
          break;
        case 'project.updated':
          await this.handleProjectUpdated(data);
          break;
        case 'project.deleted':
          await this.handleProjectDeleted(data);
          break;
        case 'task.created':
          await this.handleTaskCreated(data);
          break;
        case 'task.updated':
          await this.handleTaskUpdated(data);
          break;
        case 'task.completed':
          await this.handleTaskCompleted(data);
          break;
        case 'task.deleted':
          await this.handleTaskDeleted(data);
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

  // Jira-specific methods
  private async testJiraConnection(): Promise<boolean> {
    try {
      const response = await this.makeRequest('GET', '/rest/api/3/myself');
      return response.success;
    } catch (error) {
      return false;
    }
  }

  private async syncJiraProjects(): Promise<SyncResult> {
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
      const response = await this.makeRequest('GET', '/rest/api/3/project/search', {
        expand: 'description,lead,issueTypes,url,projectKeys',
        maxResults: 100
      });

      if (response.success && response.data?.values) {
        for (const jiraProject of response.data.values) {
          try {
            const projectData: ProjectData = {
              id: jiraProject.id,
              name: jiraProject.name,
              description: jiraProject.description,
              status: jiraProject.projectTypeKey,
              assignees: jiraProject.lead ? [jiraProject.lead.accountId] : [],
              createdAt: new Date(jiraProject.created || Date.now()),
              updatedAt: new Date(),
              tags: jiraProject.projectKeys || []
            };

            // Store or update project in your system
            await this.storeProject(projectData);
            result.recordsProcessed++;
            result.recordsCreated++; // Assume new for simplicity
          } catch (error) {
            result.errors.push(`Failed to sync project ${jiraProject.name}: ${error}`);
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

  private async syncJiraTasks(): Promise<SyncResult> {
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
      const jql = 'project in (SELECT key FROM projects()) AND updated >= -7d';
      const response = await this.makeRequest('GET', '/rest/api/3/search', {
        jql,
        expand: 'names,schema,transitions,operations,editmeta,changelog,renderedFields',
        maxResults: 100
      });

      if (response.success && response.data?.issues) {
        for (const issue of response.data.issues) {
          try {
            const taskData: TaskData = {
              id: issue.id,
              title: issue.fields.summary,
              description: issue.fields.description,
              status: issue.fields.status.name,
              assignee: issue.fields.assignee?.accountId,
              projectId: issue.fields.project.id,
              createdAt: new Date(issue.fields.created),
              updatedAt: new Date(issue.fields.updated),
              dueDate: issue.fields.duedate ? new Date(issue.fields.duedate) : undefined,
              priority: this.mapJiraPriority(issue.fields.priority?.name),
              labels: issue.fields.labels || []
            };

            // Store or update task in your system
            await this.storeTask(taskData);
            result.recordsProcessed++;
            result.recordsCreated++; // Assume new for simplicity
          } catch (error) {
            result.errors.push(`Failed to sync task ${issue.fields.summary}: ${error}`);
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

  // Asana-specific methods
  private async testAsanaConnection(): Promise<boolean> {
    try {
      const response = await this.makeRequest('GET', '/users/me');
      return response.success;
    } catch (error) {
      return false;
    }
  }

  private async syncAsanaProjects(): Promise<SyncResult> {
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
      const response = await this.makeRequest('GET', '/projects', {
        limit: 100,
        opt_fields: 'name,notes,created_at,modified_at,owner,members,status,due_on'
      });

      if (response.success && response.data?.data) {
        for (const asanaProject of response.data.data) {
          try {
            const projectData: ProjectData = {
              id: asanaProject.gid,
              name: asanaProject.name,
              description: asanaProject.notes,
              status: asanaProject.status,
              assignees: asanaProject.members?.map((m: any) => m.gid) || [],
              createdAt: new Date(asanaProject.created_at),
              updatedAt: new Date(asanaProject.modified_at),
              dueDate: asanaProject.due_on ? new Date(asanaProject.due_on) : undefined
            };

            // Store or update project in your system
            await this.storeProject(projectData);
            result.recordsProcessed++;
            result.recordsCreated++; // Assume new for simplicity
          } catch (error) {
            result.errors.push(`Failed to sync project ${asanaProject.name}: ${error}`);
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

  private async syncAsanaTasks(): Promise<SyncResult> {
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
      const response = await this.makeRequest('GET', '/tasks', {
        limit: 100,
        opt_fields: 'name,notes,assignee,projects,created_at,modified_at,completed,due_on,tags'
      });

      if (response.success && response.data?.data) {
        for (const task of response.data.data) {
          try {
            const taskData: TaskData = {
              id: task.gid,
              title: task.name,
              description: task.notes,
              status: task.completed ? 'completed' : 'in_progress',
              assignee: task.assignee?.gid,
              projectId: task.projects?.[0]?.gid || '',
              createdAt: new Date(task.created_at),
              updatedAt: new Date(task.modified_at),
              dueDate: task.due_on ? new Date(task.due_on) : undefined,
              labels: task.tags?.map((t: any) => t.name) || []
            };

            // Store or update task in your system
            await this.storeTask(taskData);
            result.recordsProcessed++;
            result.recordsCreated++; // Assume new for simplicity
          } catch (error) {
            result.errors.push(`Failed to sync task ${task.name}: ${error}`);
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

  // Helper methods
  private async syncProjects(): Promise<SyncResult> {
    if (this.config.name.includes('jira')) {
      return this.syncJiraProjects();
    } else if (this.config.name.includes('asana')) {
      return this.syncAsanaProjects();
    }
    
    return {
      success: false,
      recordsProcessed: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      errors: ['Unknown project management provider'],
      duration: 0,
      timestamp: new Date()
    };
  }

  private async syncTasks(): Promise<SyncResult> {
    if (this.config.name.includes('jira')) {
      return this.syncJiraTasks();
    } else if (this.config.name.includes('asana')) {
      return this.syncAsanaTasks();
    }
    
    return {
      success: false,
      recordsProcessed: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      errors: ['Unknown project management provider'],
      duration: 0,
      timestamp: new Date()
    };
  }

  private async storeProject(projectData: ProjectData): Promise<void> {
    // This would integrate with your project storage system
    this.emitEvent('project.synced', projectData);
  }

  private async storeTask(taskData: TaskData): Promise<void> {
    // This would integrate with your task storage system
    this.emitEvent('task.synced', taskData);
  }

  private mapJiraPriority(priority: string): 'low' | 'medium' | 'high' | 'urgent' {
    switch (priority?.toLowerCase()) {
      case 'lowest':
      case 'low':
        return 'low';
      case 'medium':
        return 'medium';
      case 'high':
        return 'high';
      case 'highest':
      case 'critical':
        return 'urgent';
      default:
        return 'medium';
    }
  }

  // Webhook handlers
  private async handleProjectCreated(data: any): Promise<void> {
    this.emitEvent('project.created', data);
  }

  private async handleProjectUpdated(data: any): Promise<void> {
    this.emitEvent('project.updated', data);
  }

  private async handleProjectDeleted(data: any): Promise<void> {
    this.emitEvent('project.deleted', data);
  }

  private async handleTaskCreated(data: any): Promise<void> {
    this.emitEvent('task.created', data);
  }

  private async handleTaskUpdated(data: any): Promise<void> {
    this.emitEvent('task.updated', data);
  }

  private async handleTaskCompleted(data: any): Promise<void> {
    this.emitEvent('task.completed', data);
  }

  private async handleTaskDeleted(data: any): Promise<void> {
    this.emitEvent('task.deleted', data);
  }

  // BaseIntegration abstract method implementations
  protected getDefaultBaseUrl(): string {
    if (this.config.name.includes('jira')) {
      return 'https://your-domain.atlassian.net';
    } else if (this.config.name.includes('asana')) {
      return 'https://app.asana.com/api/1.0';
    }
    return '';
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
      const response = await fetch(url, {
        method,
        headers,
        body: data ? JSON.stringify(data) : undefined,
        signal: controller.signal
      });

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

export default ProjectManagementIntegration;

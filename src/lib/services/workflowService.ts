/**
 * Workflow Service
 * 
 * Handles API interactions for workflow management
 */

import type { ProjectWorkflow } from '@/lib/workflow/types';

export interface WorkflowApiResponse {
  workflows: ProjectWorkflow[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface WorkflowCreateResponse {
  workflow: ProjectWorkflow;
  metrics?: any;
}

export class WorkflowService {
  private static baseUrl = '/api/workflows';

  /**
   * Fetches all workflows for the current tenant
   */
  static async getWorkflows(options: {
    tenantId?: string;
    projectId?: string;
    status?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<WorkflowApiResponse> {
    const params = new URLSearchParams();
    
    if (options.tenantId) params.append('tenantId', options.tenantId);
    if (options.projectId) params.append('projectId', options.projectId);
    if (options.status) params.append('status', options.status);
    if (options.page) params.append('page', options.page.toString());
    if (options.limit) params.append('limit', options.limit.toString());

    const response = await fetch(`${this.baseUrl}?${params.toString()}`);
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to fetch workflows');
    }

    return response.json();
  }

  /**
   * Fetches a specific workflow by ID
   */
  static async getWorkflow(id: string): Promise<ProjectWorkflow> {
    const response = await fetch(`${this.baseUrl}/${id}`);
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to fetch workflow');
    }

    const data = await response.json();
    return data.workflow;
  }

  /**
   * Creates a new workflow
   */
  static async createWorkflow(workflow: Partial<ProjectWorkflow>): Promise<WorkflowCreateResponse> {
    const response = await fetch(this.baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(workflow),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to create workflow');
    }

    return response.json();
  }

  /**
   * Updates an existing workflow
   */
  static async updateWorkflow(id: string, updates: Partial<ProjectWorkflow>): Promise<WorkflowCreateResponse> {
    const response = await fetch(`${this.baseUrl}/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updates),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to update workflow');
    }

    return response.json();
  }

  /**
   * Deletes a workflow (soft delete)
   */
  static async deleteWorkflow(id: string): Promise<{ message: string; workflowId: string }> {
    const response = await fetch(`${this.baseUrl}/${id}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to delete workflow');
    }

    return response.json();
  }

  /**
   * Gets active workflows for a tenant
   */
  static async getActiveWorkflows(tenantId: string = 'default-tenant'): Promise<ProjectWorkflow[]> {
    const response = await this.getWorkflows({
      tenantId,
      status: 'in-progress'
    });
    return response.workflows;
  }

  /**
   * Gets workflows by project ID
   */
  static async getProjectWorkflows(projectId: string): Promise<ProjectWorkflow[]> {
    const response = await this.getWorkflows({ projectId });
    return response.workflows;
  }
}
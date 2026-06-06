// @ts-nocheck
// Design tool integration (Figma-style REST API)

import { BaseIntegration } from '../BaseIntegration';
import { APIConnectionConfig, SyncResult, WebhookPayload } from '../types';

export class DesignIntegration extends BaseIntegration {
  constructor(config: APIConnectionConfig) {
    super(config);
  }

  async authenticate(): Promise<boolean> {
    try {
      const response = await this.makeRequest('GET', '/me');
      return response.success && Boolean(response.data);
    } catch (error) {
      console.error(`Authentication failed for ${this.config.name}:`, error);
      return false;
    }
  }

  async testConnection(): Promise<boolean> {
    return this.authenticate();
  }

  async syncData(): Promise<SyncResult> {
    const startTime = Date.now();
    const result: SyncResult = {
      success: true,
      recordsProcessed: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      errors: [],
      duration: 0,
      timestamp: new Date(),
    };

    try {
      const teamId = this.config.settings.fieldMappings?.teamId;
      const projectId = this.config.settings.fieldMappings?.projectId;

      if (teamId) {
        const files = await this.makeRequest('GET', `/teams/${teamId}/projects`);
        if (files.success && Array.isArray(files.data?.projects)) {
          result.recordsProcessed = files.data.projects.length;
        }
      } else if (projectId) {
        const file = await this.makeRequest('GET', `/files/${projectId}`);
        if (file.success) {
          result.recordsProcessed = 1;
        }
      } else {
        result.recordsSkipped = 1;
      }

      result.success = result.errors.length === 0;
      result.duration = Date.now() - startTime;
      return result;
    } catch (error) {
      result.success = false;
      result.errors.push(error instanceof Error ? error.message : 'Unknown error');
      result.duration = Date.now() - startTime;
      return result;
    }
  }

  async handleWebhook(payload: WebhookPayload): Promise<void> {
    this.emitEvent('design.webhook', {
      event: payload.event,
      data: payload.data,
    });
  }

  async getProviderSpecificData(endpoint: string, params?: Record<string, unknown>): Promise<unknown> {
    const response = await this.makeRequest('GET', endpoint, params);
    return response.data;
  }

  protected getDefaultBaseUrl(): string {
    return 'https://api.figma.com/v1';
  }

  protected async executeRequest(
    method: string,
    url: string,
    data: unknown,
    headers: Record<string, string>,
    timeout: number
  ): Promise<{
    status: number;
    statusText: string;
    headers: Record<string, string>;
    data: unknown;
    url: string;
  }> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      let finalUrl = url;
      if (
        method === 'GET' &&
        data &&
        typeof data === 'object' &&
        !Array.isArray(data)
      ) {
        const params = new URLSearchParams();
        for (const [k, v] of Object.entries(data as Record<string, string>)) {
          if (v != null) params.set(k, String(v));
        }
        const qs = params.toString();
        if (qs) finalUrl = `${url}${url.includes('?') ? '&' : '?'}${qs}`;
      }

      const requestOptions: RequestInit = {
        method,
        headers,
        signal: controller.signal,
      };

      if (method !== 'GET' && method !== 'HEAD' && data != null) {
        requestOptions.body =
          typeof data === 'string' ? data : JSON.stringify(data);
      }

      const response = await fetch(finalUrl, requestOptions);
      clearTimeout(timeoutId);

      const contentType = response.headers.get('content-type') || '';
      let responseData: unknown;
      if (contentType.includes('application/json')) {
        responseData = await response.json();
      } else {
        responseData = await response.text();
      }

      return {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries()),
        data: responseData,
        url: finalUrl,
      };
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  protected extractRateLimitInfo(response: {
    headers: Record<string, string>;
  }): { limit?: number; remaining?: number; reset?: number } {
    const h = response.headers;
    return {
      limit: h['x-ratelimit-limit'] ? parseInt(h['x-ratelimit-limit'], 10) : undefined,
      remaining: h['x-ratelimit-remaining']
        ? parseInt(h['x-ratelimit-remaining'], 10)
        : undefined,
      reset: h['x-ratelimit-reset'] ? parseInt(h['x-ratelimit-reset'], 10) : undefined,
    };
  }

  protected updateRateLimitInfo(response: {
    headers: Record<string, string>;
  }): void {
    const rateLimitInfo = this.extractRateLimitInfo(response);
    if (rateLimitInfo.remaining !== undefined && rateLimitInfo.remaining < 10) {
      this.emitEvent('rate_limit.low', rateLimitInfo);
    }
  }
}

export default DesignIntegration;

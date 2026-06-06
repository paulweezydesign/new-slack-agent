// @ts-nocheck
// Integration Health Monitor
// Monitors the health and performance of all integrations

import { EventEmitter } from 'events';
import { BaseIntegration } from './BaseIntegration';
import { IntegrationHealth } from './types';

export class IntegrationHealthMonitor extends EventEmitter {
  private integrations: Map<string, BaseIntegration> = new Map();
  private healthData: Map<string, IntegrationHealth> = new Map();
  private checkInterval: NodeJS.Timer | null = null;
  private isRunning: boolean = false;
  private checkIntervalMs: number = 5 * 60 * 1000; // 5 minutes

  constructor(checkIntervalMs: number = 5 * 60 * 1000) {
    super();
    this.checkIntervalMs = checkIntervalMs;
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      return;
    }

    this.isRunning = true;
    this.startHealthChecks();
    this.emit('monitor.started');
  }

  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;
    
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }

    this.emit('monitor.stopped');
  }

  addIntegration(integration: BaseIntegration): void {
    this.integrations.set(integration.name, integration);
    
    // Initialize health data
    this.healthData.set(integration.name, {
      providerId: integration.name,
      isHealthy: true,
      lastCheck: new Date(),
      responseTime: 0,
      errorRate: 0,
      uptimePercentage: 100,
      issues: []
    });

    // Set up integration event handlers
    integration.on('health.checked', (health: IntegrationHealth) => {
      this.updateHealth(health);
    });

    // Perform initial health check
    this.checkIntegrationHealth(integration).catch(error => {
      console.error(`Initial health check failed for ${integration.name}:`, error);
    });
  }

  removeIntegration(name: string): void {
    this.integrations.delete(name);
    this.healthData.delete(name);
  }

  async getHealth(name: string): Promise<IntegrationHealth | null> {
    return this.healthData.get(name) || null;
  }

  async getAllHealth(): Promise<IntegrationHealth[]> {
    return Array.from(this.healthData.values());
  }

  async checkAllIntegrations(): Promise<void> {
    const promises = Array.from(this.integrations.values()).map(integration =>
      this.checkIntegrationHealth(integration)
    );

    await Promise.allSettled(promises);
  }

  async checkIntegrationHealth(integration: BaseIntegration): Promise<void> {
    try {
      const health = await integration.checkHealth();
      this.updateHealth(health);
    } catch (error) {
      console.error(`Health check failed for ${integration.name}:`, error);
      
      // Update health status to unhealthy
      const unhealthyStatus: IntegrationHealth = {
        providerId: integration.name,
        isHealthy: false,
        lastCheck: new Date(),
        responseTime: 0,
        errorRate: 100,
        uptimePercentage: 0,
        issues: [error instanceof Error ? error.message : 'Unknown error']
      };
      
      this.updateHealth(unhealthyStatus);
    }
  }

  private updateHealth(health: IntegrationHealth): void {
    const previousHealth = this.healthData.get(health.providerId);
    this.healthData.set(health.providerId, health);

    // Emit events based on health changes
    if (previousHealth) {
      if (previousHealth.isHealthy && !health.isHealthy) {
        this.emit('health.degraded', {
          providerId: health.providerId,
          previousHealth,
          currentHealth: health
        });
      } else if (!previousHealth.isHealthy && health.isHealthy) {
        this.emit('health.restored', {
          providerId: health.providerId,
          previousHealth,
          currentHealth: health
        });
      }
    }

    // Emit health check completed event
    this.emit('health.updated', health);

    // Emit alert if health check failed
    if (!health.isHealthy) {
      this.emit('health.check.failed', {
        providerId: health.providerId,
        issues: health.issues,
        timestamp: health.lastCheck
      });
    }
  }

  private startHealthChecks(): void {
    // Perform initial check
    this.checkAllIntegrations().catch(error => {
      console.error('Initial health check failed:', error);
    });

    // Set up recurring checks
    this.checkInterval = setInterval(() => {
      if (this.isRunning) {
        this.checkAllIntegrations().catch(error => {
          console.error('Recurring health check failed:', error);
        });
      }
    }, this.checkIntervalMs);
  }

  // Get aggregated health metrics
  getOverallHealth(): {
    totalIntegrations: number;
    healthyIntegrations: number;
    unhealthyIntegrations: number;
    averageResponseTime: number;
    overallHealthPercentage: number;
  } {
    const allHealth = Array.from(this.healthData.values());
    const totalIntegrations = allHealth.length;
    const healthyIntegrations = allHealth.filter(h => h.isHealthy).length;
    const unhealthyIntegrations = totalIntegrations - healthyIntegrations;
    
    const averageResponseTime = totalIntegrations > 0 
      ? allHealth.reduce((sum, h) => sum + h.responseTime, 0) / totalIntegrations 
      : 0;
    
    const overallHealthPercentage = totalIntegrations > 0 
      ? (healthyIntegrations / totalIntegrations) * 100 
      : 100;

    return {
      totalIntegrations,
      healthyIntegrations,
      unhealthyIntegrations,
      averageResponseTime,
      overallHealthPercentage
    };
  }

  // Get integrations with issues
  getIntegrationsWithIssues(): IntegrationHealth[] {
    return Array.from(this.healthData.values()).filter(health => !health.isHealthy);
  }

  // Get performance metrics
  getPerformanceMetrics(): {
    providerMetrics: Array<{
      providerId: string;
      responseTime: number;
      errorRate: number;
      uptimePercentage: number;
    }>;
    averageMetrics: {
      responseTime: number;
      errorRate: number;
      uptimePercentage: number;
    };
  } {
    const allHealth = Array.from(this.healthData.values());
    
    const providerMetrics = allHealth.map(health => ({
      providerId: health.providerId,
      responseTime: health.responseTime,
      errorRate: health.errorRate,
      uptimePercentage: health.uptimePercentage
    }));

    const averageMetrics = {
      responseTime: allHealth.length > 0 
        ? allHealth.reduce((sum, h) => sum + h.responseTime, 0) / allHealth.length 
        : 0,
      errorRate: allHealth.length > 0 
        ? allHealth.reduce((sum, h) => sum + h.errorRate, 0) / allHealth.length 
        : 0,
      uptimePercentage: allHealth.length > 0 
        ? allHealth.reduce((sum, h) => sum + h.uptimePercentage, 0) / allHealth.length 
        : 100
    };

    return {
      providerMetrics,
      averageMetrics
    };
  }

  // Force health check for specific integration
  async forceHealthCheck(providerId: string): Promise<IntegrationHealth | null> {
    const integration = this.integrations.get(providerId);
    if (!integration) {
      return null;
    }

    await this.checkIntegrationHealth(integration);
    return this.healthData.get(providerId) || null;
  }

  // Update check interval
  updateCheckInterval(intervalMs: number): void {
    this.checkIntervalMs = intervalMs;
    
    if (this.isRunning && this.checkInterval) {
      clearInterval(this.checkInterval);
      this.startHealthChecks();
    }
  }

  // Get health history (if implemented with persistence)
  async getHealthHistory(
    providerId: string, 
    hours: number = 24
  ): Promise<IntegrationHealth[]> {
    // This would typically fetch from a database
    // For now, returning current health only
    const currentHealth = this.healthData.get(providerId);
    return currentHealth ? [currentHealth] : [];
  }

  // Check if integration is responsive
  async isIntegrationResponsive(providerId: string): Promise<boolean> {
    const integration = this.integrations.get(providerId);
    if (!integration) {
      return false;
    }

    try {
      return await integration.testConnection();
    } catch (error) {
      return false;
    }
  }

  // Get integration status summary
  getStatusSummary(): {
    status: 'healthy' | 'degraded' | 'unhealthy';
    message: string;
    details: {
      total: number;
      healthy: number;
      unhealthy: number;
      issues: string[];
    };
  } {
    const overall = this.getOverallHealth();
    const issuesData = this.getIntegrationsWithIssues();
    
    let status: 'healthy' | 'degraded' | 'unhealthy';
    let message: string;
    
    if (overall.overallHealthPercentage === 100) {
      status = 'healthy';
      message = 'All integrations are functioning normally';
    } else if (overall.overallHealthPercentage >= 70) {
      status = 'degraded';
      message = `${overall.unhealthyIntegrations} of ${overall.totalIntegrations} integrations have issues`;
    } else {
      status = 'unhealthy';
      message = `Multiple integrations are experiencing problems (${overall.unhealthyIntegrations}/${overall.totalIntegrations})`;
    }

    const issues = issuesData.flatMap(health => 
      health.issues.map(issue => `${health.providerId}: ${issue}`)
    );

    return {
      status,
      message,
      details: {
        total: overall.totalIntegrations,
        healthy: overall.healthyIntegrations,
        unhealthy: overall.unhealthyIntegrations,
        issues
      }
    };
  }
}

export default IntegrationHealthMonitor;

// Integration Health API
// Returns health status and metrics for all integrations

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { IntegrationManager } from '@/lib/integrations/IntegrationManager';
import { IntegrationRepository } from '@/lib/integrations/IntegrationRepository';
import { IntegrationHealthMonitor } from '@/lib/integrations/IntegrationHealthMonitor';
import { IntegrationSyncScheduler } from '@/lib/integrations/IntegrationSyncScheduler';
import { IntegrationEventProcessor } from '@/lib/integrations/IntegrationEventProcessor';
import { apiRateLimiter } from '@/lib/middleware/rateLimiting';

// Initialize integration manager (singleton pattern)
let integrationManager: IntegrationManager | null = null;

async function getIntegrationManager(): Promise<IntegrationManager> {
  if (!integrationManager) {
    const repository = new IntegrationRepository();
    const healthMonitor = new IntegrationHealthMonitor();
    const syncScheduler = new IntegrationSyncScheduler();
    const eventProcessor = new IntegrationEventProcessor(repository);
    
    integrationManager = new IntegrationManager(
      repository,
      healthMonitor,
      syncScheduler,
      eventProcessor
    );
  }
  return integrationManager;
}

export async function GET(request: NextRequest) {
  try {
    // Check rate limit
    const rateLimitResult = await apiRateLimiter.checkRateLimit(request);
    if (!rateLimitResult.allowed) {
      return rateLimitResult.response!;
    }

    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const name = searchParams.get('name');

    const manager = await getIntegrationManager();
    await manager.initialize(session.user.id);

    let healthData;

    if (name) {
      // Get health for specific integration
      healthData = await manager.getIntegrationHealth(name);
    } else {
      // Get health for all integrations
      healthData = await manager.getIntegrationHealth();
    }

    // Calculate overall health metrics
    const allHealth = Array.isArray(healthData) ? healthData : (healthData ? [healthData] : []);
    const totalIntegrations = allHealth.length;
    const healthyIntegrations = allHealth.filter(h => h.isHealthy).length;
    const unhealthyIntegrations = totalIntegrations - healthyIntegrations;
    
    const averageResponseTime = totalIntegrations > 0 
      ? allHealth.reduce((sum, h) => sum + h.responseTime, 0) / totalIntegrations 
      : 0;
    
    const averageErrorRate = totalIntegrations > 0 
      ? allHealth.reduce((sum, h) => sum + h.errorRate, 0) / totalIntegrations 
      : 0;
    
    const averageUptime = totalIntegrations > 0 
      ? allHealth.reduce((sum, h) => sum + h.uptimePercentage, 0) / totalIntegrations 
      : 100;

    const overallHealthPercentage = totalIntegrations > 0 
      ? (healthyIntegrations / totalIntegrations) * 100 
      : 100;

    // Determine overall status
    let overallStatus: 'healthy' | 'degraded' | 'unhealthy';
    if (overallHealthPercentage === 100) {
      overallStatus = 'healthy';
    } else if (overallHealthPercentage >= 70) {
      overallStatus = 'degraded';
    } else {
      overallStatus = 'unhealthy';
    }

    const response = NextResponse.json({
      success: true,
      data: {
        health: healthData,
        summary: {
          overallStatus,
          overallHealthPercentage,
          totalIntegrations,
          healthyIntegrations,
          unhealthyIntegrations,
          metrics: {
            averageResponseTime,
            averageErrorRate,
            averageUptime
          }
        },
        issues: allHealth
          .filter(h => !h.isHealthy)
          .map(h => ({
            providerId: h.providerId,
            issues: h.issues,
            lastCheck: h.lastCheck
          }))
      }
    });

    // Add rate limit headers
    apiRateLimiter.addRateLimitHeaders(response, rateLimitResult.info);
    return response;

  } catch (error) {
    console.error('Get health error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
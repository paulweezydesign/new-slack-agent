// Individual Integration Management API
// Handles operations for specific integrations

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

export async function GET(
  request: NextRequest,
  { params }: { params: { name: string } }
) {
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

    const { name } = params;
    const manager = await getIntegrationManager();
    await manager.initialize(session.user.id);

    // Get integration details
    const integration = manager.getIntegration(name);
    if (!integration) {
      return NextResponse.json(
        { error: 'Integration not found' },
        { status: 404 }
      );
    }

    const config = manager.getIntegrationConfig(name);
    const health = await manager.getIntegrationHealth(name);

    const response = NextResponse.json({
      success: true,
      data: {
        name: integration.name,
        type: integration.type,
        isActive: integration.isActive,
        isHealthy: integration.isHealthy,
        lastSync: integration.lastSync,
        errorRate: integration.errorRate,
        responseTime: integration.responseTime,
        config: config ? {
          ...config,
          credentials: {
            // Mask sensitive credentials
            ...Object.fromEntries(
              Object.entries(config.credentials).map(([key, value]) => [
                key,
                key.includes('secret') || key.includes('token') || key.includes('key')
                  ? '***masked***'
                  : value
              ])
            )
          }
        } : null,
        health: health?.[0] || null
      }
    });

    // Add rate limit headers
    apiRateLimiter.addRateLimitHeaders(response, rateLimitResult.info);
    return response;

  } catch (error) {
    console.error('Get integration error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { name: string } }
) {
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

    const { name } = params;
    const body = await request.json();

    const manager = await getIntegrationManager();
    await manager.initialize(session.user.id);

    // Check if integration exists
    const integration = manager.getIntegration(name);
    if (!integration) {
      return NextResponse.json(
        { error: 'Integration not found' },
        { status: 404 }
      );
    }

    // Update the integration
    await manager.updateIntegration(name, body);

    const response = NextResponse.json({
      success: true,
      message: 'Integration updated successfully'
    });

    // Add rate limit headers
    apiRateLimiter.addRateLimitHeaders(response, rateLimitResult.info);
    return response;

  } catch (error) {
    console.error('Update integration error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { name: string } }
) {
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

    const { name } = params;
    const manager = await getIntegrationManager();
    await manager.initialize(session.user.id);

    // Check if integration exists
    const integration = manager.getIntegration(name);
    if (!integration) {
      return NextResponse.json(
        { error: 'Integration not found' },
        { status: 404 }
      );
    }

    // Remove the integration
    await manager.removeIntegration(name);

    const response = NextResponse.json({
      success: true,
      message: 'Integration deleted successfully'
    });

    // Add rate limit headers
    apiRateLimiter.addRateLimitHeaders(response, rateLimitResult.info);
    return response;

  } catch (error) {
    console.error('Delete integration error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
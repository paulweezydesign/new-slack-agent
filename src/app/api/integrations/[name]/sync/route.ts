// Integration Sync API
// Handles manual synchronization of specific integrations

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

export async function POST(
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

    // Check if integration is active and healthy
    if (!integration.isActive) {
      return NextResponse.json(
        { error: 'Integration is not active' },
        { status: 400 }
      );
    }

    if (!integration.isHealthy) {
      return NextResponse.json(
        { error: 'Integration is not healthy' },
        { status: 400 }
      );
    }

    // Perform synchronization
    const syncResult = await manager.syncIntegration(name);

    const response = NextResponse.json({
      success: true,
      data: syncResult,
      message: syncResult.success 
        ? 'Synchronization completed successfully'
        : 'Synchronization completed with errors'
    });

    // Add rate limit headers
    apiRateLimiter.addRateLimitHeaders(response, rateLimitResult.info);
    return response;

  } catch (error) {
    console.error('Sync integration error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
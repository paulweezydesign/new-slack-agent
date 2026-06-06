// Integration Management API
// Handles CRUD operations for third-party integrations

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { IntegrationManager } from '@/lib/integrations/IntegrationManager';
import { IntegrationRepository } from '@/lib/integrations/IntegrationRepository';
import { IntegrationHealthMonitor } from '@/lib/integrations/IntegrationHealthMonitor';
import { IntegrationSyncScheduler } from '@/lib/integrations/IntegrationSyncScheduler';
import { IntegrationEventProcessor } from '@/lib/integrations/IntegrationEventProcessor';
import { apiRateLimiter } from '@/lib/middleware/rateLimiting';
import { APIConnectionConfig } from '@/lib/integrations/types';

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
    const type = searchParams.get('type');
    const status = searchParams.get('status');

    const manager = await getIntegrationManager();
    await manager.initialize(session.user.id);

    let integrations = manager.getAllIntegrations();

    // Filter by type if specified
    if (type) {
      integrations = manager.getIntegrationsByType(type as any);
    }

    // Filter by status if specified
    if (status) {
      integrations = integrations.filter(integration => {
        if (status === 'active') return integration.isActive;
        if (status === 'inactive') return !integration.isActive;
        if (status === 'healthy') return integration.isHealthy;
        if (status === 'unhealthy') return !integration.isHealthy;
        return true;
      });
    }

    // Get health data for each integration
    const integrationsWithHealth = await Promise.all(
      integrations.map(async (integration) => {
        const health = await manager.getIntegrationHealth(integration.name);
        return {
          name: integration.name,
          type: integration.type,
          isActive: integration.isActive,
          isHealthy: integration.isHealthy,
          lastSync: integration.lastSync,
          errorRate: integration.errorRate,
          responseTime: integration.responseTime,
          health: health?.[0] || null
        };
      })
    );

    const response = NextResponse.json({
      success: true,
      data: integrationsWithHealth,
      total: integrationsWithHealth.length
    });

    // Add rate limit headers
    apiRateLimiter.addRateLimitHeaders(response, rateLimitResult.info);
    return response;

  } catch (error) {
    console.error('Get integrations error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const {
      name,
      type,
      credentials,
      settings = {}
    } = body;

    // Validate required fields
    if (!name || !type || !credentials) {
      return NextResponse.json(
        { error: 'Missing required fields: name, type, credentials' },
        { status: 400 }
      );
    }

    // Create integration config
    const config: APIConnectionConfig = {
      name,
      type,
      credentials: {
        ...credentials,
        tenantId: session.user.id
      },
      settings: {
        timeout: 30000,
        retryAttempts: 3,
        retryDelay: 1000,
        rateLimit: {
          maxRequests: 100,
          windowMs: 60000
        },
        syncEnabled: true,
        syncDirection: 'bidirectional',
        ...settings
      },
      isActive: true,
      errorCount: 0,
      metadata: {}
    };

    const manager = await getIntegrationManager();
    await manager.initialize(session.user.id);

    // Add the integration
    await manager.addIntegration(config);

    // Test the connection
    const testResult = await manager.testIntegration(name);

    const response = NextResponse.json({
      success: true,
      data: {
        name,
        type,
        isActive: true,
        connectionTest: testResult
      },
      message: 'Integration created successfully'
    }, { status: 201 });

    // Add rate limit headers
    apiRateLimiter.addRateLimitHeaders(response, rateLimitResult.info);
    return response;

  } catch (error) {
    console.error('Create integration error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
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

    const body = await request.json();
    const { name, ...updates } = body;

    if (!name) {
      return NextResponse.json(
        { error: 'Integration name is required' },
        { status: 400 }
      );
    }

    const manager = await getIntegrationManager();
    await manager.initialize(session.user.id);

    // Update the integration
    await manager.updateIntegration(name, updates);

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

export async function DELETE(request: NextRequest) {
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

    if (!name) {
      return NextResponse.json(
        { error: 'Integration name is required' },
        { status: 400 }
      );
    }

    const manager = await getIntegrationManager();
    await manager.initialize(session.user.id);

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
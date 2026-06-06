// Available Providers API
// Returns information about available integration providers

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { IntegrationRepository } from '@/lib/integrations/IntegrationRepository';
import { apiRateLimiter } from '@/lib/middleware/rateLimiting';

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

    const repository = new IntegrationRepository();
    let providers = await repository.getAvailableProviders();

    // Filter by type if specified
    if (type) {
      providers = providers.filter(provider => provider.type === type);
    }

    // Group providers by type
    const providersByType = providers.reduce((acc, provider) => {
      const list = acc[provider.type] ?? (acc[provider.type] = []);
      list.push(provider);
      return acc;
    }, {} as Record<string, typeof providers>);

    const response = NextResponse.json({
      success: true,
      data: {
        providers,
        providersByType,
        totalProviders: providers.length,
        availableTypes: Object.keys(providersByType)
      }
    });

    // Add rate limit headers
    apiRateLimiter.addRateLimitHeaders(response, rateLimitResult.info);
    return response;

  } catch (error) {
    console.error('Get providers error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
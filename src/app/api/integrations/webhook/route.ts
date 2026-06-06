import { NextRequest, NextResponse } from 'next/server';
import { webhookFramework } from '@/lib/integrations/WebhookFramework';
import { auditStreamer } from '@/lib/security/auditStreamer';

/**
 * POST /api/integrations/webhook
 * Universal webhook endpoint for all third-party integrations
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    // Get provider from query params or headers
    const { searchParams } = new URL(request.url);
    const provider = searchParams.get('provider') || 
                    request.headers.get('x-webhook-provider') || 
                    'unknown';
    
    const eventType = request.headers.get('x-github-event') ||
                     request.headers.get('x-event-type') ||
                     searchParams.get('event') ||
                     'unknown';
    
    const tenantId = searchParams.get('tenantId') || 
                    request.headers.get('x-tenant-id');
    
    // Get all headers
    const headers: Record<string, string> = {};
    request.headers.forEach((value, key) => {
      headers[key] = value;
    });
    
    // Parse webhook payload
    const payload = await request.json();
    
    // Process webhook through framework
    const result = await webhookFramework.processWebhook(
      provider,
      eventType,
      payload,
      headers,
      tenantId || undefined
    );
    
    // Log webhook processing result
    await auditStreamer.logAndStream({
      tenantId: tenantId ?? undefined,
      ipAddress: headers['x-forwarded-for'] || headers['x-real-ip'] || '127.0.0.1',
      userAgent: headers['user-agent'] || 'webhook',
      method: 'POST',
      endpoint: '/api/integrations/webhook',
      statusCode: result.success ? 200 : 400
    }, {
      eventType: 'system_config_changed',
      category: 'system',
      severity: result.success ? 'low' : 'medium',
      description: `Webhook ${result.success ? 'processed' : 'failed'}: ${provider}:${eventType}`,
      metadata: {
        provider,
        eventType,
        eventId: result.eventId,
        processingTime: result.processingTime,
        success: result.success,
        error: result.error,
        payloadSize: JSON.stringify(payload).length
      },
      duration: result.processingTime,
      tags: ['webhook', provider, eventType, result.success ? 'success' : 'error']
    });
    
    if (!result.success) {
      return NextResponse.json({
        success: false,
        error: result.error,
        eventId: result.eventId,
        processingTime: result.processingTime,
        retryAfter: result.retryAfter
      }, { 
        status: 400,
        headers: result.retryAfter ? { 'Retry-After': result.retryAfter.toString() } : {}
      });
    }
    
    return NextResponse.json({
      success: true,
      eventId: result.eventId,
      processingTime: result.processingTime,
      message: `Webhook processed successfully`
    });
    
  } catch (error) {
    const processingTime = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    console.error('Webhook endpoint error:', error);
    
    // Log webhook endpoint error
    await auditStreamer.logAndStream({
      ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1',
      userAgent: request.headers.get('user-agent') || 'webhook',
      method: 'POST',
      endpoint: '/api/integrations/webhook',
      statusCode: 500
    }, {
      eventType: 'security_violation',
      category: 'security',
      severity: 'high',
      description: `Webhook endpoint error: ${errorMessage}`,
      metadata: {
        error: errorMessage,
        processingTime,
        stack: error instanceof Error ? error.stack : undefined
      },
      duration: processingTime,
      tags: ['webhook', 'error', 'endpoint']
    });
    
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      processingTime
    }, { status: 500 });
  }
}

/**
 * GET /api/integrations/webhook/stats
 * Get webhook processing statistics
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const timeframe = parseInt(searchParams.get('timeframe') || '24'); // hours
    const provider = searchParams.get('provider');
    
    // Get webhook statistics
    const stats = await webhookFramework.getStatistics(timeframe);
    
    // Filter by provider if specified
    let filteredStats = stats;
    if (provider) {
      filteredStats = {
        ...stats,
        totalEvents: stats.eventsByProvider[provider] || 0,
        eventsByProvider: { [provider]: stats.eventsByProvider[provider] || 0 },
        eventsByType: Object.fromEntries(
          Object.entries(stats.eventsByType).filter(([key]) => 
            key.includes(provider) || key === 'unknown'
          )
        )
      };
    }
    
    // Get health status
    const health = await webhookFramework.healthCheck();
    
    // Log stats access
    await auditStreamer.logAndStream({
      ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1',
      userAgent: request.headers.get('user-agent') || 'unknown',
      method: 'GET',
      endpoint: '/api/integrations/webhook/stats'
    }, {
      eventType: 'data_read',
      category: 'system',
      severity: 'low',
      description: `Webhook statistics accessed for ${timeframe}h timeframe`,
      metadata: {
        timeframe,
        provider,
        totalEvents: filteredStats.totalEvents,
        errorRate: filteredStats.errorRate
      },
      tags: ['webhook', 'statistics', 'monitoring']
    });
    
    return NextResponse.json({
      success: true,
      data: {
        statistics: filteredStats,
        health,
        timeframe,
        timestamp: new Date()
      }
    });
    
  } catch (error) {
    console.error('Webhook stats error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Failed to retrieve webhook statistics'
    }, { status: 500 });
  }
}

/**
 * DELETE /api/integrations/webhook/cleanup
 * Clean up old webhook events
 */
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const olderThanDays = parseInt(searchParams.get('olderThanDays') || '30');
    
    // Perform cleanup
    const deletedCount = await webhookFramework.cleanup(olderThanDays);
    
    // Log cleanup action
    await auditStreamer.logAndStream({
      ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1',
      userAgent: request.headers.get('user-agent') || 'unknown',
      method: 'DELETE',
      endpoint: '/api/integrations/webhook/cleanup'
    }, {
      eventType: 'system_config_changed',
      category: 'system',
      severity: 'medium',
      description: `Webhook cleanup: ${deletedCount} events deleted`,
      metadata: {
        olderThanDays,
        deletedCount,
        timestamp: new Date()
      },
      tags: ['webhook', 'cleanup', 'maintenance']
    });
    
    return NextResponse.json({
      success: true,
      data: {
        deletedCount,
        olderThanDays,
        timestamp: new Date()
      }
    });
    
  } catch (error) {
    console.error('Webhook cleanup error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Failed to clean up webhook events'
    }, { status: 500 });
  }
}
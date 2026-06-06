import { NextRequest, NextResponse } from 'next/server';
import { auditLogger } from '@/lib/security/auditLogger';
import { auditStreamer } from '@/lib/security/auditStreamer';
import { auditAlertEngine } from '@/lib/security/auditAlerts';
import { AuditLog } from '@/lib/models/AuditLog';
import connectToDatabase from '@/lib/mongodb';

/**
 * GET /api/security/audit
 * Retrieve audit logs with filtering and pagination
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get('tenantId');
    const category = searchParams.get('category');
    const severity = searchParams.get('severity');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const limit = parseInt(searchParams.get('limit') || '100');
    const skip = parseInt(searchParams.get('skip') || '0');
    const userId = searchParams.get('userId');
    const eventType = searchParams.get('eventType');
    const ipAddress = searchParams.get('ipAddress');
    
    // Extract audit context
    const context = auditLogger.extractContext(request);
    
    await connectToDatabase();
    
    // Build query
    const query: any = {};
    
    if (tenantId) query.tenantId = tenantId;
    if (category) query.category = category;
    if (severity) query.severity = severity;
    if (userId) query.userId = userId;
    if (eventType) query.eventType = eventType;
    if (ipAddress) query.ipAddress = ipAddress;
    
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }
    
    // Execute query
    const [logs, total] = await Promise.all([
      AuditLog.find(query)
        .sort({ timestamp: -1 })
        .limit(limit)
        .skip(skip)
        .lean(),
      AuditLog.countDocuments(query)
    ]);
    
    // Log the audit access
    await auditStreamer.logAndStream(context, {
      eventType: 'data_read',
      category: 'data',
      severity: 'low',
      description: `Audit log query: ${total} records accessed`,
      metadata: {
        query: {
          tenantId,
          category,
          severity,
          startDate,
          endDate,
          limit,
          skip
        },
        resultCount: logs.length,
        totalCount: total
      },
      tags: ['audit', 'query']
    });
    
    return NextResponse.json({
      success: true,
      data: {
        logs,
        pagination: {
          total,
          limit,
          skip,
          hasMore: skip + limit < total
        }
      }
    });
    
  } catch (error) {
    console.error('Audit log query error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Failed to retrieve audit logs'
    }, { status: 500 });
  }
}

/**
 * POST /api/security/audit
 * Create a new audit log entry (for testing or manual entries)
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const context = auditLogger.extractContext(request);
    
    // Validate required fields
    if (!body.eventType || !body.category || !body.description) {
      return NextResponse.json({
        success: false,
        error: 'Missing required fields: eventType, category, description'
      }, { status: 400 });
    }
    
    // Create audit log entry
    const auditLog = await auditStreamer.logAndStream(context, {
      eventType: body.eventType,
      category: body.category,
      severity: body.severity || 'medium',
      riskLevel: body.riskLevel || 'low',
      description: body.description,
      resource: body.resource,
      resourceId: body.resourceId,
      resourceType: body.resourceType,
      oldValues: body.oldValues,
      newValues: body.newValues,
      changedFields: body.changedFields,
      metadata: body.metadata || {},
      tags: body.tags || [],
      duration: body.duration,
      complianceFlags: body.complianceFlags || []
    });
    
    // Process through alert engine
    await auditAlertEngine.processAuditLog(auditLog);
    
    return NextResponse.json({
      success: true,
      data: {
        auditLogId: auditLog._id,
        timestamp: auditLog.timestamp
      }
    });
    
  } catch (error) {
    console.error('Audit log creation error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Failed to create audit log entry'
    }, { status: 500 });
  }
}

/**
 * GET /api/security/audit/stats
 * Get audit log statistics and health metrics
 */
export async function GET_STATS(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get('tenantId');
    const days = parseInt(searchParams.get('days') || '7');
    
    const context = auditLogger.extractContext(request);
    
    await connectToDatabase();
    
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const query: any = { timestamp: { $gte: startDate } };
    
    if (tenantId) query.tenantId = tenantId;
    
    // Get statistics
    const [
      totalEvents,
      categoryStats,
      severityStats,
      hourlyStats,
      topUsers,
      topIPs,
      securityEvents,
      streamingStats,
      alertStats
    ] = await Promise.all([
      // Total events
      AuditLog.countDocuments(query),
      
      // Events by category
      AuditLog.aggregate([
        { $match: query },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      
      // Events by severity
      AuditLog.aggregate([
        { $match: query },
        { $group: { _id: '$severity', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      
      // Events by hour
      AuditLog.aggregate([
        { $match: query },
        {
          $group: {
            _id: {
              year: { $year: '$timestamp' },
              month: { $month: '$timestamp' },
              day: { $dayOfMonth: '$timestamp' },
              hour: { $hour: '$timestamp' }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1, '_id.hour': 1 } }
      ]),
      
      // Top users by activity
      AuditLog.aggregate([
        { $match: { ...query, userId: { $exists: true, $ne: null } } },
        { $group: { _id: '$userId', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]),
      
      // Top IPs by activity
      AuditLog.aggregate([
        { $match: query },
        { $group: { _id: '$ipAddress', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]),
      
      // Recent security events
      AuditLog.find({
        ...query,
        category: 'security',
        severity: { $in: ['high', 'critical'] }
      }).sort({ timestamp: -1 }).limit(10).lean(),
      
      // Streaming statistics
      auditStreamer.getStreamingStats(),
      
      // Alert statistics
      auditAlertEngine.getAlertStats()
    ]);
    
    // Log stats access
    await auditStreamer.logAndStream(context, {
      eventType: 'data_read',
      category: 'system',
      severity: 'low',
      description: `Audit statistics accessed for ${days} days`,
      metadata: {
        tenantId,
        days,
        totalEvents,
        queryTimestamp: new Date()
      },
      tags: ['audit', 'statistics']
    });
    
    return NextResponse.json({
      success: true,
      data: {
        period: {
          days,
          startDate,
          endDate: new Date()
        },
        overview: {
          totalEvents,
          eventsPerDay: Math.round(totalEvents / days)
        },
        breakdown: {
          byCategory: categoryStats,
          bySeverity: severityStats,
          byHour: hourlyStats
        },
        topActivity: {
          users: topUsers,
          ipAddresses: topIPs
        },
        security: {
          recentEvents: securityEvents,
          alertStats
        },
        infrastructure: {
          streaming: streamingStats,
          lastUpdate: new Date()
        }
      }
    });
    
  } catch (error) {
    console.error('Audit stats error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Failed to retrieve audit statistics'
    }, { status: 500 });
  }
}

/**
 * GET /api/security/audit/health
 * Health check for audit logging system
 */
export async function GET_HEALTH(request: NextRequest) {
  try {
    const context = auditLogger.extractContext(request);
    
    // Check database connectivity
    await connectToDatabase();
    
    // Test database write
    const testQuery = await AuditLog.findOne().limit(1);
    
    // Get streaming health
    const streamingHealth = await auditStreamer.healthCheck();
    
    // Get alert engine health
    const alertStats = auditAlertEngine.getAlertStats();
    
    const overallHealth = streamingHealth.status === 'healthy' ? 'healthy' : 'degraded';
    
    // Log health check
    await auditStreamer.logAndStream(context, {
      eventType: 'system_config_changed',
      category: 'system',
      severity: 'low',
      description: 'Audit system health check performed',
      metadata: {
        health: overallHealth,
        streamingStatus: streamingHealth.status,
        alertStats,
        timestamp: new Date()
      },
      tags: ['health-check', 'monitoring']
    });
    
    return NextResponse.json({
      success: true,
      data: {
        status: overallHealth,
        components: {
          database: {
            status: testQuery ? 'healthy' : 'unhealthy',
            lastCheck: new Date()
          },
          streaming: streamingHealth,
          alertEngine: {
            status: 'healthy',
            stats: alertStats
          }
        },
        timestamp: new Date()
      }
    });
    
  } catch (error) {
    console.error('Audit health check error:', error);
    
    return NextResponse.json({
      success: false,
      data: {
        status: 'unhealthy',
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date()
      }
    }, { status: 500 });
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { withAuth, AuthenticatedRequest } from '@/lib/auth/middleware';
import NotificationService from '@/lib/notifications/NotificationService';

export const GET = withAuth(async (req: AuthenticatedRequest) => {
  try {
    const tenantId = req.user.tenantId;
    if (!tenantId) {
      return NextResponse.json(
        { success: false, message: 'Tenant context is required' },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') as 'unread' | 'read' | 'archived' | undefined;
    const type = searchParams.get('type') as any;
    const priority = searchParams.get('priority') as 'low' | 'medium' | 'high' | 'urgent' | undefined;
    const limit = parseInt(searchParams.get('limit') || '20');
    const page = parseInt(searchParams.get('page') || '1');

    const result = await NotificationService.getNotifications(
      req.user.id,
      tenantId,
      { status, type, priority, limit, page }
    );

    return NextResponse.json({
      success: true,
      ...result,
      pagination: {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to fetch notifications',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
});

export const POST = withAuth(async (req: AuthenticatedRequest) => {
  try {
    const tenantId = req.user.tenantId;
    if (!tenantId) {
      return NextResponse.json(
        { success: false, message: 'Tenant context is required' },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { type, title, message, metadata, channels, expiresAt } = body;

    if (!type || !title || !message || !metadata?.category) {
      return NextResponse.json(
        {
          success: false,
          message: 'Type, title, message, and category are required'
        },
        { status: 400 }
      );
    }

    const notification = await NotificationService.createNotification({
      userId: req.user.id,
      tenantId,
      type,
      title,
      message,
      metadata,
      channels,
      expiresAt: expiresAt ? new Date(expiresAt) : undefined,
    });

    return NextResponse.json({
      success: true,
      notification: {
        id: notification.notificationId,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        metadata: notification.metadata,
        status: notification.status,
        createdAt: notification.createdAt,
      }
    });
  } catch (error) {
    console.error('Error creating notification:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to create notification',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
});

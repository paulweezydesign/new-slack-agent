import { NextRequest, NextResponse } from 'next/server';
import { withAuth, AuthenticatedRequest } from '@/lib/auth/middleware';
import NotificationService from '@/lib/notifications/NotificationService';

export const PATCH = withAuth(async (req: AuthenticatedRequest, { params }: { params: { notificationId: string } }) => {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === 'mark_read') {
      const success = await NotificationService.markAsRead(params.notificationId, req.user.id);
      
      if (!success) {
        return NextResponse.json(
          {
            success: false,
            message: 'Notification not found or already read'
          },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        message: 'Notification marked as read'
      });
    }

    if (action === 'archive') {
      const success = await NotificationService.archiveNotification(params.notificationId, req.user.id);
      
      if (!success) {
        return NextResponse.json(
          {
            success: false,
            message: 'Notification not found'
          },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        message: 'Notification archived'
      });
    }

    return NextResponse.json(
      {
        success: false,
        message: 'Invalid action. Supported actions: mark_read, archive'
      },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error updating notification:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to update notification',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
});

export const DELETE = withAuth(async (req: AuthenticatedRequest, { params }: { params: { notificationId: string } }) => {
  try {
    const success = await NotificationService.deleteNotification(params.notificationId, req.user.id);
    
    if (!success) {
      return NextResponse.json(
        {
          success: false,
          message: 'Notification not found'
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Notification deleted'
    });
  } catch (error) {
    console.error('Error deleting notification:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to delete notification',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
});
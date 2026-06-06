import { NextRequest, NextResponse } from 'next/server';
import { withAuth, AuthenticatedRequest } from '@/lib/auth/middleware';
import NotificationService from '@/lib/notifications/NotificationService';

export const POST = withAuth(async (req: AuthenticatedRequest) => {
  try {
    const tenantId = req.user.tenantId;
    if (!tenantId) {
      return NextResponse.json(
        { success: false, message: 'Tenant context is required' },
        { status: 400 }
      );
    }

    const count = await NotificationService.markAllAsRead(req.user.id, tenantId);

    return NextResponse.json({
      success: true,
      message: `${count} notifications marked as read`,
      count
    });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to mark notifications as read',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
});

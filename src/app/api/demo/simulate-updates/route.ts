import { NextRequest, NextResponse } from 'next/server';
import { withAuth, AuthenticatedRequest } from '@/lib/auth/middleware';
import NotificationService from '@/lib/notifications/NotificationService';

export const POST = withAuth(async (req: AuthenticatedRequest) => {
  try {
    const user = req.user;
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { type = 'all' } = body;

    const results = [];
    const tenantId = user.tenantId ?? 'default';

    const socketIo = (globalThis as unknown as { io?: { to: (room: string) => { emit: (e: string, d: unknown) => void } } }).io;

    // Simulate project update
    if (type === 'all' || type === 'project') {
      const projectNotification = await NotificationService.notifyProjectUpdate(
        user.id,
        tenantId,
        'proj-demo-123',
        'E-commerce Platform v2.0',
        'phase_change'
      );
      results.push(projectNotification);

      // Emit real-time update via Socket.IO
      if (socketIo) {
        socketIo.to(`tenant:${tenantId}`).emit('project:updated', {
          projectId: 'proj-demo-123',
          action: 'update',
          updates: {
            currentPhase: 'integration-testing',
            progress: 75,
            status: 'in-progress',
            lastUpdated: new Date()
          },
          updatedBy: user.id,
          timestamp: new Date()
        });
      }
    }

    // Simulate task update
    if (type === 'all' || type === 'task') {
      const taskNotification = await NotificationService.notifyTaskUpdate(
        user.id,
        tenantId,
        'task-demo-456',
        'Implement user authentication system',
        'completed'
      );
      results.push(taskNotification);

      // Emit real-time update via Socket.IO
      if (socketIo) {
        socketIo.to(`tenant:${tenantId}`).emit('task:updated', {
          taskId: 'task-demo-456',
          action: 'update',
          updates: {
            status: 'completed',
            progress: 100,
            completedAt: new Date(),
            lastUpdated: new Date()
          },
          updatedBy: user.id,
          timestamp: new Date()
        });
      }
    }

    // Simulate agent status change
    if (type === 'all' || type === 'agent') {
      // Emit real-time update via Socket.IO
      if (socketIo) {
        socketIo.to(`tenant:${tenantId}`).emit('agent:status_changed', {
          agentId: 'agent-frontend-123',
          action: 'update',
          updates: {
            status: 'busy',
            currentTask: 'Working on component library',
            lastActivity: new Date()
          },
          timestamp: new Date()
        });
      }
    }

    // Simulate new message
    if (type === 'all' || type === 'message') {
      const messageNotification = await NotificationService.notifyNewMessage(
        user.id,
        tenantId,
        'conv-demo-789',
        'Project Manager Bot',
        'The latest sprint review has been completed. Please check the updated requirements.'
      );
      results.push(messageNotification);

      // Emit real-time message via Socket.IO
      if (socketIo) {
        socketIo.to(`user:${user.id}`).emit('chat:message_received', {
          id: `msg_${Date.now()}`,
          conversationId: 'conv-demo-789',
          senderId: 'agent-pm-bot',
          senderType: 'agent',
          content: 'The latest sprint review has been completed. Please check the updated requirements.',
          timestamp: new Date(),
          messageType: 'text',
          tenantId
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: `Simulated ${type} updates successfully`,
      simulatedUpdates: results.length,
      results: results.map(r => ({
        id: r.notificationId,
        type: r.type,
        title: r.title
      }))
    });
  } catch (error) {
    console.error('Error simulating updates:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to simulate updates',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
});
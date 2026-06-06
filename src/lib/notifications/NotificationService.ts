// @ts-nocheck
import { Notification, INotification } from '@/lib/models/Notification';
import connectToDatabase from '@/lib/mongodb';

export interface CreateNotificationData {
  userId: string;
  tenantId: string;
  type: INotification['type'];
  title: string;
  message: string;
  metadata: {
    relatedId?: string;
    relatedType?: INotification['metadata']['relatedType'];
    actionUrl?: string;
    priority?: INotification['metadata']['priority'];
    category: string;
  };
  channels?: Array<{
    type: 'in_app' | 'email' | 'push' | 'sms';
  }>;
  expiresAt?: Date;
}

export interface NotificationPreferences {
  userId: string;
  tenantId: string;
  channels: {
    in_app: boolean;
    email: boolean;
    push: boolean;
    sms: boolean;
  };
  categories: Record<string, {
    enabled: boolean;
    channels: Array<'in_app' | 'email' | 'push' | 'sms'>;
  }>;
  quietHours: {
    enabled: boolean;
    start: string; // HH:mm format
    end: string;   // HH:mm format
    timezone: string;
  };
}

class NotificationService {
  private static instance: NotificationService;
  private socketIO: any = null;

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  public setSocketIO(io: any) {
    this.socketIO = io;
  }

  async createNotification(data: CreateNotificationData): Promise<INotification> {
    await connectToDatabase();

    const notificationId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Default channels if not specified
    const defaultChannels = data.channels || [{ type: 'in_app' as const }];
    
    const notification = await Notification.create({
      notificationId,
      tenantId: data.tenantId,
      userId: data.userId,
      type: data.type,
      title: data.title,
      message: data.message,
      metadata: {
        ...data.metadata,
        priority: data.metadata.priority || 'medium',
      },
      channels: defaultChannels.map(channel => ({
        type: channel.type,
        sent: false,
      })),
      status: 'unread',
      expiresAt: data.expiresAt,
    });

    // Send real-time notification via Socket.IO
    if (this.socketIO) {
      this.socketIO.to(`user:${data.userId}`).emit('notification:new', {
        id: notification.notificationId,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        metadata: notification.metadata,
        createdAt: notification.createdAt,
      });
    }

    // Process notification channels
    await this.processNotificationChannels(notification);

    return notification;
  }

  async getNotifications(
    userId: string, 
    tenantId: string, 
    options: {
      status?: 'unread' | 'read' | 'archived';
      type?: INotification['type'];
      priority?: INotification['metadata']['priority'];
      limit?: number;
      page?: number;
    } = {}
  ): Promise<{ notifications: INotification[]; total: number; unreadCount: number }> {
    await connectToDatabase();

    const { status, type, priority, limit = 20, page = 1 } = options;
    
    const query: any = {
      userId,
      tenantId,
    };

    if (status) query.status = status;
    if (type) query.type = type;
    if (priority) query['metadata.priority'] = priority;

    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip((page - 1) * limit)
      .lean();

    const total = await Notification.countDocuments(query);
    const unreadCount = await Notification.countDocuments({
      userId,
      tenantId,
      status: 'unread',
    });

    return { notifications, total, unreadCount };
  }

  async markAsRead(notificationId: string, userId: string): Promise<boolean> {
    await connectToDatabase();

    const result = await Notification.updateOne(
      { notificationId, userId, status: 'unread' },
      {
        status: 'read',
        readAt: new Date(),
      }
    );

    if (result.modifiedCount > 0 && this.socketIO) {
      this.socketIO.to(`user:${userId}`).emit('notification:marked_read', {
        notificationId,
        readAt: new Date(),
      });
    }

    return result.modifiedCount > 0;
  }

  async markAllAsRead(userId: string, tenantId: string): Promise<number> {
    await connectToDatabase();

    const result = await Notification.updateMany(
      { userId, tenantId, status: 'unread' },
      {
        status: 'read',
        readAt: new Date(),
      }
    );

    if (result.modifiedCount > 0 && this.socketIO) {
      this.socketIO.to(`user:${userId}`).emit('notification:all_marked_read', {
        count: result.modifiedCount,
        readAt: new Date(),
      });
    }

    return result.modifiedCount;
  }

  async archiveNotification(notificationId: string, userId: string): Promise<boolean> {
    await connectToDatabase();

    const result = await Notification.updateOne(
      { notificationId, userId },
      { status: 'archived' }
    );

    return result.modifiedCount > 0;
  }

  async deleteNotification(notificationId: string, userId: string): Promise<boolean> {
    await connectToDatabase();

    const result = await Notification.deleteOne({
      notificationId,
      userId,
    });

    return result.deletedCount > 0;
  }

  // Helper methods for common notification types
  async notifyTaskUpdate(
    userId: string,
    tenantId: string,
    taskId: string,
    taskTitle: string,
    updateType: 'created' | 'updated' | 'completed' | 'assigned'
  ): Promise<INotification> {
    const titles = {
      created: `New task created: ${taskTitle}`,
      updated: `Task updated: ${taskTitle}`,
      completed: `Task completed: ${taskTitle}`,
      assigned: `Task assigned to you: ${taskTitle}`,
    };

    const messages = {
      created: `A new task "${taskTitle}" has been created and requires attention.`,
      updated: `The task "${taskTitle}" has been updated with new information.`,
      completed: `The task "${taskTitle}" has been completed successfully.`,
      assigned: `You have been assigned to work on the task "${taskTitle}".`,
    };

    return this.createNotification({
      userId,
      tenantId,
      type: 'task_update',
      title: titles[updateType],
      message: messages[updateType],
      metadata: {
        relatedId: taskId,
        relatedType: 'task',
        actionUrl: `/dashboard/tasks/${taskId}`,
        priority: updateType === 'assigned' ? 'high' : 'medium',
        category: 'task_management',
      },
      channels: [{ type: 'in_app' }],
    });
  }

  async notifyProjectUpdate(
    userId: string,
    tenantId: string,
    projectId: string,
    projectName: string,
    updateType: 'created' | 'phase_change' | 'completed' | 'delayed'
  ): Promise<INotification> {
    const titles = {
      created: `New project started: ${projectName}`,
      phase_change: `Project phase updated: ${projectName}`,
      completed: `Project completed: ${projectName}`,
      delayed: `Project delayed: ${projectName}`,
    };

    const messages = {
      created: `The project "${projectName}" has been initiated and is ready to begin.`,
      phase_change: `The project "${projectName}" has moved to a new development phase.`,
      completed: `The project "${projectName}" has been completed successfully.`,
      delayed: `The project "${projectName}" timeline has been adjusted due to delays.`,
    };

    return this.createNotification({
      userId,
      tenantId,
      type: 'project_update',
      title: titles[updateType],
      message: messages[updateType],
      metadata: {
        relatedId: projectId,
        relatedType: 'project',
        actionUrl: `/dashboard/projects/${projectId}`,
        priority: updateType === 'delayed' ? 'high' : 'medium',
        category: 'project_management',
      },
      channels: [{ type: 'in_app' }],
    });
  }

  async notifyNewMessage(
    userId: string,
    tenantId: string,
    conversationId: string,
    senderName: string,
    messagePreview: string
  ): Promise<INotification> {
    return this.createNotification({
      userId,
      tenantId,
      type: 'message',
      title: `New message from ${senderName}`,
      message: messagePreview.length > 100 ? `${messagePreview.substring(0, 100)}...` : messagePreview,
      metadata: {
        relatedId: conversationId,
        relatedType: 'conversation',
        actionUrl: `/dashboard/messages/${conversationId}`,
        priority: 'medium',
        category: 'communication',
      },
      channels: [{ type: 'in_app' }],
    });
  }

  private async processNotificationChannels(notification: INotification): Promise<void> {
    // This would integrate with external services for email, push, SMS
    // For now, we'll just mark in-app notifications as sent
    
    const channelUpdates = notification.channels.map(channel => ({
      ...channel,
      sent: channel.type === 'in_app',
      sentAt: channel.type === 'in_app' ? new Date() : undefined,
    }));

    await Notification.updateOne(
      { _id: notification._id },
      { channels: channelUpdates }
    );
  }

  // Cleanup expired notifications
  async cleanupExpiredNotifications(): Promise<number> {
    await connectToDatabase();
    
    const result = await Notification.deleteMany({
      expiresAt: { $lt: new Date() }
    });

    return result.deletedCount;
  }
}

export default NotificationService.getInstance();

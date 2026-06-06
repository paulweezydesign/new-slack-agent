import mongoose, { Schema, Document } from 'mongoose';

export interface INotification extends Document {
  _id: mongoose.Types.ObjectId;
  notificationId: string;
  tenantId: string;
  userId: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'task_update' | 'project_update' | 'message' | 'system';
  title: string;
  message: string;
  metadata: {
    relatedId?: string; // project, task, or conversation ID
    relatedType?: 'project' | 'task' | 'conversation' | 'agent' | 'system';
    actionUrl?: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    category: string;
  };
  channels: Array<{
    type: 'in_app' | 'email' | 'push' | 'sms';
    sent: boolean;
    sentAt?: Date;
    error?: string;
  }>;
  status: 'unread' | 'read' | 'archived';
  readAt?: Date;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>({
  notificationId: {
    type: String,
    required: true,
  },
  tenantId: {
    type: String,
    required: true,
  },
  userId: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ['info', 'success', 'warning', 'error', 'task_update', 'project_update', 'message', 'system'],
    required: true,
  },
  title: {
    type: String,
    required: true,
    maxlength: 200,
  },
  message: {
    type: String,
    required: true,
    maxlength: 1000,
  },
  metadata: {
    relatedId: {
      type: String,
      sparse: true,
    },
    relatedType: {
      type: String,
      enum: ['project', 'task', 'conversation', 'agent', 'system'],
      sparse: true,
    },
    actionUrl: {
      type: String,
      sparse: true,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    category: {
      type: String,
      required: true,
    },
  },
  channels: [{
    type: {
      type: String,
      enum: ['in_app', 'email', 'push', 'sms'],
      required: true,
    },
    sent: {
      type: Boolean,
      default: false,
    },
    sentAt: {
      type: Date,
      sparse: true,
    },
    error: {
      type: String,
      sparse: true,
    },
  }],
  status: {
    type: String,
    enum: ['unread', 'read', 'archived'],
    default: 'unread',
  },
  readAt: {
    type: Date,
    sparse: true,
  },
  expiresAt: {
    type: Date,
    sparse: true,
  },
}, {
  timestamps: true,
  collection: 'notifications',
});

// Compound indexes for efficient queries
NotificationSchema.index({ tenantId: 1, userId: 1, status: 1, createdAt: -1 });
NotificationSchema.index({ tenantId: 1, userId: 1, 'metadata.priority': 1, createdAt: -1 });
NotificationSchema.index({ tenantId: 1, 'metadata.relatedId': 1, 'metadata.relatedType': 1 });
NotificationSchema.index({ notificationId: 1 }, { unique: true });
NotificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Text search index
NotificationSchema.index({ title: 'text', message: 'text' });

export const Notification =
  (mongoose.models.Notification as mongoose.Model<INotification>) ||
  mongoose.model<INotification>('Notification', NotificationSchema);

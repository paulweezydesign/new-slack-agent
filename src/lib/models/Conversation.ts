import mongoose, { Schema, Document } from 'mongoose';

export interface IConversation extends Document {
  _id: mongoose.Types.ObjectId;
  conversationId: string;
  tenantId: string;
  projectId?: string;
  taskId?: string;
  participants: Array<{
    id: string;
    type: 'agent' | 'user';
    name: string;
    role?: string;
  }>;
  messages: Array<{
    id: string;
    senderId: string;
    senderType: 'agent' | 'user';
    content: string;
    timestamp: Date;
    messageType: 'text' | 'file' | 'system' | 'task_update' | 'status_change';
    metadata?: Record<string, any>;
    attachments?: Array<{
      id: string;
      name: string;
      url: string;
      type: string;
    }>;
  }>;
  metadata: {
    topic?: string;
    priority: 'low' | 'medium' | 'high';
    status: 'active' | 'archived' | 'closed';
    lastActivity: Date;
    totalMessages: number;
  };
}

const ConversationSchema = new Schema<IConversation>({
  conversationId: {
    type: String,
    required: true,
    unique: true,
  },
  tenantId: {
    type: String,
    required: true,
  },
  projectId: {
    type: String,
    sparse: true,
  },
  taskId: {
    type: String,
    sparse: true,
  },
  participants: [{
    id: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['agent', 'user'],
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      sparse: true,
    },
  }],
  messages: [{
    id: {
      type: String,
      required: true,
    },
    senderId: {
      type: String,
      required: true,
    },
    senderType: {
      type: String,
      enum: ['agent', 'user'],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    messageType: {
      type: String,
      enum: ['text', 'file', 'system', 'task_update', 'status_change'],
      default: 'text',
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
    attachments: [{
      id: {
        type: String,
        required: true,
      },
      name: {
        type: String,
        required: true,
      },
      url: {
        type: String,
        required: true,
      },
      type: {
        type: String,
        required: true,
      },
    }],
  }],
  metadata: {
    topic: {
      type: String,
      sparse: true,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['active', 'archived', 'closed'],
      default: 'active',
    },
    lastActivity: {
      type: Date,
      default: Date.now,
    },
    totalMessages: {
      type: Number,
      default: 0,
    },
  },
}, {
  timestamps: true,
  collection: 'conversations',
});

// Compound indexes for multi-tenant queries
ConversationSchema.index({ tenantId: 1, participants: 1, 'metadata.lastActivity': -1 });
ConversationSchema.index({ tenantId: 1, projectId: 1, 'metadata.lastActivity': -1 });
ConversationSchema.index({ tenantId: 1, 'metadata.status': 1 });
// {conversationId:1} is already created by `unique: true` on the field above.

// Text search index for message content
ConversationSchema.index({ 'messages.content': 'text' });

export const Conversation: mongoose.Model<IConversation> =
  (mongoose.models.Conversation as mongoose.Model<IConversation>) ||
  mongoose.model<IConversation>('Conversation', ConversationSchema);

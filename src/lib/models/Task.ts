import mongoose, { Schema, Document } from 'mongoose';

export interface ITask extends Document {
  _id: mongoose.Types.ObjectId;
  taskId: string;
  tenantId: string;
  projectId: string;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'review' | 'completed' | 'cancelled' | 'blocked';
  priority: 'low' | 'medium' | 'high' | 'critical';
  assignedAgent?: string;
  dependencies: string[];
  tags: string[];
  estimatedHours?: number;
  actualHours?: number;
  dueDate?: Date;
  completedAt?: Date;
  requirements: Array<{
    id: string;
    description: string;
    completed: boolean;
  }>;
  comments: Array<{
    id: string;
    author: 'agent' | 'user';
    authorId: string;
    content: string;
    timestamp: Date;
  }>;
  attachments: Array<{
    id: string;
    name: string;
    url: string;
    type: string;
    uploadedAt: Date;
  }>;
}

const TaskSchema = new Schema<ITask>({
  taskId: {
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
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'review', 'completed', 'cancelled', 'blocked'],
    default: 'pending',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  },
  assignedAgent: {
    type: String,
    sparse: true,
  },
  dependencies: {
    type: [String],
    default: [],
  },
  tags: {
    type: [String],
    default: [],
  },
  estimatedHours: {
    type: Number,
    sparse: true,
  },
  actualHours: {
    type: Number,
    sparse: true,
  },
  dueDate: {
    type: Date,
    sparse: true,
  },
  completedAt: {
    type: Date,
    sparse: true,
  },
  requirements: [{
    id: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    completed: {
      type: Boolean,
      default: false,
    },
  }],
  comments: [{
    id: {
      type: String,
      required: true,
    },
    author: {
      type: String,
      enum: ['agent', 'user'],
      required: true,
    },
    authorId: {
      type: String,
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
  }],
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
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  }],
}, {
  timestamps: true,
  collection: 'tasks',
});

// Compound indexes for multi-tenant queries
TaskSchema.index({ tenantId: 1, projectId: 1, status: 1 });
TaskSchema.index({ tenantId: 1, assignedAgent: 1, status: 1 });
TaskSchema.index({ tenantId: 1, priority: 1, dueDate: 1 });
// {taskId:1} is already created by `unique: true` on the field above.

export const Task =
  (mongoose.models.Task as mongoose.Model<ITask>) ||
  mongoose.model<ITask>('Task', TaskSchema);

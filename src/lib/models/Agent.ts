import mongoose, { Schema, Document } from 'mongoose';

export interface IAgent extends Document {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  agentId: string;
  tenantId: string;
  name: string;
  type: 'project-manager' | 'frontend' | 'backend' | 'designer' | 'qa' | 'research' | 'social' | 'coordinator';
  status: 'active' | 'idle' | 'processing' | 'error' | 'offline' | 'ready' | 'working' | 'initializing';
  capabilities: string[];
  configuration: {
    maxConcurrentTasks: number;
    timeoutMinutes: number;
    retryPolicy: {
      maxRetries: number;
      backoffMs: number;
    };
  };
  metadata: {
    version: string;
    lastUpdated: Date;
    createdAt: Date;
    performanceMetrics: {
      tasksCompleted: number;
      averageExecutionTime: number;
      successRate: number;
    };
    projectId?: string;
    teamRole?: string;
  };
}

const AgentSchema = new Schema<IAgent>({
  agentId: {
    type: String,
    required: true,
  },
  tenantId: {
    type: String,
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ['project-manager', 'frontend', 'backend', 'designer', 'qa', 'research', 'social', 'coordinator'],
    required: true,
  },
  status: {
    type: String,
    enum: ['active', 'idle', 'processing', 'error', 'offline', 'ready', 'working', 'initializing'],
    default: 'idle',
  },
  capabilities: {
    type: [String],
    required: true,
  },
  configuration: {
    maxConcurrentTasks: {
      type: Number,
      default: 5,
    },
    timeoutMinutes: {
      type: Number,
      default: 30,
    },
    retryPolicy: {
      maxRetries: {
        type: Number,
        default: 3,
      },
      backoffMs: {
        type: Number,
        default: 1000,
      },
    },
  },
  metadata: {
    version: {
      type: String,
      default: '1.0.0',
    },
    lastUpdated: {
      type: Date,
      default: Date.now,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    performanceMetrics: {
      tasksCompleted: {
        type: Number,
        default: 0,
      },
      averageExecutionTime: {
        type: Number,
        default: 0,
      },
      successRate: {
        type: Number,
        default: 1.0,
      },
    },
    projectId: {
      type: String,
      sparse: true,
    },
    teamRole: {
      type: String,
      sparse: true,
    },
  },
}, {
  timestamps: true,
  collection: 'agents',
});

// Compound indexes for multi-tenant queries (ESR pattern: Equality, Sort, Range)
AgentSchema.index({ tenantId: 1, status: 1, 'metadata.lastUpdated': -1 });
AgentSchema.index({ tenantId: 1, type: 1 });
AgentSchema.index({ tenantId: 1, 'metadata.projectId': 1 });
AgentSchema.index({ agentId: 1 }, { unique: true });

export const Agent =
  (mongoose.models.Agent as mongoose.Model<IAgent>) ||
  mongoose.model<IAgent>('Agent', AgentSchema);

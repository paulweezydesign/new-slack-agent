import mongoose, { Schema, Document } from 'mongoose';

export interface IAgentState extends Document {
  _id: mongoose.Types.ObjectId;
  agentId: string;
  tenantId: string;
  currentState: {
    status: 'idle' | 'processing' | 'error' | 'offline';
    currentTask?: mongoose.Types.ObjectId;
    memoryUsage: number;
    cpuUsage: number;
    lastHeartbeat: Date;
  };
  stateHistory: Array<{
    timestamp: Date;
    state: string;
    duration: number;
    metadata?: Record<string, any>;
  }>;
  checkpoints: Array<{
    checkpointId: string;
    timestamp: Date;
    snapshot: Record<string, any>;
    version: number;
  }>;
}

const AgentStateSchema = new Schema<IAgentState>({
  agentId: {
    type: String,
    required: true,
  },
  tenantId: {
    type: String,
    required: true,
  },
  currentState: {
    status: {
      type: String,
      enum: ['idle', 'processing', 'error', 'offline'],
      default: 'idle',
    },
    currentTask: {
      type: Schema.Types.ObjectId,
      ref: 'Task',
      sparse: true,
    },
    memoryUsage: {
      type: Number,
      default: 0,
    },
    cpuUsage: {
      type: Number,
      default: 0,
    },
    lastHeartbeat: {
      type: Date,
      default: Date.now,
    },
  },
  stateHistory: [{
    timestamp: {
      type: Date,
      default: Date.now,
    },
    state: {
      type: String,
      required: true,
    },
    duration: {
      type: Number,
      required: true,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  }],
  checkpoints: [{
    checkpointId: {
      type: String,
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    snapshot: {
      type: Schema.Types.Mixed,
      required: true,
    },
    version: {
      type: Number,
      required: true,
    },
  }],
}, {
  timestamps: true,
  collection: 'agent_states',
});

// Compound indexes for efficient multi-tenant queries
AgentStateSchema.index({ tenantId: 1, agentId: 1, 'currentState.lastHeartbeat': -1 });
AgentStateSchema.index({ tenantId: 1, 'currentState.status': 1 });
AgentStateSchema.index({ agentId: 1, 'currentState.lastHeartbeat': -1 });

// TTL index to automatically clean up old state history (optional)
AgentStateSchema.index({ 'stateHistory.timestamp': 1 }, { expireAfterSeconds: 2592000 }); // 30 days

export const AgentState =
  (mongoose.models.AgentState as mongoose.Model<IAgentState>) ||
  mongoose.model<IAgentState>('AgentState', AgentStateSchema);

import mongoose, { Schema, Document } from 'mongoose';

export interface ITaskExecution {
  executionId: string;
  startedAt: Date;
  completedAt?: Date;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'retrying' | 'cancelled';
  assignedAgentId?: string;
  workflowSteps: Array<{
    stepId: string;
    name: string;
    status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
    startedAt?: Date;
    completedAt?: Date;
    input?: any;
    output?: any;
    error?: string;
    metadata?: Record<string, any>;
  }>;
  retryCount: number;
  maxRetries: number;
  lastError?: string;
  progress: number; // 0-100
  estimatedTimeRemaining?: number; // in milliseconds
  actualDuration?: number; // in milliseconds
  metadata: Record<string, any>;
}

export interface ITaskResult {
  resultId: string;
  taskId: string;
  executionId: string;
  status: 'success' | 'failure' | 'partial';
  output: any;
  artifacts: Array<{
    type: string;
    name: string;
    path: string;
    size: number;
    checksum?: string;
    metadata?: Record<string, any>;
  }>;
  metrics: {
    executionTime: number;
    resourceUsage: {
      cpu: number;
      memory: number;
      network?: number;
    };
    qualityScore?: number;
    customMetrics?: Record<string, number>;
  };
  logs: Array<{
    timestamp: Date;
    level: 'debug' | 'info' | 'warn' | 'error';
    message: string;
    source: string;
    context?: Record<string, any>;
  }>;
  createdAt: Date;
}

export interface ITaskQueue extends Document {
  _id: mongoose.Types.ObjectId;
  queueId: string;
  tenantId: string;
  projectId: string;
  name: string;
  description?: string;
  
  // Task Information
  taskId: string;
  taskType: string;
  workflowDefinitionId?: string;
  
  // Priority and Scheduling
  priority: 'low' | 'medium' | 'high' | 'critical' | 'urgent';
  scheduledAt?: Date;
  deadline?: Date;
  
  // Dependencies and Chaining
  dependencies: string[]; // Other taskIds that must complete first
  dependents: string[]; // TaskIds that depend on this task
  parentTaskId?: string;
  childTaskIds: string[];
  
  // Input/Output Configuration
  input: any;
  inputSchema?: any;
  outputSchema?: any;
  
  // Execution Configuration
  timeout: number; // in milliseconds
  retryPolicy: {
    maxRetries: number;
    backoffStrategy: 'fixed' | 'exponential' | 'linear';
    baseDelay: number; // in milliseconds
    maxDelay: number; // in milliseconds
    retryableErrors: string[];
  };
  
  // Resource Requirements
  resourceRequirements: {
    agentCapabilities: string[];
    minimumAgentRating?: number;
    excludeAgents?: string[];
    preferredAgents?: string[];
    resourceLimits: {
      maxMemory?: number;
      maxCpu?: number;
      maxDuration?: number;
    };
  };
  
  // Execution History
  executions: ITaskExecution[];
  currentExecution?: ITaskExecution;
  
  // Results
  results: ITaskResult[];
  latestResult?: ITaskResult;
  
  // Status Tracking
  queueStatus: 'pending' | 'assigned' | 'running' | 'completed' | 'failed' | 'cancelled' | 'blocked';
  queuedAt: Date;
  assignedAt?: Date;
  startedAt?: Date;
  completedAt?: Date;
  
  // Monitoring
  progressReports: Array<{
    timestamp: Date;
    percentage: number;
    message: string;
    details?: Record<string, any>;
  }>;
  
  // Notifications
  notifications: {
    onStart: boolean;
    onProgress: boolean;
    onCompletion: boolean;
    onFailure: boolean;
    webhookUrls: string[];
    emailRecipients: string[];
  };
  
  // Metadata
  tags: string[];
  category?: string;
  source: 'user' | 'system' | 'workflow' | 'api';
  metadata: Record<string, any>;
}

const TaskExecutionSchema = new Schema<ITaskExecution>({
  executionId: { type: String, required: true },
  startedAt: { type: Date, required: true },
  completedAt: { type: Date },
  status: {
    type: String,
    enum: ['queued', 'running', 'completed', 'failed', 'retrying', 'cancelled'],
    default: 'queued'
  },
  assignedAgentId: { type: String },
  workflowSteps: [{
    stepId: { type: String, required: true },
    name: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'running', 'completed', 'failed', 'skipped'],
      default: 'pending'
    },
    startedAt: { type: Date },
    completedAt: { type: Date },
    input: { type: Schema.Types.Mixed },
    output: { type: Schema.Types.Mixed },
    error: { type: String },
    metadata: { type: Schema.Types.Mixed, default: {} }
  }],
  retryCount: { type: Number, default: 0 },
  maxRetries: { type: Number, default: 3 },
  lastError: { type: String },
  progress: { type: Number, default: 0, min: 0, max: 100 },
  estimatedTimeRemaining: { type: Number },
  actualDuration: { type: Number },
  metadata: { type: Schema.Types.Mixed, default: {} }
});

const TaskResultSchema = new Schema<ITaskResult>({
  resultId: { type: String, required: true, unique: true },
  taskId: { type: String, required: true },
  executionId: { type: String, required: true },
  status: {
    type: String,
    enum: ['success', 'failure', 'partial'],
    required: true
  },
  output: { type: Schema.Types.Mixed },
  artifacts: [{
    type: { type: String, required: true },
    name: { type: String, required: true },
    path: { type: String, required: true },
    size: { type: Number, required: true },
    checksum: { type: String },
    metadata: { type: Schema.Types.Mixed, default: {} }
  }],
  metrics: {
    executionTime: { type: Number, required: true },
    resourceUsage: {
      cpu: { type: Number, required: true },
      memory: { type: Number, required: true },
      network: { type: Number }
    },
    qualityScore: { type: Number },
    customMetrics: { type: Schema.Types.Mixed, default: {} }
  },
  logs: [{
    timestamp: { type: Date, required: true },
    level: {
      type: String,
      enum: ['debug', 'info', 'warn', 'error'],
      required: true
    },
    message: { type: String, required: true },
    source: { type: String, required: true },
    context: { type: Schema.Types.Mixed, default: {} }
  }],
  createdAt: { type: Date, default: Date.now }
});

const TaskQueueSchema = new Schema<ITaskQueue>({
  queueId: {
    type: String,
    required: true,
    unique: true
  },
  tenantId: {
    type: String,
    required: true
  },
  projectId: {
    type: String,
    required: true
  },
  name: {
    type: String,
    required: true
  },
  description: { type: String },
  
  // Task Information
  taskId: {
    type: String,
    required: true
  },
  taskType: {
    type: String,
    required: true
  },
  workflowDefinitionId: { type: String },
  
  // Priority and Scheduling
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical', 'urgent'],
    default: 'medium'
  },
  scheduledAt: { type: Date },
  deadline: { type: Date },
  
  // Dependencies and Chaining
  dependencies: {
    type: [String],
    default: []
  },
  dependents: {
    type: [String],
    default: []
  },
  parentTaskId: { type: String },
  childTaskIds: {
    type: [String],
    default: []
  },
  
  // Input/Output Configuration
  input: { type: Schema.Types.Mixed },
  inputSchema: { type: Schema.Types.Mixed },
  outputSchema: { type: Schema.Types.Mixed },
  
  // Execution Configuration
  timeout: {
    type: Number,
    default: 300000 // 5 minutes
  },
  retryPolicy: {
    maxRetries: { type: Number, default: 3 },
    backoffStrategy: {
      type: String,
      enum: ['fixed', 'exponential', 'linear'],
      default: 'exponential'
    },
    baseDelay: { type: Number, default: 1000 },
    maxDelay: { type: Number, default: 30000 },
    retryableErrors: { type: [String], default: [] }
  },
  
  // Resource Requirements
  resourceRequirements: {
    agentCapabilities: { type: [String], default: [] },
    minimumAgentRating: { type: Number },
    excludeAgents: { type: [String], default: [] },
    preferredAgents: { type: [String], default: [] },
    resourceLimits: {
      maxMemory: { type: Number },
      maxCpu: { type: Number },
      maxDuration: { type: Number }
    }
  },
  
  // Execution History
  executions: {
    type: [TaskExecutionSchema],
    default: []
  },
  currentExecution: TaskExecutionSchema,
  
  // Results
  results: {
    type: [TaskResultSchema],
    default: []
  },
  latestResult: TaskResultSchema,
  
  // Status Tracking
  queueStatus: {
    type: String,
    enum: ['pending', 'assigned', 'running', 'completed', 'failed', 'cancelled', 'blocked'],
    default: 'pending'
  },
  queuedAt: {
    type: Date,
    default: Date.now
  },
  assignedAt: { type: Date },
  startedAt: { type: Date },
  completedAt: { type: Date },
  
  // Monitoring
  progressReports: [{
    timestamp: { type: Date, required: true },
    percentage: { type: Number, required: true, min: 0, max: 100 },
    message: { type: String, required: true },
    details: { type: Schema.Types.Mixed, default: {} }
  }],
  
  // Notifications
  notifications: {
    onStart: { type: Boolean, default: false },
    onProgress: { type: Boolean, default: false },
    onCompletion: { type: Boolean, default: true },
    onFailure: { type: Boolean, default: true },
    webhookUrls: { type: [String], default: [] },
    emailRecipients: { type: [String], default: [] }
  },
  
  // Metadata
  tags: { type: [String], default: [] },
  category: { type: String },
  source: {
    type: String,
    enum: ['user', 'system', 'workflow', 'api'],
    default: 'user'
  },
  metadata: { type: Schema.Types.Mixed, default: {} }
}, {
  timestamps: true,
  collection: 'task_queue'
});

// Indexes for efficient querying
TaskQueueSchema.index({ tenantId: 1, queueStatus: 1, priority: 1, queuedAt: 1 });
TaskQueueSchema.index({ tenantId: 1, projectId: 1, queueStatus: 1 });
TaskQueueSchema.index({ queueId: 1 });
TaskQueueSchema.index({ taskId: 1 });
TaskQueueSchema.index({ dependencies: 1 });
TaskQueueSchema.index({ 'resourceRequirements.agentCapabilities': 1 });
TaskQueueSchema.index({ scheduledAt: 1, queueStatus: 1 });
TaskQueueSchema.index({ deadline: 1, queueStatus: 1 });

// Compound index for efficient assignment queries
TaskQueueSchema.index({
  tenantId: 1,
  queueStatus: 1,
  'resourceRequirements.agentCapabilities': 1,
  priority: 1,
  queuedAt: 1
});

export const TaskQueue =
  (mongoose.models.TaskQueue as mongoose.Model<ITaskQueue>) ||
  mongoose.model<ITaskQueue>('TaskQueue', TaskQueueSchema);
export const TaskResult =
  (mongoose.models.TaskResult as mongoose.Model<ITaskResult>) ||
  mongoose.model<ITaskResult>('TaskResult', TaskResultSchema);

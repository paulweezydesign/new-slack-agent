import mongoose, { Schema, Document } from 'mongoose';
import type { 
  ProjectWorkflow, 
  WorkflowPhase, 
  WorkflowStatus, 
  WorkflowTask, 
  WorkflowMetrics 
} from '@/lib/workflow/types';

/**
 * Workflow Database Model
 * 
 * Provides MongoDB persistence for workflow data including phases, tasks, and metrics
 */

export interface IWorkflow extends Document {
  _id: mongoose.Types.ObjectId;
  id: string;
  projectId: string;
  tenantId: string;
  name: string;
  description: string;
  currentPhase: WorkflowPhase;
  status: WorkflowStatus;
  phases: Array<{
    id: string;
    name: string;
    displayName: string;
    description: string;
    status: WorkflowStatus;
    order: number;
    estimatedDuration: number;
    dependencies: string[];
    tasks: WorkflowTask[];
  }>;
  tasks: WorkflowTask[];
  teamConfiguration: {
    projectManager?: string;
    agents: Array<{
      type: string;
      agentId: string;
    }>;
  };
  timeline: {
    startDate: Date;
    estimatedEndDate: Date;
    actualEndDate?: Date;
  };
  metadata: {
    createdBy: string;
    createdAt: Date;
    updatedAt: Date;
    version: number;
  };
  metrics?: WorkflowMetrics;
}

const WorkflowTaskSchema = new Schema({
  id: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  phase: { 
    type: String, 
    enum: ['research-discovery', 'design', 'development', 'integration-testing', 'launch'],
    required: true 
  },
  assignedAgentId: { type: String },
  agentType: { type: String },
  priority: { 
    type: String, 
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium' 
  },
  estimatedHours: { type: Number },
  dependencies: [{ type: String }],
  status: { 
    type: String, 
    enum: ['pending', 'in-progress', 'completed', 'failed', 'cancelled', 'rolling-back'],
    default: 'pending' 
  },
  createdAt: { type: Date, default: Date.now },
  startedAt: { type: Date },
  completedAt: { type: Date },
  dueDate: { type: Date },
  result: { type: Schema.Types.Mixed },
  error: { type: String },
  retryCount: { type: Number, default: 0 },
  maxRetries: { type: Number, default: 3 }
});

const WorkflowPhaseSchema = new Schema({
  id: { type: String, required: true },
  name: { 
    type: String, 
    enum: ['research-discovery', 'design', 'development', 'integration-testing', 'launch'],
    required: true 
  },
  displayName: { type: String, required: true },
  description: { type: String, required: true },
  status: { 
    type: String, 
    enum: ['pending', 'in-progress', 'completed', 'failed', 'cancelled', 'rolling-back'],
    default: 'pending' 
  },
  order: { type: Number, required: true },
  estimatedDuration: { type: Number, required: true },
  dependencies: [{ type: String }],
  tasks: [WorkflowTaskSchema]
});

const WorkflowSchema = new Schema<IWorkflow>({
  id: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  projectId: {
    type: String,
    required: true,
    index: true
  },
  tenantId: {
    type: String,
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    maxlength: 200
  },
  description: {
    type: String,
    required: true,
    maxlength: 1000
  },
  currentPhase: {
    type: String,
    enum: ['research-discovery', 'design', 'development', 'integration-testing', 'launch'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'completed', 'failed', 'cancelled', 'rolling-back'],
    default: 'pending'
  },
  phases: [WorkflowPhaseSchema],
  tasks: [WorkflowTaskSchema],
  teamConfiguration: {
    projectManager: { type: String },
    agents: [{
      type: { type: String, required: true },
      agentId: { type: String, required: true }
    }]
  },
  timeline: {
    startDate: { type: Date, required: true },
    estimatedEndDate: { type: Date, required: true },
    actualEndDate: { type: Date }
  },
  metadata: {
    createdBy: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
    version: { type: Number, default: 1 }
  },
  metrics: {
    workflowId: { type: String },
    projectId: { type: String },
    tenantId: { type: String },
    totalTasks: { type: Number, default: 0 },
    completedTasks: { type: Number, default: 0 },
    failedTasks: { type: Number, default: 0 },
    averageTaskDuration: { type: Number, default: 0 },
    currentPhaseProgress: { type: Number, default: 0 },
    overallProgress: { type: Number, default: 0 },
    estimatedCompletion: { type: Date },
    isOnTrack: { type: Boolean, default: true },
    blockedTasks: { type: Number, default: 0 },
    activeAgents: { type: Number, default: 0 }
  }
}, {
  timestamps: true,
  collection: 'workflows'
});

// Indexes for optimized queries
WorkflowSchema.index({ tenantId: 1, status: 1, 'timeline.startDate': -1 });
WorkflowSchema.index({ tenantId: 1, projectId: 1 });
WorkflowSchema.index({ tenantId: 1, currentPhase: 1 });
WorkflowSchema.index({ 'teamConfiguration.agents.agentId': 1 });
WorkflowSchema.index({ 'metadata.createdAt': -1 });

// Pre-save middleware to update metadata
WorkflowSchema.pre('save', function(next) {
  this.metadata.updatedAt = new Date();
  if (this.isModified() && !this.isNew) {
    this.metadata.version += 1;
  }
  next();
});

// Virtual for converting to ProjectWorkflow type
WorkflowSchema.virtual('projectWorkflow').get(function() {
  return {
    id: this.id,
    projectId: this.projectId,
    tenantId: this.tenantId,
    name: this.name,
    description: this.description,
    currentPhase: this.currentPhase,
    status: this.status,
    phases: this.phases.map(phase => ({
      id: phase.id,
      name: phase.name,
      displayName: phase.displayName,
      description: phase.description,
      status: phase.status,
      order: phase.order,
      estimatedDuration: phase.estimatedDuration,
      dependencies: phase.dependencies,
      tasks: phase.tasks || []
    })),
    tasks: this.tasks,
    teamConfiguration: this.teamConfiguration,
    timeline: this.timeline,
    metadata: this.metadata
  } as ProjectWorkflow;
});

// Instance methods
WorkflowSchema.methods.updateMetrics = function() {
  const totalTasks = this.tasks.length;
  const completedTasks = this.tasks.filter((task: WorkflowTask) => task.status === 'completed').length;
  const failedTasks = this.tasks.filter((task: WorkflowTask) => task.status === 'failed').length;
  const blockedTasks = this.tasks.filter((task: WorkflowTask) => task.status === 'cancelled').length;
  const activeAgents = new Set(this.tasks.map((task: WorkflowTask) => task.assignedAgentId).filter(Boolean)).size;
  
  this.metrics = {
    workflowId: this.id,
    projectId: this.projectId,
    tenantId: this.tenantId,
    totalTasks,
    completedTasks,
    failedTasks,
    averageTaskDuration: 0, // Calculate from completed tasks
    currentPhaseProgress: this.calculatePhaseProgress(),
    overallProgress: totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0,
    estimatedCompletion: this.timeline.estimatedEndDate,
    isOnTrack: this.calculateOnTrackStatus(),
    blockedTasks,
    activeAgents
  };
};

WorkflowSchema.methods.calculatePhaseProgress = function() {
  const currentPhase = this.phases.find((phase: any) => phase.name === this.currentPhase);
  if (!currentPhase) return 0;
  
  const phaseTasks = this.tasks.filter((task: WorkflowTask) => task.phase === this.currentPhase);
  if (phaseTasks.length === 0) return 0;
  
  const completedTasks = phaseTasks.filter((task: WorkflowTask) => task.status === 'completed').length;
  return (completedTasks / phaseTasks.length) * 100;
};

WorkflowSchema.methods.calculateOnTrackStatus = function() {
  const now = new Date();
  const progress = this.metrics?.overallProgress || 0;
  const timeElapsed = (now.getTime() - this.timeline.startDate.getTime()) / (1000 * 60 * 60 * 24);
  const totalDuration = (this.timeline.estimatedEndDate.getTime() - this.timeline.startDate.getTime()) / (1000 * 60 * 60 * 24);
  const expectedProgress = (timeElapsed / totalDuration) * 100;
  
  return progress >= expectedProgress * 0.8; // 80% tolerance
};

// Static methods
WorkflowSchema.statics.findByTenant = function(tenantId: string) {
  return this.find({ tenantId }).sort({ 'metadata.createdAt': -1 });
};

WorkflowSchema.statics.findByProject = function(projectId: string) {
  return this.find({ projectId }).sort({ 'metadata.createdAt': -1 });
};

WorkflowSchema.statics.findActiveByTenant = function(tenantId: string) {
  return this.find({ 
    tenantId, 
    status: { $in: ['pending', 'in-progress'] } 
  }).sort({ 'metadata.createdAt': -1 });
};

export const Workflow =
  (mongoose.models.Workflow as mongoose.Model<IWorkflow>) ||
  mongoose.model<IWorkflow>('Workflow', WorkflowSchema);

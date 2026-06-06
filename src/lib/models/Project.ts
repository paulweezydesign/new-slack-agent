import mongoose, { Schema, Document } from 'mongoose';

export interface IProject extends Document {
  _id: mongoose.Types.ObjectId;
  projectId: string;
  tenantId: string;
  name: string;
  description: string;
  status: 'draft' | 'in_progress' | 'review' | 'completed' | 'cancelled';
  assignedAgents: string[];
  timeline: {
    startDate: Date;
    expectedEndDate: Date;
    actualEndDate?: Date;
    phases: Array<{
      phaseId: string;
      name: string;
      status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
      assignedAgents: string[];
      startDate?: Date;
      endDate?: Date;
    }>;
  };
  budget: {
    allocated: number;
    spent: number;
    breakdown: Array<{
      category: string;
      allocated: number;
      spent: number;
    }>;
  };
  requirements: Array<{
    id: string;
    title: string;
    description: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
    status: 'pending' | 'in_progress' | 'completed';
    assignedAgent?: string;
  }>;
  deliverables: Array<{
    id: string;
    name: string;
    type: 'design' | 'code' | 'documentation' | 'asset';
    url?: string;
    status: 'pending' | 'in_progress' | 'completed';
    completedAt?: Date;
  }>;
}

const ProjectSchema = new Schema<IProject>({
  projectId: {
    type: String,
    required: true,
    unique: true,
  },
  tenantId: {
    type: String,
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['draft', 'in_progress', 'review', 'completed', 'cancelled'],
    default: 'draft',
  },
  assignedAgents: {
    type: [String],
    default: [],
  },
  timeline: {
    startDate: {
      type: Date,
      required: true,
    },
    expectedEndDate: {
      type: Date,
      required: true,
    },
    actualEndDate: {
      type: Date,
      sparse: true,
    },
    phases: [{
      phaseId: {
        type: String,
        required: true,
      },
      name: {
        type: String,
        required: true,
      },
      status: {
        type: String,
        enum: ['pending', 'in_progress', 'completed', 'cancelled'],
        default: 'pending',
      },
      assignedAgents: {
        type: [String],
        default: [],
      },
      startDate: {
        type: Date,
        sparse: true,
      },
      endDate: {
        type: Date,
        sparse: true,
      },
    }],
  },
  budget: {
    allocated: {
      type: Number,
      default: 0,
    },
    spent: {
      type: Number,
      default: 0,
    },
    breakdown: [{
      category: {
        type: String,
        required: true,
      },
      allocated: {
        type: Number,
        required: true,
      },
      spent: {
        type: Number,
        default: 0,
      },
    }],
  },
  requirements: [{
    id: {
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
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed'],
      default: 'pending',
    },
    assignedAgent: {
      type: String,
      sparse: true,
    },
  }],
  deliverables: [{
    id: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['design', 'code', 'documentation', 'asset'],
      required: true,
    },
    url: {
      type: String,
      sparse: true,
    },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed'],
      default: 'pending',
    },
    completedAt: {
      type: Date,
      sparse: true,
    },
  }],
}, {
  timestamps: true,
  collection: 'projects',
});

// Compound indexes for multi-tenant queries
ProjectSchema.index({ tenantId: 1, status: 1, 'timeline.startDate': -1 });
ProjectSchema.index({ tenantId: 1, assignedAgents: 1 });
// {projectId:1} is already created by `unique: true` on the field above.

export const Project =
  (mongoose.models.Project as mongoose.Model<IProject>) ||
  mongoose.model<IProject>('Project', ProjectSchema);

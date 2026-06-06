import mongoose, { Schema, Document } from 'mongoose';

export interface IAgentOutput extends Document {
  _id: mongoose.Types.ObjectId;
  outputId: string;
  tenantId: string;
  projectId: string;
  createdAt: Date;
  updatedAt: Date;
  taskId?: string;
  agentId: string;
  agentName: string;
  agentType: string;

  // Output metadata
  title: string;
  description: string;
  outputType: 'file' | 'report' | 'analysis' | 'code' | 'documentation' | 'data' | 'image' | 'other';
  fileType?: string; // e.g., 'pdf', 'docx', 'json', 'js', 'py', 'md'
  mimeType?: string;

  // Content storage
  content?: string; // For text-based outputs
  filePath?: string; // For file-based outputs
  fileSize?: number; // In bytes
  fileUrl?: string; // For external file storage

  // Structured data for reports/analysis
  structuredData?: {
    summary?: string;
    findings?: Array<{
      id: string;
      type: 'issue' | 'suggestion' | 'insight' | 'metric';
      title: string;
      description: string;
      severity?: 'low' | 'medium' | 'high' | 'critical';
      evidence?: string[];
    }>;
    metrics?: Record<string, any>;
    recommendations?: Array<{
      id: string;
      title: string;
      description: string;
      priority: 'low' | 'medium' | 'high';
      effort: 'low' | 'medium' | 'high';
    }>;
  };

  // Quality metrics
  qualityMetrics: {
    completeness: number; // 0-100
    accuracy: number; // 0-100
    relevance: number; // 0-100
    clarity: number; // 0-100
    overallScore: number; // 0-100
  };

  // Status and lifecycle
  status: 'generating' | 'completed' | 'failed' | 'reviewed' | 'approved' | 'rejected' | 'archived';
  isPublic: boolean;
  isBookmarked: boolean;

  // Version control
  version: number;
  previousVersions: Array<{
    version: number;
    outputId: string;
    timestamp: Date;
    changes: string;
  }>;

  // Collaboration
  tags: string[];
  collaborators: Array<{
    userId: string;
    role: 'viewer' | 'editor' | 'owner';
    addedAt: Date;
  }>;

  // User interactions
  views: number;
  downloads: number;
  shares: number;

  // Feedback
  feedback: Array<{
    id: string;
    userId: string;
    rating: 1 | 2 | 3 | 4 | 5;
    comment?: string;
    timestamp: Date;
  }>;

  // Timestamps
  generatedAt: Date;
  lastModified: Date;
  reviewedAt?: Date;
  archivedAt?: Date;

  // Processing details
  processingTime: number; // In milliseconds
  resourcesUsed: {
    cpuTime?: number;
    memoryUsed?: number;
    apiCalls?: number;
    cost?: number;
  };

  // Dependencies and relationships
  dependencies: Array<{
    type: 'input' | 'reference' | 'template';
    id: string;
    name: string;
    url?: string;
  }>;

  // Export information
  exportHistory: Array<{
    id: string;
    format: string;
    exportedAt: Date;
    exportedBy: string;
    downloadUrl?: string;
    expiresAt?: Date;
  }>;
}

const AgentOutputSchema = new Schema<IAgentOutput>({
  outputId: {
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
  taskId: {
    type: String,
    sparse: true,
  },
  agentId: {
    type: String,
    required: true,
  },
  agentName: {
    type: String,
    required: true,
  },
  agentType: {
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
  outputType: {
    type: String,
    enum: ['file', 'report', 'analysis', 'code', 'documentation', 'data', 'image', 'other'],
    required: true,
  },
  fileType: {
    type: String,
    sparse: true,
  },
  mimeType: {
    type: String,
    sparse: true,
  },
  content: {
    type: String,
    sparse: true,
  },
  filePath: {
    type: String,
    sparse: true,
  },
  fileSize: {
    type: Number,
    sparse: true,
  },
  fileUrl: {
    type: String,
    sparse: true,
  },
  structuredData: {
    summary: {
      type: String,
      sparse: true,
    },
    findings: [{
      id: {
        type: String,
        required: true,
      },
      type: {
        type: String,
        enum: ['issue', 'suggestion', 'insight', 'metric'],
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
      severity: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical'],
        sparse: true,
      },
      evidence: {
        type: [String],
        default: [],
      },
    }],
    metrics: {
      type: Schema.Types.Mixed,
      sparse: true,
    },
    recommendations: [{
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
        enum: ['low', 'medium', 'high'],
        required: true,
      },
      effort: {
        type: String,
        enum: ['low', 'medium', 'high'],
        required: true,
      },
    }],
  },
  qualityMetrics: {
    completeness: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    accuracy: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    relevance: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    clarity: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    overallScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
  },
  status: {
    type: String,
    enum: ['generating', 'completed', 'failed', 'reviewed', 'approved', 'rejected', 'archived'],
    default: 'generating',
  },
  isPublic: {
    type: Boolean,
    default: false,
  },
  isBookmarked: {
    type: Boolean,
    default: false,
  },
  version: {
    type: Number,
    default: 1,
  },
  previousVersions: [{
    version: {
      type: Number,
      required: true,
    },
    outputId: {
      type: String,
      required: true,
    },
    timestamp: {
      type: Date,
      required: true,
    },
    changes: {
      type: String,
      required: true,
    },
  }],
  tags: {
    type: [String],
    default: [],
  },
  collaborators: [{
    userId: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['viewer', 'editor', 'owner'],
      required: true,
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
  }],
  views: {
    type: Number,
    default: 0,
  },
  downloads: {
    type: Number,
    default: 0,
  },
  shares: {
    type: Number,
    default: 0,
  },
  feedback: [{
    id: {
      type: String,
      required: true,
    },
    userId: {
      type: String,
      required: true,
    },
    rating: {
      type: Number,
      enum: [1, 2, 3, 4, 5],
      required: true,
    },
    comment: {
      type: String,
      sparse: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  }],
  generatedAt: {
    type: Date,
    default: Date.now,
  },
  lastModified: {
    type: Date,
    default: Date.now,
  },
  reviewedAt: {
    type: Date,
    sparse: true,
  },
  archivedAt: {
    type: Date,
    sparse: true,
  },
  processingTime: {
    type: Number,
    default: 0,
  },
  resourcesUsed: {
    cpuTime: {
      type: Number,
      sparse: true,
    },
    memoryUsed: {
      type: Number,
      sparse: true,
    },
    apiCalls: {
      type: Number,
      sparse: true,
    },
    cost: {
      type: Number,
      sparse: true,
    },
  },
  dependencies: [{
    type: {
      type: String,
      enum: ['input', 'reference', 'template'],
      required: true,
    },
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
      sparse: true,
    },
  }],
  exportHistory: [{
    id: {
      type: String,
      required: true,
    },
    format: {
      type: String,
      required: true,
    },
    exportedAt: {
      type: Date,
      required: true,
    },
    exportedBy: {
      type: String,
      required: true,
    },
    downloadUrl: {
      type: String,
      sparse: true,
    },
    expiresAt: {
      type: Date,
      sparse: true,
    },
  }],
}, {
  timestamps: true,
  collection: 'agent_outputs',
});

// Compound indexes for multi-tenant queries
AgentOutputSchema.index({ tenantId: 1, projectId: 1, status: 1 });
AgentOutputSchema.index({ tenantId: 1, agentId: 1, generatedAt: -1 });
AgentOutputSchema.index({ tenantId: 1, outputType: 1, generatedAt: -1 });
AgentOutputSchema.index({ tenantId: 1, taskId: 1 });
AgentOutputSchema.index({ outputId: 1 });
AgentOutputSchema.index({ tenantId: 1, tags: 1 });

// Text search index for content
AgentOutputSchema.index({
  title: 'text',
  description: 'text',
  content: 'text',
  tags: 'text',
});

export const AgentOutput =
  (mongoose.models.AgentOutput as mongoose.Model<IAgentOutput>) ||
  mongoose.model<IAgentOutput>('AgentOutput', AgentOutputSchema);

import mongoose, { Schema, Document } from 'mongoose';

export interface IFileOperation extends Document {
  _id: mongoose.Types.ObjectId;
  operationId: string;
  tenantId: string;
  fileId: string;
  userId: string;
  agentId?: string;
  projectId?: string;
  operation: 'create' | 'read' | 'write' | 'delete' | 'copy' | 'move' | 'chmod' | 'lock' | 'unlock' | 'share' | 'unshare';
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled';
  filePath: string;
  sourceInfo?: {
    originalPath: string;
    size: number;
    hash: string;
    mimeType: string;
  };
  destinationInfo?: {
    newPath: string;
    size: number;
    hash: string;
    mimeType: string;
  };
  permissionChanges?: {
    before: {
      read: string[];
      write: string[];
      execute: string[];
      public: boolean;
    };
    after: {
      read: string[];
      write: string[];
      execute: string[];
      public: boolean;
    };
  };
  metadata: Record<string, any>;
  error?: {
    code: string;
    message: string;
    stack?: string;
    timestamp: Date;
  };
  duration?: number; // milliseconds
  ipAddress?: string;
  userAgent?: string;
  sessionId?: string;
  auditTrail: Array<{
    timestamp: Date;
    action: string;
    details: string;
    performedBy: string;
  }>;
  tags: string[];
  priority: 'low' | 'medium' | 'high' | 'critical';
  batchId?: string; // For batch operations
  parentOperationId?: string; // For nested operations
  retryCount: number;
  maxRetries: number;
  scheduledAt?: Date;
  completedAt?: Date;
  billingInfo?: {
    charged: boolean;
    amount: number;
    currency: string;
    costCenter: string;
  };
}

const FileOperationSchema = new Schema<IFileOperation>({
  operationId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  tenantId: {
    type: String,
    required: true,
    index: true
  },
  fileId: {
    type: String,
    required: true,
    index: true
  },
  userId: {
    type: String,
    required: true,
    index: true
  },
  agentId: {
    type: String,
    index: true,
    sparse: true
  },
  projectId: {
    type: String,
    index: true,
    sparse: true
  },
  operation: {
    type: String,
    enum: ['create', 'read', 'write', 'delete', 'copy', 'move', 'chmod', 'lock', 'unlock', 'share', 'unshare'],
    required: true,
    index: true
  },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'completed', 'failed', 'cancelled'],
    default: 'pending',
    index: true
  },
  filePath: {
    type: String,
    required: true
  },
  sourceInfo: {
    originalPath: {
      type: String,
      sparse: true
    },
    size: {
      type: Number,
      sparse: true,
      min: 0
    },
    hash: {
      type: String,
      sparse: true
    },
    mimeType: {
      type: String,
      sparse: true
    }
  },
  destinationInfo: {
    newPath: {
      type: String,
      sparse: true
    },
    size: {
      type: Number,
      sparse: true,
      min: 0
    },
    hash: {
      type: String,
      sparse: true
    },
    mimeType: {
      type: String,
      sparse: true
    }
  },
  permissionChanges: {
    before: {
      read: {
        type: [String],
        sparse: true
      },
      write: {
        type: [String],
        sparse: true
      },
      execute: {
        type: [String],
        sparse: true
      },
      public: {
        type: Boolean,
        sparse: true
      }
    },
    after: {
      read: {
        type: [String],
        sparse: true
      },
      write: {
        type: [String],
        sparse: true
      },
      execute: {
        type: [String],
        sparse: true
      },
      public: {
        type: Boolean,
        sparse: true
      }
    }
  },
  metadata: {
    type: Schema.Types.Mixed,
    default: {}
  },
  error: {
    code: {
      type: String,
      sparse: true
    },
    message: {
      type: String,
      sparse: true
    },
    stack: {
      type: String,
      sparse: true
    },
    timestamp: {
      type: Date,
      sparse: true
    }
  },
  duration: {
    type: Number,
    sparse: true,
    min: 0
  },
  ipAddress: {
    type: String,
    sparse: true
  },
  userAgent: {
    type: String,
    sparse: true
  },
  sessionId: {
    type: String,
    index: true,
    sparse: true
  },
  auditTrail: [{
    timestamp: {
      type: Date,
      default: Date.now
    },
    action: {
      type: String,
      required: true
    },
    details: {
      type: String,
      required: true
    },
    performedBy: {
      type: String,
      required: true
    }
  }],
  tags: {
    type: [String],
    default: [],
    index: true
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
    index: true
  },
  batchId: {
    type: String,
    index: true,
    sparse: true
  },
  parentOperationId: {
    type: String,
    index: true,
    sparse: true
  },
  retryCount: {
    type: Number,
    default: 0,
    min: 0
  },
  maxRetries: {
    type: Number,
    default: 3,
    min: 0
  },
  scheduledAt: {
    type: Date,
    sparse: true
  },
  completedAt: {
    type: Date,
    sparse: true
  },
  billingInfo: {
    charged: {
      type: Boolean,
      default: false
    },
    amount: {
      type: Number,
      default: 0,
      min: 0
    },
    currency: {
      type: String,
      default: 'USD'
    },
    costCenter: {
      type: String,
      sparse: true
    }
  }
}, {
  timestamps: true,
  collection: 'file_operations'
});

// Compound indexes for efficient queries
FileOperationSchema.index({ tenantId: 1, status: 1, createdAt: -1 });
FileOperationSchema.index({ tenantId: 1, userId: 1, createdAt: -1 });
FileOperationSchema.index({ tenantId: 1, agentId: 1, createdAt: -1 });
FileOperationSchema.index({ tenantId: 1, projectId: 1, createdAt: -1 });
FileOperationSchema.index({ tenantId: 1, operation: 1, status: 1 });
FileOperationSchema.index({ tenantId: 1, fileId: 1, createdAt: -1 });
FileOperationSchema.index({ batchId: 1, createdAt: -1 });
FileOperationSchema.index({ parentOperationId: 1, createdAt: -1 });
FileOperationSchema.index({ scheduledAt: 1 }, { sparse: true });
FileOperationSchema.index({ priority: 1, status: 1, createdAt: -1 });

// TTL index for completed operations (auto-cleanup after 1 year)
FileOperationSchema.index({ completedAt: 1 }, {
  expireAfterSeconds: 365 * 24 * 60 * 60,
  partialFilterExpression: { 
    status: { $in: ['completed', 'failed', 'cancelled'] }
  }
});

export const FileOperation =
  (mongoose.models.FileOperation as mongoose.Model<IFileOperation>) ||
  mongoose.model<IFileOperation>('FileOperation', FileOperationSchema);

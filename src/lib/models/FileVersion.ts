import mongoose, { Schema, Document } from 'mongoose';

export interface IFileVersion extends Document {
  _id: mongoose.Types.ObjectId;
  versionId: string;
  fileId: string;
  tenantId: string;
  version: number;
  filename: string;
  physicalPath: string;
  size: number;
  hash: string;
  mimeType: string;
  createdBy: string;
  changeDescription?: string;
  changeType: 'create' | 'modify' | 'rename' | 'move' | 'restore' | 'merge';
  parentVersionId?: string;
  branchName?: string;
  isSnapshot: boolean;
  snapshotReason?: string;
  diffInfo?: {
    linesAdded: number;
    linesRemoved: number;
    charactersAdded: number;
    charactersRemoved: number;
    diffAlgorithm: string;
    diffData?: string; // Base64 encoded diff
  };
  metadata: Record<string, any>;
  status: 'active' | 'deleted' | 'archived';
  retentionPolicy?: {
    retentionDays: number;
    autoDelete: boolean;
    reason: string;
  };
}

const FileVersionSchema = new Schema<IFileVersion>({
  versionId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  fileId: {
    type: String,
    required: true,
    index: true
  },
  tenantId: {
    type: String,
    required: true,
    index: true
  },
  version: {
    type: Number,
    required: true,
    min: 1
  },
  filename: {
    type: String,
    required: true
  },
  physicalPath: {
    type: String,
    required: true,
    unique: true
  },
  size: {
    type: Number,
    required: true,
    min: 0
  },
  hash: {
    type: String,
    required: true,
    index: true
  },
  mimeType: {
    type: String,
    required: true
  },
  createdBy: {
    type: String,
    required: true,
    index: true
  },
  changeDescription: {
    type: String,
    maxlength: 1000
  },
  changeType: {
    type: String,
    enum: ['create', 'modify', 'rename', 'move', 'restore', 'merge'],
    required: true
  },
  parentVersionId: {
    type: String,
    index: true,
    sparse: true
  },
  branchName: {
    type: String,
    default: 'main',
    index: true
  },
  isSnapshot: {
    type: Boolean,
    default: false,
    index: true
  },
  snapshotReason: {
    type: String,
    sparse: true
  },
  diffInfo: {
    linesAdded: {
      type: Number,
      default: 0,
      min: 0
    },
    linesRemoved: {
      type: Number,
      default: 0,
      min: 0
    },
    charactersAdded: {
      type: Number,
      default: 0,
      min: 0
    },
    charactersRemoved: {
      type: Number,
      default: 0,
      min: 0
    },
    diffAlgorithm: {
      type: String,
      default: 'myers'
    },
    diffData: {
      type: String,
      sparse: true
    }
  },
  metadata: {
    type: Schema.Types.Mixed,
    default: {}
  },
  status: {
    type: String,
    enum: ['active', 'deleted', 'archived'],
    default: 'active',
    index: true
  },
  retentionPolicy: {
    retentionDays: {
      type: Number,
      default: 90,
      min: 1
    },
    autoDelete: {
      type: Boolean,
      default: true
    },
    reason: {
      type: String,
      default: 'standard_retention'
    }
  }
}, {
  timestamps: true,
  collection: 'file_versions'
});

// Compound indexes for efficient queries
FileVersionSchema.index({ tenantId: 1, fileId: 1, version: -1 });
FileVersionSchema.index({ tenantId: 1, fileId: 1, branchName: 1, version: -1 });
FileVersionSchema.index({ tenantId: 1, createdBy: 1, createdAt: -1 });
FileVersionSchema.index({ tenantId: 1, changeType: 1, createdAt: -1 });
FileVersionSchema.index({ tenantId: 1, isSnapshot: 1, createdAt: -1 });

// TTL index for auto-deletion based on retention policy
FileVersionSchema.index({ createdAt: 1 }, {
  expireAfterSeconds: 90 * 24 * 60 * 60, // 90 days default
  partialFilterExpression: { 
    'retentionPolicy.autoDelete': true,
    status: { $ne: 'archived' }
  }
});

export const FileVersion =
  (mongoose.models.FileVersion as mongoose.Model<IFileVersion>) ||
  mongoose.model<IFileVersion>('FileVersion', FileVersionSchema);

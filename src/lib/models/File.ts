import mongoose, { Schema, Document } from 'mongoose';

export interface IFile extends Document {
  _id: mongoose.Types.ObjectId;
  fileId: string;
  tenantId: string;
  projectId?: string;
  agentId?: string;
  filename: string;
  originalPath: string;
  physicalPath: string;
  size: number;
  mimeType: string;
  hash: string;
  checksum: string;
  encoding?: string;
  createdBy: string;
  lastModifiedBy: string;
  permissions: {
    owner: string;
    group?: string;
    read: string[];
    write: string[];
    execute: string[];
    inherit: boolean;
    public: boolean;
  };
  tags: string[];
  metadata: Record<string, any>;
  status: 'active' | 'deleted' | 'archived' | 'quarantined';
  version: number;
  parentVersionId?: string;
  isCurrentVersion: boolean;
  lockInfo?: {
    lockedBy: string;
    lockedAt: Date;
    lockType: 'read' | 'write' | 'exclusive';
    expiresAt?: Date;
  };
  virusScanResult?: {
    scannedAt: Date;
    scanEngine: string;
    result: 'clean' | 'infected' | 'suspicious' | 'unknown';
    threats?: string[];
  };
  accessCount: number;
  lastAccessedAt?: Date;
  compressionInfo?: {
    isCompressed: boolean;
    originalSize: number;
    compressionRatio: number;
    algorithm: string;
  };
}

const FileSchema = new Schema<IFile>({
  fileId: {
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
  projectId: {
    type: String,
    index: true,
    sparse: true
  },
  agentId: {
    type: String,
    index: true,
    sparse: true
  },
  filename: {
    type: String,
    required: true,
    index: true
  },
  originalPath: {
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
  mimeType: {
    type: String,
    required: true
  },
  hash: {
    type: String,
    required: true,
    index: true
  },
  checksum: {
    type: String,
    required: true
  },
  encoding: {
    type: String,
    default: 'utf8'
  },
  createdBy: {
    type: String,
    required: true,
    index: true
  },
  lastModifiedBy: {
    type: String,
    required: true
  },
  permissions: {
    owner: {
      type: String,
      required: true
    },
    group: {
      type: String,
      sparse: true
    },
    read: {
      type: [String],
      default: []
    },
    write: {
      type: [String],
      default: []
    },
    execute: {
      type: [String],
      default: []
    },
    inherit: {
      type: Boolean,
      default: true
    },
    public: {
      type: Boolean,
      default: false
    }
  },
  tags: {
    type: [String],
    default: [],
    index: true
  },
  metadata: {
    type: Schema.Types.Mixed,
    default: {}
  },
  status: {
    type: String,
    enum: ['active', 'deleted', 'archived', 'quarantined'],
    default: 'active',
    index: true
  },
  version: {
    type: Number,
    required: true,
    default: 1,
    min: 1
  },
  parentVersionId: {
    type: String,
    index: true,
    sparse: true
  },
  isCurrentVersion: {
    type: Boolean,
    default: true,
    index: true
  },
  lockInfo: {
    lockedBy: {
      type: String,
      sparse: true
    },
    lockedAt: {
      type: Date,
      sparse: true
    },
    lockType: {
      type: String,
      enum: ['read', 'write', 'exclusive'],
      sparse: true
    },
    expiresAt: {
      type: Date,
      sparse: true
    }
  },
  virusScanResult: {
    scannedAt: {
      type: Date,
      sparse: true
    },
    scanEngine: {
      type: String,
      sparse: true
    },
    result: {
      type: String,
      enum: ['clean', 'infected', 'suspicious', 'unknown'],
      sparse: true
    },
    threats: {
      type: [String],
      sparse: true
    }
  },
  accessCount: {
    type: Number,
    default: 0,
    min: 0
  },
  lastAccessedAt: {
    type: Date,
    sparse: true
  },
  compressionInfo: {
    isCompressed: {
      type: Boolean,
      default: false
    },
    originalSize: {
      type: Number,
      sparse: true
    },
    compressionRatio: {
      type: Number,
      sparse: true
    },
    algorithm: {
      type: String,
      sparse: true
    }
  }
}, {
  timestamps: true,
  collection: 'files'
});

// Compound indexes for efficient queries
FileSchema.index({ tenantId: 1, status: 1, createdAt: -1 });
FileSchema.index({ tenantId: 1, projectId: 1, status: 1 });
FileSchema.index({ tenantId: 1, agentId: 1, status: 1 });
FileSchema.index({ tenantId: 1, 'permissions.owner': 1, status: 1 });
FileSchema.index({ tenantId: 1, filename: 1, status: 1 });
FileSchema.index({ tenantId: 1, tags: 1, status: 1 });
FileSchema.index({ hash: 1, size: 1 }); // For deduplication
FileSchema.index({ parentVersionId: 1, version: -1 }); // For version history

// TTL index for deleted files (auto-cleanup after 30 days)
FileSchema.index({ updatedAt: 1 }, { 
  expireAfterSeconds: 30 * 24 * 60 * 60,
  partialFilterExpression: { status: 'deleted' }
});

export const File =
  (mongoose.models.File as mongoose.Model<IFile>) ||
  mongoose.model<IFile>('File', FileSchema);

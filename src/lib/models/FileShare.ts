import mongoose, { Schema, Document } from 'mongoose';

export interface IFileShare extends Document {
  _id: mongoose.Types.ObjectId;
  shareId: string;
  tenantId: string;
  fileId: string;
  sharedBy: string;
  sharedWith: Array<{
    type: 'user' | 'agent' | 'group' | 'tenant' | 'public';
    id: string;
    name: string;
    permissions: {
      read: boolean;
      write: boolean;
      execute: boolean;
      share: boolean;
      delete: boolean;
    };
    expiresAt?: Date;
  }>;
  shareType: 'internal' | 'external' | 'public' | 'temporary';
  accessLevel: 'view' | 'edit' | 'full';
  shareUrl?: string;
  password?: string;
  downloadLimit?: number;
  downloadCount: number;
  viewCount: number;
  lastAccessedAt?: Date;
  expiresAt?: Date;
  isActive: boolean;
  allowComments: boolean;
  allowVersionHistory: boolean;
  allowDownload: boolean;
  requireAuth: boolean;
  notificationSettings: {
    onAccess: boolean;
    onDownload: boolean;
    onComment: boolean;
    onExpiry: boolean;
  };
  accessLog: Array<{
    timestamp: Date;
    accessorId: string;
    accessorType: 'user' | 'agent' | 'anonymous';
    action: 'view' | 'download' | 'comment' | 'share';
    ipAddress: string;
    userAgent: string;
  }>;
  metadata: Record<string, any>;
  tags: string[];
  restrictions: {
    ipWhitelist?: string[];
    timeRestrictions?: {
      startTime: string; // HH:MM format
      endTime: string; // HH:MM format
      timezone: string;
      allowedDays: number[]; // 0-6 (Sunday-Saturday)
    };
    geolocation?: {
      allowedCountries: string[];
      blockedCountries: string[];
    };
  };
}

const FileShareSchema = new Schema<IFileShare>({
  shareId: {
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
  sharedBy: {
    type: String,
    required: true,
    index: true
  },
  sharedWith: [{
    type: {
      type: String,
      enum: ['user', 'agent', 'group', 'tenant', 'public'],
      required: true
    },
    id: {
      type: String,
      required: true
    },
    name: {
      type: String,
      required: true
    },
    permissions: {
      read: {
        type: Boolean,
        default: true
      },
      write: {
        type: Boolean,
        default: false
      },
      execute: {
        type: Boolean,
        default: false
      },
      share: {
        type: Boolean,
        default: false
      },
      delete: {
        type: Boolean,
        default: false
      }
    },
    expiresAt: {
      type: Date,
      sparse: true
    }
  }],
  shareType: {
    type: String,
    enum: ['internal', 'external', 'public', 'temporary'],
    required: true,
    index: true
  },
  accessLevel: {
    type: String,
    enum: ['view', 'edit', 'full'],
    required: true,
    index: true
  },
  shareUrl: {
    type: String,
    unique: true,
    sparse: true
  },
  password: {
    type: String,
    sparse: true
  },
  downloadLimit: {
    type: Number,
    sparse: true,
    min: 0
  },
  downloadCount: {
    type: Number,
    default: 0,
    min: 0
  },
  viewCount: {
    type: Number,
    default: 0,
    min: 0
  },
  lastAccessedAt: {
    type: Date,
    sparse: true
  },
  expiresAt: {
    type: Date,
    index: true,
    sparse: true
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  allowComments: {
    type: Boolean,
    default: false
  },
  allowVersionHistory: {
    type: Boolean,
    default: false
  },
  allowDownload: {
    type: Boolean,
    default: true
  },
  requireAuth: {
    type: Boolean,
    default: true
  },
  notificationSettings: {
    onAccess: {
      type: Boolean,
      default: false
    },
    onDownload: {
      type: Boolean,
      default: false
    },
    onComment: {
      type: Boolean,
      default: false
    },
    onExpiry: {
      type: Boolean,
      default: true
    }
  },
  accessLog: [{
    timestamp: {
      type: Date,
      default: Date.now
    },
    accessorId: {
      type: String,
      required: true
    },
    accessorType: {
      type: String,
      enum: ['user', 'agent', 'anonymous'],
      required: true
    },
    action: {
      type: String,
      enum: ['view', 'download', 'comment', 'share'],
      required: true
    },
    ipAddress: {
      type: String,
      required: true
    },
    userAgent: {
      type: String,
      required: true
    }
  }],
  metadata: {
    type: Schema.Types.Mixed,
    default: {}
  },
  tags: {
    type: [String],
    default: [],
    index: true
  },
  restrictions: {
    ipWhitelist: {
      type: [String],
      sparse: true
    },
    timeRestrictions: {
      startTime: {
        type: String,
        sparse: true
      },
      endTime: {
        type: String,
        sparse: true
      },
      timezone: {
        type: String,
        sparse: true
      },
      allowedDays: {
        type: [Number],
        sparse: true
      }
    },
    geolocation: {
      allowedCountries: {
        type: [String],
        sparse: true
      },
      blockedCountries: {
        type: [String],
        sparse: true
      }
    }
  }
}, {
  timestamps: true,
  collection: 'file_shares'
});

// Compound indexes for efficient queries
FileShareSchema.index({ tenantId: 1, isActive: 1, createdAt: -1 });
FileShareSchema.index({ tenantId: 1, sharedBy: 1, createdAt: -1 });
FileShareSchema.index({ tenantId: 1, fileId: 1, isActive: 1 });
FileShareSchema.index({ tenantId: 1, shareType: 1, isActive: 1 });
FileShareSchema.index({ tenantId: 1, accessLevel: 1, isActive: 1 });
FileShareSchema.index({ 'sharedWith.id': 1, 'sharedWith.type': 1 });

// TTL index for expired shares
FileShareSchema.index({ expiresAt: 1 }, {
  expireAfterSeconds: 0,
  partialFilterExpression: { expiresAt: { $exists: true } }
});

// TTL index for inactive shares (auto-cleanup after 1 year)
FileShareSchema.index({ updatedAt: 1 }, {
  expireAfterSeconds: 365 * 24 * 60 * 60,
  partialFilterExpression: { isActive: false }
});

export const FileShare =
  (mongoose.models.FileShare as mongoose.Model<IFileShare>) ||
  mongoose.model<IFileShare>('FileShare', FileShareSchema);

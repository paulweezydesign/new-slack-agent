// @ts-nocheck
import mongoose, { Schema, Document, Model } from 'mongoose';
import bcryptjs from 'bcryptjs';

export type UserRole = 'admin' | 'client' | 'agent';

export interface IUser extends Document {
  _id: string;
  email: string;
  password: string;
  name: string;
  role: UserRole;
  tenantId?: string;
  isActive: boolean;
  isEmailVerified: boolean;
  lastLogin?: Date;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  emailVerificationToken?: string;
  emailVerificationExpires?: Date;
  loginAttempts: number;
  lockUntil?: Date;
  createdAt: Date;
  updatedAt: Date;

  // MFA fields
  mfa?: {
    enabled: boolean;
    setupCompleted: boolean;
    methods: string[];
    primaryMethod?: string;
    totpSecret?: string;
    backupCodes?: string[];
    lastUsed?: Date;
  };

  // Security fields
  securityProfile?: {
    riskScore: number;
    lastRiskAssessment: Date;
    trustedDevices: string[];
    suspiciousActivity: Array<{
      type: string;
      timestamp: Date;
      ipAddress: string;
      userAgent: string;
    }>;
    passwordLastChanged: Date;
    requirePasswordChange: boolean;
  };

  // Methods
  comparePassword(candidatePassword: string): Promise<boolean>;
  isLocked(): boolean;
  incLoginAttempts(): Promise<void>;
  resetLoginAttempts(): Promise<void>;
}

const UserSchema = new Schema<IUser>({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    validate: {
      validator: function (email: string) {
        return /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(email);
      },
      message: 'Please enter a valid email address'
    }
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters long'],
    select: false // Don't include password in queries by default
  },
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  role: {
    type: String,
    enum: ['admin', 'client', 'agent'],
    default: 'client',
    required: true
  },
  tenantId: {
    type: String,
    ref: 'Tenant',
    required: function (this: IUser) {
      return this.role === 'client' || this.role === 'agent';
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  lastLogin: {
    type: Date
  },
  passwordResetToken: {
    type: String,
    select: false
  },
  passwordResetExpires: {
    type: Date,
    select: false
  },
  emailVerificationToken: {
    type: String,
    select: false
  },
  emailVerificationExpires: {
    type: Date,
    select: false
  },
  loginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: {
    type: Date
  },

  // MFA fields
  mfa: {
    enabled: { type: Boolean, default: false },
    setupCompleted: { type: Boolean, default: false },
    methods: [{ type: String, enum: ['totp', 'sms', 'email', 'backup_codes'] }],
    primaryMethod: { type: String, enum: ['totp', 'sms', 'email'] },
    totpSecret: { type: String, select: false },
    backupCodes: [{ type: String, select: false }],
    lastUsed: { type: Date }
  },

  // Security profile
  securityProfile: {
    riskScore: { type: Number, default: 0, min: 0, max: 100 },
    lastRiskAssessment: { type: Date, default: Date.now },
    trustedDevices: [{ type: String }],
    suspiciousActivity: [{
      type: { type: String, required: true },
      timestamp: { type: Date, required: true },
      ipAddress: { type: String, required: true },
      userAgent: { type: String, required: true }
    }],
    passwordLastChanged: { type: Date, default: Date.now },
    requirePasswordChange: { type: Boolean, default: false }
  }
}, {
  timestamps: true,
  collection: 'users'
});

// Indexes for performance and security (email index created by unique: true)
UserSchema.index({ tenantId: 1 });
UserSchema.index({ role: 1 });
UserSchema.index({ passwordResetToken: 1 });
UserSchema.index({ emailVerificationToken: 1 });
UserSchema.index({ lockUntil: 1 }, { expireAfterSeconds: 0 });

// Constants for account locking
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_TIME = 2 * 60 * 60 * 1000; // 2 hours

// Pre-save middleware to hash password
UserSchema.pre('save', async function (this: IUser, next) {
  // Only hash password if it's modified or new
  if (!this.isModified('password')) return next();

  try {
    // Hash password with cost of 12
    const salt = await bcryptjs.genSalt(12);
    this.password = await bcryptjs.hash(this.password, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Method to compare password
UserSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  if (!this.password) return false;
  return bcryptjs.compare(candidatePassword, this.password);
};

// Method to check if account is locked
UserSchema.methods.isLocked = function (): boolean {
  return !!(this.lockUntil && this.lockUntil > new Date());
};

// Method to increment login attempts
UserSchema.methods.incLoginAttempts = async function (): Promise<void> {
  // If we have a previous lock that expired, restart at 1
  if (this.lockUntil && this.lockUntil < new Date()) {
    return this.updateOne({
      $unset: {
        lockUntil: 1
      },
      $set: {
        loginAttempts: 1
      }
    });
  }

  const updates: any = { $inc: { loginAttempts: 1 } };

  // If we've reached max attempts and aren't locked yet, lock account
  if (this.loginAttempts + 1 >= MAX_LOGIN_ATTEMPTS && !this.isLocked()) {
    updates.$set = {
      lockUntil: new Date(Date.now() + LOCK_TIME)
    };
  }

  return this.updateOne(updates);
};

// Method to reset login attempts
UserSchema.methods.resetLoginAttempts = async function (): Promise<void> {
  return this.updateOne({
    $unset: {
      loginAttempts: 1,
      lockUntil: 1
    }
  });
};

// Ensure model is not re-compiled
const User: Model<IUser> =
  (mongoose.models.User as Model<IUser>) ||
  mongoose.model<IUser>('User', UserSchema);

export { User };
export default User;

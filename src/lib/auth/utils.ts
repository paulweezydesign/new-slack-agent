import { getServerSession } from 'next-auth/next';
import { authOptions } from './authOptions';
import { UserRole } from '@/lib/models/User';
import crypto from 'crypto';

/**
 * Get the current user session on the server side
 */
export async function getCurrentUser() {
  const session = await getServerSession(authOptions);
  return session?.user;
}

/**
 * Check if user has required role
 */
export function hasRole(userRole: UserRole, requiredRoles: UserRole[]): boolean {
  return requiredRoles.includes(userRole);
}

/**
 * Check if user is admin
 */
export function isAdmin(userRole: UserRole): boolean {
  return userRole === 'admin';
}

/**
 * Check if user can access tenant resources
 */
export function canAccessTenant(userRole: UserRole, userTenantId: string | undefined, targetTenantId: string): boolean {
  // Admins can access all tenants
  if (userRole === 'admin') return true;
  
  // Users can only access their own tenant
  return userTenantId === targetTenantId;
}

/**
 * Generate secure random token
 */
export function generateSecureToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Hash sensitive data
 */
export function hashData(data: string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

/**
 * Encrypt sensitive data using AES-256-GCM
 */
export function encryptData(data: string, key?: string): { encrypted: string; iv: string; tag: string } {
  const encryptionKey = key || process.env.ENCRYPTION_KEY || 'default-key-change-in-production';
  const keyBuffer = crypto.scryptSync(encryptionKey, 'salt', 32);
  
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', keyBuffer, iv);
  cipher.setAAD(Buffer.from('auth-data', 'utf8'));
  
  let encrypted = cipher.update(data, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const tag = cipher.getAuthTag();
  
  return {
    encrypted,
    iv: iv.toString('hex'),
    tag: tag.toString('hex')
  };
}

/**
 * Decrypt sensitive data using AES-256-GCM
 */
export function decryptData(encryptedData: { encrypted: string; iv: string; tag: string }, key?: string): string {
  const encryptionKey = key || process.env.ENCRYPTION_KEY || 'default-key-change-in-production';
  const keyBuffer = crypto.scryptSync(encryptionKey, 'salt', 32);
  
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    keyBuffer,
    Buffer.from(encryptedData.iv, 'hex')
  );
  decipher.setAAD(Buffer.from('auth-data', 'utf8'));
  decipher.setAuthTag(Buffer.from(encryptedData.tag, 'hex'));
  
  let decrypted = decipher.update(encryptedData.encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}

/**
 * Validate password strength
 */
export function validatePassword(password: string): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }
  
  if (!/(?=.*[a-z])/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  
  if (!/(?=.*[A-Z])/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  
  if (!/(?=.*\d)/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  if (!/(?=.*[@$!%*?&])/.test(password)) {
    errors.push('Password must contain at least one special character (@$!%*?&)');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Generate password reset token with expiration
 */
export function generatePasswordResetToken(): { token: string; expires: Date } {
  const token = generateSecureToken();
  const expires = new Date(Date.now() + 3600000); // 1 hour from now
  
  return { token, expires };
}

/**
 * Generate email verification token with expiration
 */
export function generateEmailVerificationToken(): { token: string; expires: Date } {
  const token = generateSecureToken();
  const expires = new Date(Date.now() + 24 * 3600000); // 24 hours from now
  
  return { token, expires };
}

/**
 * Check if token is expired
 */
export function isTokenExpired(expires: Date): boolean {
  return new Date() > expires;
}

/**
 * Sanitize user input
 */
export function sanitizeInput(input: string): string {
  return input.trim().replace(/[<>\"']/g, '');
}

/**
 * Rate limiting utilities
 */
export class RateLimiter {
  private attempts: Map<string, { count: number; resetTime: number }> = new Map();
  
  constructor(
    private maxAttempts: number = 5,
    private windowMs: number = 15 * 60 * 1000 // 15 minutes
  ) {}
  
  isAllowed(identifier: string): boolean {
    const now = Date.now();
    const attempt = this.attempts.get(identifier);
    
    if (!attempt || now > attempt.resetTime) {
      this.attempts.set(identifier, { count: 1, resetTime: now + this.windowMs });
      return true;
    }
    
    if (attempt.count >= this.maxAttempts) {
      return false;
    }
    
    attempt.count++;
    return true;
  }
  
  reset(identifier: string): void {
    this.attempts.delete(identifier);
  }
}

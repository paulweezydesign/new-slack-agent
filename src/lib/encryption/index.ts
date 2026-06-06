// @ts-nocheck
import crypto from 'crypto';

// Configuration constants
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16; // For GCM, this is always 16
const SALT_LENGTH = 32;
const TAG_LENGTH = 16;
const KEY_LENGTH = 32;

export interface EncryptedData {
  encrypted: string;
  iv: string;
  salt: string;
  tag: string;
}

export interface EncryptionOptions {
  keyDerivationIterations?: number;
  encoding?: BufferEncoding;
}

/**
 * Derive encryption key from password using PBKDF2
 */
function deriveKey(password: string, salt: Buffer, iterations: number = 100000): Buffer {
  return crypto.pbkdf2Sync(password, salt, iterations, KEY_LENGTH, 'sha512');
}

/**
 * Get encryption key from environment or use provided key
 */
function getEncryptionKey(): string {
  const key = process.env.ENCRYPTION_KEY;
  if (!key) {
    console.warn('ENCRYPTION_KEY not set in environment. Using default key for development.');
    return 'default-dev-key-change-in-production';
  }
  return key;
}

/**
 * Encrypt sensitive data using AES-256-GCM
 * @param data - The data to encrypt
 * @param customKey - Optional custom encryption key (uses env var if not provided)
 * @param options - Encryption options
 * @returns Encrypted data object
 */
export function encryptData(
  data: string, 
  customKey?: string, 
  options: EncryptionOptions = {}
): EncryptedData {
  const {
    keyDerivationIterations = 100000,
    encoding = 'hex'
  } = options;

  try {
    // Generate random salt and IV
    const salt = crypto.randomBytes(SALT_LENGTH);
    const iv = crypto.randomBytes(IV_LENGTH);
    
    // Derive key from password
    const password = customKey || getEncryptionKey();
    const key = deriveKey(password, salt, keyDerivationIterations);
    
    // Create cipher
    const cipher = crypto.createCipherGCM(ALGORITHM, key, iv);
    cipher.setAAD(Buffer.from('auth-data', 'utf8'));
    
    // Encrypt data
    let encrypted = cipher.update(data, 'utf8', encoding);
    encrypted += cipher.final(encoding);
    
    // Get authentication tag
    const tag = cipher.getAuthTag();
    
    return {
      encrypted,
      iv: iv.toString(encoding),
      salt: salt.toString(encoding),
      tag: tag.toString(encoding)
    };
  } catch (error) {
    throw new Error(`Encryption failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Decrypt data using AES-256-GCM
 * @param encryptedData - The encrypted data object
 * @param customKey - Optional custom decryption key (uses env var if not provided)
 * @param options - Decryption options
 * @returns Decrypted data string
 */
export function decryptData(
  encryptedData: EncryptedData, 
  customKey?: string,
  options: EncryptionOptions = {}
): string {
  const {
    keyDerivationIterations = 100000,
    encoding = 'hex'
  } = options;

  try {
    // Parse encrypted data
    const salt = Buffer.from(encryptedData.salt, encoding);
    const iv = Buffer.from(encryptedData.iv, encoding);
    const tag = Buffer.from(encryptedData.tag, encoding);
    
    // Derive key from password
    const password = customKey || getEncryptionKey();
    const key = deriveKey(password, salt, keyDerivationIterations);
    
    // Create decipher
    const decipher = crypto.createDecipherGCM(ALGORITHM, key, iv);
    decipher.setAAD(Buffer.from('auth-data', 'utf8'));
    decipher.setAuthTag(tag);
    
    // Decrypt data
    let decrypted = decipher.update(encryptedData.encrypted, encoding, 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    throw new Error(`Decryption failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Hash data using SHA-256
 * @param data - Data to hash
 * @param salt - Optional salt (will generate if not provided)
 * @returns Hash object with hash and salt
 */
export function hashData(data: string, salt?: string): { hash: string; salt: string } {
  const saltBuffer = salt ? Buffer.from(salt, 'hex') : crypto.randomBytes(SALT_LENGTH);
  const hash = crypto.createHash('sha256');
  hash.update(data);
  hash.update(saltBuffer);
  
  return {
    hash: hash.digest('hex'),
    salt: saltBuffer.toString('hex')
  };
}

/**
 * Verify hashed data
 * @param data - Original data
 * @param hash - Hash to verify against
 * @param salt - Salt used in hashing
 * @returns True if data matches hash
 */
export function verifyHash(data: string, hash: string, salt: string): boolean {
  const computed = hashData(data, salt);
  return computed.hash === hash;
}

/**
 * Generate cryptographically secure random token
 * @param length - Token length in bytes (default: 32)
 * @returns Random token as hex string
 */
export function generateSecureToken(length: number = 32): string {
  return crypto.randomBytes(length).toString('hex');
}

/**
 * Encrypt sensitive fields in an object
 * @param obj - Object with sensitive fields
 * @param sensitiveFields - Array of field names to encrypt
 * @param key - Optional encryption key
 * @returns Object with encrypted fields
 */
export function encryptSensitiveFields<T extends Record<string, any>>(
  obj: T,
  sensitiveFields: (keyof T)[],
  key?: string
): T {
  const result = { ...obj };
  
  for (const field of sensitiveFields) {
    if (result[field] && typeof result[field] === 'string') {
      result[field] = encryptData(result[field], key) as any;
    }
  }
  
  return result;
}

/**
 * Decrypt sensitive fields in an object
 * @param obj - Object with encrypted fields
 * @param sensitiveFields - Array of field names to decrypt
 * @param key - Optional decryption key
 * @returns Object with decrypted fields
 */
export function decryptSensitiveFields<T extends Record<string, any>>(
  obj: T,
  sensitiveFields: (keyof T)[],
  key?: string
): T {
  const result = { ...obj };
  
  for (const field of sensitiveFields) {
    if (result[field] && typeof result[field] === 'object') {
      try {
        result[field] = decryptData(result[field], key) as any;
      } catch (error) {
        console.error(`Failed to decrypt field ${String(field)}:`, error);
        // Keep encrypted data if decryption fails
      }
    }
  }
  
  return result;
}

/**
 * Encrypt tenant-specific data
 * @param data - Data to encrypt
 * @param tenantId - Tenant ID (used as part of encryption key)
 * @returns Encrypted data
 */
export function encryptTenantData(data: string, tenantId: string): EncryptedData {
  const tenantKey = hashData(tenantId + getEncryptionKey()).hash;
  return encryptData(data, tenantKey);
}

/**
 * Decrypt tenant-specific data
 * @param encryptedData - Encrypted data object
 * @param tenantId - Tenant ID (used as part of decryption key)
 * @returns Decrypted data
 */
export function decryptTenantData(encryptedData: EncryptedData, tenantId: string): string {
  const tenantKey = hashData(tenantId + getEncryptionKey()).hash;
  return decryptData(encryptedData, tenantKey);
}

/**
 * Sanitize sensitive data for logging
 * @param data - Data object
 * @param sensitiveFields - Fields to mask
 * @returns Sanitized data object
 */
export function sanitizeForLogging<T extends Record<string, any>>(
  data: T,
  sensitiveFields: (keyof T)[] = ['password', 'token', 'apiKey', 'secret']
): T {
  const result = { ...data };
  
  for (const field of sensitiveFields) {
    if (result[field]) {
      result[field] = '[REDACTED]' as any;
    }
  }
  
  return result;
}

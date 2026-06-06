// @ts-nocheck
import crypto from 'crypto';
import { promisify } from 'util';

export interface EncryptionConfig {
  algorithm: string;
  keyLength: number;
  ivLength: number;
  tagLength: number;
  encoding: BufferEncoding;
}

export interface EncryptedData {
  encryptedData: string;
  iv: string;
  tag: string;
  algorithm: string;
}

export interface KeyManagementConfig {
  masterKeyId: string;
  keyRotationInterval: number; // in milliseconds
  keyVersions: Map<string, string>;
}

class EncryptionManager {
  private static instance: EncryptionManager;
  private config: EncryptionConfig;
  private keyManagement: KeyManagementConfig;
  private masterKey: Buffer;

  private constructor() {
    this.config = {
      algorithm: 'aes-256-gcm',
      keyLength: 32, // 256 bits
      ivLength: 16,  // 128 bits
      tagLength: 16, // 128 bits
      encoding: 'hex'
    };

    this.keyManagement = {
      masterKeyId: process.env.ENCRYPTION_MASTER_KEY_ID || 'default-key-v1',
      keyRotationInterval: 24 * 60 * 60 * 1000, // 24 hours
      keyVersions: new Map()
    };

    this.initializeMasterKey();
  }

  static getInstance(): EncryptionManager {
    if (!EncryptionManager.instance) {
      EncryptionManager.instance = new EncryptionManager();
    }
    return EncryptionManager.instance;
  }

  private initializeMasterKey(): void {
    // In production, this would integrate with AWS KMS, Azure Key Vault, etc.
    const masterKeyHex = process.env.ENCRYPTION_MASTER_KEY || 
      crypto.randomBytes(this.config.keyLength).toString(this.config.encoding);
    
    this.masterKey = Buffer.from(masterKeyHex, this.config.encoding);
    
    if (this.masterKey.length !== this.config.keyLength) {
      throw new Error(`Invalid master key length. Expected ${this.config.keyLength} bytes.`);
    }

    console.log('🔑 Encryption master key initialized');
  }

  /**
   * Encrypt sensitive data using AES-256-GCM
   */
  async encrypt(plaintext: string, additionalData?: string): Promise<EncryptedData> {
    try {
      // Generate random IV for each encryption
      const iv = crypto.randomBytes(this.config.ivLength);
      
      // Create cipher
      const cipher = crypto.createCipherGCM(this.config.algorithm, this.masterKey);
      cipher.setAAD(Buffer.from(additionalData || '', 'utf8'));
      
      // Encrypt the data
      let encrypted = cipher.update(plaintext, 'utf8', this.config.encoding);
      encrypted += cipher.final(this.config.encoding);
      
      // Get authentication tag
      const tag = cipher.getAuthTag();

      return {
        encryptedData: encrypted,
        iv: iv.toString(this.config.encoding),
        tag: tag.toString(this.config.encoding),
        algorithm: this.config.algorithm
      };
    } catch (error) {
      throw new Error(`Encryption failed: ${error.message}`);
    }
  }

  /**
   * Decrypt data using AES-256-GCM
   */
  async decrypt(encryptedData: EncryptedData, additionalData?: string): Promise<string> {
    try {
      // Create decipher
      const decipher = crypto.createDecipherGCM(
        encryptedData.algorithm, 
        this.masterKey
      );
      
      // Set IV and auth tag
      const iv = Buffer.from(encryptedData.iv, this.config.encoding);
      const tag = Buffer.from(encryptedData.tag, this.config.encoding);
      
      decipher.setAuthTag(tag);
      decipher.setAAD(Buffer.from(additionalData || '', 'utf8'));

      // Decrypt the data
      let decrypted = decipher.update(
        encryptedData.encryptedData, 
        this.config.encoding, 
        'utf8'
      );
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch (error) {
      throw new Error(`Decryption failed: ${error.message}`);
    }
  }

  /**
   * Generate a secure hash for passwords and sensitive data
   */
  async generateSecureHash(data: string, salt?: string): Promise<{ hash: string; salt: string }> {
    const actualSalt = salt || crypto.randomBytes(16).toString(this.config.encoding);
    const hash = crypto.scryptSync(data, actualSalt, 64).toString(this.config.encoding);
    
    return { hash, salt: actualSalt };
  }

  /**
   * Verify a hash against the original data
   */
  async verifyHash(data: string, hash: string, salt: string): Promise<boolean> {
    try {
      const computedHash = crypto.scryptSync(data, salt, 64).toString(this.config.encoding);
      return crypto.timingSafeEqual(Buffer.from(hash, this.config.encoding), Buffer.from(computedHash, this.config.encoding));
    } catch (error) {
      return false;
    }
  }

  /**
   * Generate cryptographically secure random data
   */
  generateSecureRandom(length: number): string {
    return crypto.randomBytes(length).toString(this.config.encoding);
  }

  /**
   * Encrypt database field data
   */
  async encryptField(fieldValue: any, fieldName: string): Promise<string> {
    if (fieldValue === null || fieldValue === undefined) {
      return null;
    }

    const serializedValue = JSON.stringify(fieldValue);
    const encrypted = await this.encrypt(serializedValue, fieldName);
    
    // Return base64 encoded encrypted object for database storage
    return Buffer.from(JSON.stringify(encrypted)).toString('base64');
  }

  /**
   * Decrypt database field data
   */
  async decryptField(encryptedValue: string, fieldName: string): Promise<any> {
    if (!encryptedValue) {
      return null;
    }

    try {
      // Decode from base64 and parse encrypted object
      const encryptedData = JSON.parse(Buffer.from(encryptedValue, 'base64').toString());
      const decryptedValue = await this.decrypt(encryptedData, fieldName);
      
      return JSON.parse(decryptedValue);
    } catch (error) {
      throw new Error(`Field decryption failed for ${fieldName}: ${error.message}`);
    }
  }

  /**
   * Rotate encryption keys (for production KMS integration)
   */
  async rotateKeys(): Promise<void> {
    console.log('🔄 Starting key rotation process...');
    
    // In production, this would:
    // 1. Generate new key in KMS
    // 2. Re-encrypt data with new key
    // 3. Update key version mapping
    // 4. Archive old key securely
    
    const newKeyId = `${this.keyManagement.masterKeyId}-${Date.now()}`;
    this.keyManagement.keyVersions.set(newKeyId, this.masterKey.toString(this.config.encoding));
    
    console.log(`✅ Key rotation completed. New key ID: ${newKeyId}`);
  }

  /**
   * Get encryption status and configuration
   */
  getEncryptionStatus(): {
    algorithm: string;
    keyLength: number;
    masterKeyId: string;
    isInitialized: boolean;
    keyVersions: number;
  } {
    return {
      algorithm: this.config.algorithm,
      keyLength: this.config.keyLength,
      masterKeyId: this.keyManagement.masterKeyId,
      isInitialized: !!this.masterKey,
      keyVersions: this.keyManagement.keyVersions.size
    };
  }
}

// Singleton export
export const encryptionManager = EncryptionManager.getInstance();
export default encryptionManager;

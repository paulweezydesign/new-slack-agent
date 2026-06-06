// @ts-nocheck
import mongoose, { Schema, Document } from 'mongoose';
import { encryptionManager } from './EncryptionManager';

export interface EncryptedField {
  encrypted: boolean;
  value: string;
  algorithm: string;
  lastRotated: Date;
}

export interface EncryptionOptions {
  encryptedFields: string[];
  tenant?: string;
  autoRotate?: boolean;
  rotationInterval?: number;
}

/**
 * Mongoose plugin for automatic field encryption/decryption
 */
export function mongooseEncryptionPlugin(schema: Schema, options: EncryptionOptions) {
  const { encryptedFields, tenant, autoRotate = false, rotationInterval = 30 * 24 * 60 * 60 * 1000 } = options;

  // Pre-save hook for encryption
  schema.pre('save', async function (next) {
    const doc = this as Document & Record<string, any>;
    
    try {
      for (const fieldPath of encryptedFields) {
        const fieldValue = doc.get(fieldPath);
        
        if (fieldValue !== undefined && fieldValue !== null) {
          // Check if field is already encrypted
          if (typeof fieldValue === 'object' && fieldValue.encrypted) {
            // Field is already encrypted, check if rotation is needed
            if (autoRotate && shouldRotateField(fieldValue, rotationInterval)) {
              const decryptedValue = await encryptionManager.decryptField(fieldValue.value, fieldPath);
              const encryptedValue = await encryptionManager.encryptField(decryptedValue, fieldPath);
              
              doc.set(fieldPath, {
                encrypted: true,
                value: encryptedValue,
                algorithm: 'aes-256-gcm',
                lastRotated: new Date()
              });
            }
          } else {
            // Encrypt the field
            const encryptedValue = await encryptionManager.encryptField(fieldValue, fieldPath);
            
            doc.set(fieldPath, {
              encrypted: true,
              value: encryptedValue,
              algorithm: 'aes-256-gcm',
              lastRotated: new Date()
            });
          }
        }
      }
      
      next();
    } catch (error) {
      next(error);
    }
  });

  // Post-find hooks for decryption
  const decryptFields = async function (docs: any[]) {
    if (!docs || docs.length === 0) return;
    
    for (const doc of docs) {
      for (const fieldPath of encryptedFields) {
        const fieldValue = doc.get ? doc.get(fieldPath) : doc[fieldPath];
        
        if (fieldValue && typeof fieldValue === 'object' && fieldValue.encrypted) {
          try {
            const decryptedValue = await encryptionManager.decryptField(fieldValue.value, fieldPath);
            
            if (doc.set) {
              doc.set(fieldPath, decryptedValue);
            } else {
              doc[fieldPath] = decryptedValue;
            }
          } catch (error) {
            console.error(`Failed to decrypt field ${fieldPath}:`, error.message);
            // Keep encrypted value to prevent data loss
          }
        }
      }
    }
  };

  schema.post('find', decryptFields);
  schema.post('findOne', function (doc) {
    if (doc) decryptFields([doc]);
  });
  schema.post('findOneAndUpdate', function (doc) {
    if (doc) decryptFields([doc]);
  });

  // Add encryption metadata to schema
  schema.add({
    _encryptionMeta: {
      type: {
        encryptedFields: [String],
        algorithm: String,
        keyVersion: String,
        tenant: String
      },
      default: () => ({
        encryptedFields,
        algorithm: 'aes-256-gcm',
        keyVersion: encryptionManager.getEncryptionStatus().masterKeyId,
        tenant: tenant || 'default'
      })
    }
  });
}

function shouldRotateField(encryptedField: EncryptedField, rotationInterval: number): boolean {
  if (!encryptedField.lastRotated) return true;
  
  const timeSinceRotation = Date.now() - encryptedField.lastRotated.getTime();
  return timeSinceRotation > rotationInterval;
}

/**
 * Manual encryption utilities for specific use cases
 */
export class DatabaseEncryption {
  /**
   * Encrypt sensitive user data before storage
   */
  static async encryptUserData(userData: {
    email?: string;
    phone?: string;
    ssn?: string;
    address?: any;
    paymentInfo?: any;
  }): Promise<any> {
    const encryptedData = { ...userData };
    
    const sensitiveFields = ['email', 'phone', 'ssn', 'address', 'paymentInfo'];
    
    for (const field of sensitiveFields) {
      if (encryptedData[field]) {
        encryptedData[field] = await encryptionManager.encryptField(encryptedData[field], field);
      }
    }
    
    return encryptedData;
  }

  /**
   * Decrypt sensitive user data after retrieval
   */
  static async decryptUserData(encryptedData: any): Promise<any> {
    const decryptedData = { ...encryptedData };
    
    const sensitiveFields = ['email', 'phone', 'ssn', 'address', 'paymentInfo'];
    
    for (const field of sensitiveFields) {
      if (decryptedData[field]) {
        try {
          decryptedData[field] = await encryptionManager.decryptField(decryptedData[field], field);
        } catch (error) {
          console.error(`Failed to decrypt ${field}:`, error.message);
        }
      }
    }
    
    return decryptedData;
  }

  /**
   * Search encrypted fields (using encrypted search patterns)
   */
  static async searchEncryptedField(
    model: mongoose.Model<any>, 
    fieldName: string, 
    searchValue: string,
    tenant?: string
  ): Promise<any[]> {
    // For demonstration - in production, use deterministic encryption or search indexes
    const encryptedSearch = await encryptionManager.encryptField(searchValue, fieldName);
    
    const query: any = {};
    query[`${fieldName}.value`] = encryptedSearch;
    
    if (tenant) {
      query['_encryptionMeta.tenant'] = tenant;
    }
    
    return model.find(query);
  }

  /**
   * Audit encryption status across collections
   */
  static async auditEncryptionStatus(collections: string[]): Promise<{
    collection: string;
    totalDocuments: number;
    encryptedDocuments: number;
    encryptionRate: number;
    algorithm: string;
  }[]> {
    const results = [];
    
    for (const collectionName of collections) {
      const collection = mongoose.connection.collection(collectionName);
      const totalDocs = await collection.countDocuments();
      const encryptedDocs = await collection.countDocuments({
        '_encryptionMeta': { $exists: true }
      });
      
      results.push({
        collection: collectionName,
        totalDocuments: totalDocs,
        encryptedDocuments: encryptedDocs,
        encryptionRate: totalDocs > 0 ? (encryptedDocs / totalDocs) * 100 : 0,
        algorithm: 'aes-256-gcm'
      });
    }
    
    return results;
  }
}

export default mongooseEncryptionPlugin;

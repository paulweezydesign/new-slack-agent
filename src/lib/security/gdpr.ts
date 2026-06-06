// @ts-nocheck
import { NextRequest, NextResponse } from 'next/server';
import { User } from '@/lib/models/User';
import { AuditLog } from '@/lib/models/AuditLog';
import { Agent, Project, Task, Conversation, Tenant } from '@/lib/models';
import { auditLogger } from './auditLogger';
import { encryptData, generateSecureToken } from '@/lib/encryption';
import connectToDatabase from '@/lib/mongodb';
import * as XLSX from 'xlsx';

export type GDPRRequestType = 'access' | 'portability' | 'rectification' | 'erasure' | 'restriction';

export type DataProcessingPurpose = 
  | 'contract_performance' | 'legitimate_interest' | 'consent' | 'legal_obligation' | 'vital_interests' | 'public_task';

export interface GDPRRequest {
  id: string;
  userId: string;
  tenantId?: string;
  requestType: GDPRRequestType;
  status: 'pending' | 'processing' | 'completed' | 'rejected';
  submittedAt: Date;
  processedAt?: Date;
  completedAt?: Date;
  requestData: Record<string, any>;
  responseData?: Record<string, any>;
  verificationToken?: string;
  verificationExpiresAt?: Date;
  processingNotes?: string;
  legalBasis?: DataProcessingPurpose[];
}

export interface PersonalDataCategory {
  category: string;
  description: string;
  retentionPeriod: number; // days
  legalBasis: DataProcessingPurpose[];
  sensitiveData: boolean;
  automated: boolean;
}

export interface DataExportResult {
  exportId: string;
  userId: string;
  tenantId?: string;
  exportedAt: Date;
  format: 'json' | 'csv' | 'xlsx';
  fileSize: number;
  recordCount: number;
  categories: string[];
  downloadUrl?: string;
  expiresAt: Date;
}

export interface DataDeletionResult {
  deletionId: string;
  userId: string;
  tenantId?: string;
  deletedAt: Date;
  categoriesDeleted: string[];
  recordsDeleted: number;
  retainedCategories: string[];
  retentionReasons: Record<string, string>;
  backupCreated: boolean;
  backupLocation?: string;
}

/**
 * GDPR Compliance Service
 * Handles data subject rights under GDPR
 */
class GDPRService {
  private readonly verificationTokenExpiry = 24 * 60 * 60 * 1000; // 24 hours
  private readonly exportRetentionDays = 30;
  private readonly maxExportSize = 100 * 1024 * 1024; // 100MB
  
  // Data categories and their retention policies
  private readonly dataCategories: PersonalDataCategory[] = [
    {
      category: 'identity',
      description: 'Name, email, identification data',
      retentionPeriod: 2555, // 7 years
      legalBasis: ['contract_performance', 'legal_obligation'],
      sensitiveData: false,
      automated: false
    },
    {
      category: 'authentication',
      description: 'Passwords, MFA settings, login history',
      retentionPeriod: 2555, // 7 years
      legalBasis: ['contract_performance', 'legitimate_interest'],
      sensitiveData: true,
      automated: true
    },
    {
      category: 'profile',
      description: 'User preferences, settings, profile information',
      retentionPeriod: 365, // 1 year after account closure
      legalBasis: ['contract_performance', 'consent'],
      sensitiveData: false,
      automated: false
    },
    {
      category: 'activity',
      description: 'Usage logs, interaction history, analytics',
      retentionPeriod: 365, // 1 year
      legalBasis: ['legitimate_interest'],
      sensitiveData: false,
      automated: true
    },
    {
      category: 'communications',
      description: 'Messages, conversations, support tickets',
      retentionPeriod: 2555, // 7 years
      legalBasis: ['contract_performance', 'legal_obligation'],
      sensitiveData: false,
      automated: false
    },
    {
      category: 'financial',
      description: 'Billing information, payment history, invoices',
      retentionPeriod: 2555, // 7 years
      legalBasis: ['legal_obligation', 'contract_performance'],
      sensitiveData: true,
      automated: true
    },
    {
      category: 'projects',
      description: 'Project data, tasks, deliverables',
      retentionPeriod: 2555, // 7 years
      legalBasis: ['contract_performance', 'legitimate_interest'],
      sensitiveData: false,
      automated: false
    }
  ];

  /**
   * Submit a GDPR request
   */
  async submitGDPRRequest(
    userId: string,
    requestType: GDPRRequestType,
    requestData: Record<string, any> = {},
    tenantId?: string
  ): Promise<GDPRRequest> {
    await connectToDatabase();
    
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const requestId = generateSecureToken(16);
    const verificationToken = generateSecureToken(32);
    const verificationExpiresAt = new Date(Date.now() + this.verificationTokenExpiry);

    const gdprRequest: GDPRRequest = {
      id: requestId,
      userId,
      tenantId: tenantId || user.tenantId,
      requestType,
      status: 'pending',
      submittedAt: new Date(),
      requestData,
      verificationToken,
      verificationExpiresAt,
      legalBasis: this.getLegalBasisForRequest(requestType)
    };

    // Store request (in production, use a dedicated collection)
    // For now, we'll log it as an audit event with special handling
    await auditLogger.logEvent(
      {
        tenantId: tenantId || user.tenantId || 'unknown',
        userId,
        ipAddress: 'system',
        userAgent: 'gdpr-service'
      },
      {
        eventType: 'gdpr_request',
        category: 'compliance',
        severity: 'high',
        description: `GDPR ${requestType} request submitted`,
        metadata: {
          requestId,
          requestType,
          requestData,
          verificationRequired: true
        },
        complianceFlags: ['gdpr', 'data-protection', 'privacy']
      }
    );

    // Send verification email (implement email service)
    await this.sendVerificationEmail(user.email, verificationToken, requestType);

    return gdprRequest;
  }

  /**
   * Verify GDPR request
   */
  async verifyGDPRRequest(
    requestId: string,
    verificationToken: string
  ): Promise<GDPRRequest> {
    // In production, retrieve from database
    // For now, we'll process the request directly if verification passes
    
    const request = await this.getGDPRRequest(requestId);
    if (!request) {
      throw new Error('Request not found');
    }

    if (request.verificationToken !== verificationToken) {
      throw new Error('Invalid verification token');
    }

    if (request.verificationExpiresAt && request.verificationExpiresAt < new Date()) {
      throw new Error('Verification token expired');
    }

    // Mark as processing
    request.status = 'processing';
    request.processedAt = new Date();

    // Process the request based on type
    try {
      switch (request.requestType) {
        case 'access':
          request.responseData = await this.processAccessRequest(request.userId, request.tenantId);
          break;
        case 'portability':
          request.responseData = await this.processPortabilityRequest(request.userId, request.tenantId);
          break;
        case 'rectification':
          request.responseData = await this.processRectificationRequest(request.userId, request.requestData);
          break;
        case 'erasure':
          request.responseData = await this.processErasureRequest(request.userId, request.tenantId);
          break;
        case 'restriction':
          request.responseData = await this.processRestrictionRequest(request.userId, request.requestData);
          break;
      }

      request.status = 'completed';
      request.completedAt = new Date();

    } catch (error) {
      request.status = 'rejected';
      request.processingNotes = error instanceof Error ? error.message : 'Processing failed';
    }

    // Log completion
    await auditLogger.logEvent(
      {
        tenantId: request.tenantId || 'unknown',
        userId: request.userId,
        ipAddress: 'system',
        userAgent: 'gdpr-service'
      },
      {
        eventType: 'gdpr_request',
        category: 'compliance',
        severity: 'high',
        description: `GDPR ${request.requestType} request ${request.status}`,
        metadata: {
          requestId,
          requestType: request.requestType,
          status: request.status,
          processingNotes: request.processingNotes
        },
        complianceFlags: ['gdpr', 'data-protection', 'privacy']
      }
    );

    return request;
  }

  /**
   * Export all personal data for a user (Article 20 - Right to data portability)
   */
  async exportUserData(
    userId: string,
    format: 'json' | 'csv' | 'xlsx' = 'json',
    tenantId?: string
  ): Promise<DataExportResult> {
    await connectToDatabase();
    
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const exportId = generateSecureToken(16);
    const exportData: Record<string, any> = {};
    let totalRecords = 0;

    // Export user data
    exportData.user = await this.exportUserProfile(userId);
    totalRecords += 1;

    // Export authentication data (anonymized)
    exportData.authentication = await this.exportAuthData(userId);
    totalRecords += exportData.authentication.length || 0;

    // Export activity logs
    exportData.activities = await this.exportActivityData(userId, tenantId);
    totalRecords += exportData.activities.length || 0;

    // Export project data if tenant is specified
    if (tenantId) {
      exportData.projects = await this.exportProjectData(userId, tenantId);
      exportData.tasks = await this.exportTaskData(userId, tenantId);
      exportData.conversations = await this.exportConversationData(userId, tenantId);
      
      totalRecords += (exportData.projects.length || 0) + 
                      (exportData.tasks.length || 0) + 
                      (exportData.conversations.length || 0);
    }

    // Create export file
    const exportFile = await this.createExportFile(exportData, format);
    const fileSize = Buffer.byteLength(exportFile, 'utf8');

    if (fileSize > this.maxExportSize) {
      throw new Error('Export data too large. Please contact support for assistance.');
    }

    const result: DataExportResult = {
      exportId,
      userId,
      tenantId,
      exportedAt: new Date(),
      format,
      fileSize,
      recordCount: totalRecords,
      categories: Object.keys(exportData),
      expiresAt: new Date(Date.now() + this.exportRetentionDays * 24 * 60 * 60 * 1000)
    };

    // In production, save the file to secure storage and provide download URL
    // For now, we'll include the data in the response
    (result as any).data = exportData;

    // Log export
    await auditLogger.logDataAccess(
      {
        tenantId: tenantId || user.tenantId || 'unknown',
        userId,
        ipAddress: 'system',
        userAgent: 'gdpr-service'
      },
      'export',
      'user_data',
      userId,
      {
        recordCount: totalRecords,
        exportFormat: format
      }
    );

    return result;
  }

  /**
   * Delete all personal data for a user (Article 17 - Right to erasure)
   */
  async deleteUserData(
    userId: string,
    tenantId?: string,
    retainForLegal: boolean = true
  ): Promise<DataDeletionResult> {
    await connectToDatabase();
    
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const deletionId = generateSecureToken(16);
    let totalDeleted = 0;
    const categoriesDeleted: string[] = [];
    const retainedCategories: string[] = [];
    const retentionReasons: Record<string, string> = {};

    // Create backup before deletion if required
    let backupCreated = false;
    let backupLocation: string | undefined;

    if (retainForLegal) {
      const backup = await this.exportUserData(userId, 'json', tenantId);
      backupCreated = true;
      backupLocation = `legal-backup-${deletionId}`;
      // In production, store backup in secure, immutable storage
    }

    // Delete data by category
    for (const category of this.dataCategories) {
      if (this.shouldDeleteCategory(category, retainForLegal)) {
        const deleted = await this.deleteCategoryData(userId, category.category, tenantId);
        if (deleted > 0) {
          totalDeleted += deleted;
          categoriesDeleted.push(category.category);
        }
      } else {
        retainedCategories.push(category.category);
        retentionReasons[category.category] = this.getRetentionReason(category);
      }
    }

    // Anonymize rather than delete certain records
    await this.anonymizeUserData(userId, tenantId);

    const result: DataDeletionResult = {
      deletionId,
      userId,
      tenantId,
      deletedAt: new Date(),
      categoriesDeleted,
      recordsDeleted: totalDeleted,
      retainedCategories,
      retentionReasons,
      backupCreated,
      backupLocation
    };

    // Log deletion
    await auditLogger.logDataAccess(
      {
        tenantId: tenantId || user.tenantId || 'unknown',
        userId,
        ipAddress: 'system',
        userAgent: 'gdpr-service'
      },
      'delete',
      'user_data',
      userId,
      {
        recordCount: totalDeleted,
        categoriesDeleted,
        retainedCategories,
        backupCreated
      }
    );

    return result;
  }

  /**
   * Get data processing information for a user
   */
  async getDataProcessingInfo(userId: string): Promise<{
    categories: PersonalDataCategory[];
    purposes: DataProcessingPurpose[];
    retentionPolicies: Record<string, string>;
    thirdPartySharing: string[];
    userRights: string[];
  }> {
    return {
      categories: this.dataCategories,
      purposes: ['contract_performance', 'legitimate_interest', 'legal_obligation'],
      retentionPolicies: this.dataCategories.reduce((acc, cat) => {
        acc[cat.category] = `${cat.retentionPeriod} days`;
        return acc;
      }, {} as Record<string, string>),
      thirdPartySharing: ['Payment processors', 'Email service providers', 'Analytics services'],
      userRights: [
        'Right of access',
        'Right to rectification',
        'Right to erasure',
        'Right to restrict processing',
        'Right to data portability',
        'Right to object'
      ]
    };
  }

  // Private helper methods

  private async getGDPRRequest(requestId: string): Promise<GDPRRequest | null> {
    // In production, retrieve from dedicated GDPR requests collection
    // For now, return null as we're using audit logs for storage
    return null;
  }

  private getLegalBasisForRequest(requestType: GDPRRequestType): DataProcessingPurpose[] {
    switch (requestType) {
      case 'access':
      case 'portability':
        return ['contract_performance', 'legitimate_interest'];
      case 'rectification':
        return ['contract_performance'];
      case 'erasure':
        return ['consent'];
      case 'restriction':
        return ['legitimate_interest'];
      default:
        return ['legitimate_interest'];
    }
  }

  private async sendVerificationEmail(
    email: string,
    token: string,
    requestType: string
  ): Promise<void> {
    // Implement email service integration
    console.log(`Verification email sent to ${email} for ${requestType} request. Token: ${token}`);
  }

  private async processAccessRequest(userId: string, tenantId?: string): Promise<any> {
    return this.exportUserData(userId, 'json', tenantId);
  }

  private async processPortabilityRequest(userId: string, tenantId?: string): Promise<any> {
    return this.exportUserData(userId, 'json', tenantId);
  }

  private async processRectificationRequest(userId: string, requestData: any): Promise<any> {
    // Update user data based on rectification request
    await User.findByIdAndUpdate(userId, requestData.updates);
    return { updated: true, fields: Object.keys(requestData.updates) };
  }

  private async processErasureRequest(userId: string, tenantId?: string): Promise<any> {
    return this.deleteUserData(userId, tenantId);
  }

  private async processRestrictionRequest(userId: string, requestData: any): Promise<any> {
    // Implement data processing restriction
    await User.findByIdAndUpdate(userId, { 
      'securityProfile.requirePasswordChange': true,
      isActive: false 
    });
    return { restricted: true, categories: requestData.categories };
  }

  private async exportUserProfile(userId: string): Promise<any> {
    const user = await User.findById(userId).select('-password -mfa.totpSecret -mfa.backupCodes');
    return user?.toObject();
  }

  private async exportAuthData(userId: string): Promise<any[]> {
    // Export anonymized authentication events
    return AuditLog.find({
      userId,
      category: 'authentication',
      eventType: { $in: ['user_login', 'user_logout'] }
    }).select('eventType timestamp ipAddress -_id').limit(100);
  }

  private async exportActivityData(userId: string, tenantId?: string): Promise<any[]> {
    const filter: any = { userId, category: 'data' };
    if (tenantId) filter.tenantId = tenantId;
    
    return AuditLog.find(filter)
      .select('eventType resource timestamp -_id')
      .limit(1000);
  }

  private async exportProjectData(userId: string, tenantId: string): Promise<any[]> {
    return Project.find({ tenantId, createdBy: userId })
      .select('-__v -updatedAt')
      .lean();
  }

  private async exportTaskData(userId: string, tenantId: string): Promise<any[]> {
    return Task.find({ tenantId, assignedTo: userId })
      .select('-__v -updatedAt')
      .lean();
  }

  private async exportConversationData(userId: string, tenantId: string): Promise<any[]> {
    return Conversation.find({ 
      tenantId,
      $or: [
        { 'participants.userId': userId },
        { createdBy: userId }
      ]
    }).select('-__v -updatedAt').lean();
  }

  private async createExportFile(data: any, format: string): Promise<string> {
    switch (format) {
      case 'json':
        return JSON.stringify(data, null, 2);
      case 'csv':
        // Simple CSV export - in production, use proper CSV library
        return this.convertToCSV(data);
      case 'xlsx':
        const workbook = XLSX.utils.book_new();
        Object.keys(data).forEach(key => {
          const worksheet = XLSX.utils.json_to_sheet(Array.isArray(data[key]) ? data[key] : [data[key]]);
          XLSX.utils.book_append_sheet(workbook, worksheet, key);
        });
        return XLSX.write(workbook, { type: 'string', bookType: 'xlsx' });
      default:
        return JSON.stringify(data, null, 2);
    }
  }

  private convertToCSV(data: any): string {
    // Simple CSV conversion - in production, use proper CSV library
    const lines: string[] = [];
    
    Object.keys(data).forEach(category => {
      lines.push(`\n--- ${category.toUpperCase()} ---`);
      const items = Array.isArray(data[category]) ? data[category] : [data[category]];
      
      if (items.length > 0) {
        const headers = Object.keys(items[0]);
        lines.push(headers.join(','));
        
        items.forEach(item => {
          const values = headers.map(header => 
            JSON.stringify(item[header] || '').replace(/"/g, '""')
          );
          lines.push(values.join(','));
        });
      }
    });
    
    return lines.join('\n');
  }

  private shouldDeleteCategory(category: PersonalDataCategory, retainForLegal: boolean): boolean {
    if (!retainForLegal) return true;
    
    // Don't delete if legal obligation requires retention
    return !category.legalBasis.includes('legal_obligation');
  }

  private async deleteCategoryData(userId: string, category: string, tenantId?: string): Promise<number> {
    let deleted = 0;
    
    switch (category) {
      case 'profile':
        // Clear non-essential profile data
        await User.findByIdAndUpdate(userId, {
          $unset: {
            'metadata.preferences': 1,
            'metadata.settings': 1
          }
        });
        deleted += 1;
        break;
        
      case 'activity':
        // Delete activity logs older than retention period
        const result = await AuditLog.deleteMany({
          userId,
          category: 'data',
          timestamp: { $lt: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000) }
        });
        deleted += result.deletedCount || 0;
        break;
        
      case 'communications':
        if (tenantId) {
          const convResult = await Conversation.deleteMany({ 
            tenantId,
            'participants.userId': userId
          });
          deleted += convResult.deletedCount || 0;
        }
        break;
    }
    
    return deleted;
  }

  private async anonymizeUserData(userId: string, tenantId?: string): Promise<void> {
    // Anonymize instead of deleting certain records for statistical purposes
    const anonymizedEmail = `anonymized-${generateSecureToken(8)}@deleted.local`;
    
    await User.findByIdAndUpdate(userId, {
      email: anonymizedEmail,
      name: 'Deleted User',
      isActive: false,
      $unset: {
        'mfa': 1,
        'securityProfile': 1
      }
    });
  }

  private getRetentionReason(category: PersonalDataCategory): string {
    if (category.legalBasis.includes('legal_obligation')) {
      return 'Legal obligation requires retention';
    }
    if (category.legalBasis.includes('contract_performance')) {
      return 'Contract performance requires retention';
    }
    return 'Legitimate interest requires retention';
  }
}

// Export singleton instance
export const gdprService = new GDPRService();

/**
 * GDPR middleware for handling data subject requests
 */
export function withGDPRCompliance(
  handler: (req: any) => Promise<Response>
) {
  return async (req: any): Promise<Response> => {
    // Add GDPR headers to all responses
    const response = await handler(req);
    
    response.headers.set('X-GDPR-Compliant', '1');
    response.headers.set('X-Data-Controller', 'Dev Agency Platform');
    response.headers.set('X-Privacy-Policy', '/privacy-policy');
    response.headers.set('X-Data-Protection-Officer', 'dpo@devagency.com');
    
    return response;
  };
}

export default gdprService;

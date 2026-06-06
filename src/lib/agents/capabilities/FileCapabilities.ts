// @ts-nocheck
import bcrypt from 'bcryptjs';
import { fileSystemManager, FileMetadata } from '@/lib/filesystem/FileSystemManager';
import { File } from '@/lib/models/File';
import { FileOperation } from '@/lib/models/FileOperation';
import { FileShare } from '@/lib/models/FileShare';
import { auditLogger } from '@/lib/security/auditLogger';
import type { AgentCapability } from '../BaseAgent';

export interface FileOperationContext {
  userId: string;
  agentId: string;
  tenantId: string;
  projectId?: string;
  sessionId?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface FileSearchOptions {
  pattern?: string;
  mimeType?: string;
  tags?: string[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  sizeRange?: {
    min: number;
    max: number;
  };
  sortBy?: 'name' | 'size' | 'date' | 'type';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface FileOperationResult {
  success: boolean;
  data?: any;
  error?: string;
  operationId?: string;
  metadata?: Record<string, any>;
}

export class FileCapabilities {
  private context: FileOperationContext;

  constructor(context: FileOperationContext) {
    this.context = context;
  }

  /**
   * Initialize agent workspace
   */
  async initializeWorkspace(): Promise<FileOperationResult> {
    try {
      await fileSystemManager.initialize();
      const workspacePath = await fileSystemManager.createAgentWorkspace(
        this.context.agentId,
        this.context.tenantId
      );

      return {
        success: true,
        data: { workspacePath },
        metadata: { 
          operation: 'initialize_workspace',
          agentId: this.context.agentId,
          tenantId: this.context.tenantId
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to initialize workspace'
      };
    }
  }

  /**
   * Create a new file
   */
  async createFile(
    path: string,
    content: string | Buffer,
    metadata?: Partial<FileMetadata>
  ): Promise<FileOperationResult> {
    try {
      const fileMetadata = await fileSystemManager.createFile(
        path,
        content,
        metadata || {},
        this.context
      );

      await this.persistFileRecord(fileMetadata, path);

      // Log operation
      await this.logFileOperation('create', fileMetadata.id, path, {
        size: fileMetadata.size,
        mimeType: fileMetadata.mimeType
      });

      return {
        success: true,
        data: fileMetadata,
        operationId: `create_${fileMetadata.id}`,
        metadata: {
          operation: 'create_file',
          fileId: fileMetadata.id,
          path
        }
      };
    } catch (error) {
      await this.logFileOperation('create', '', path, {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create file'
      };
    }
  }

  /**
   * Read file content
   */
  async readFile(path: string): Promise<FileOperationResult> {
    try {
      const { content, metadata } = await fileSystemManager.readFile(path, this.context);

      // Update access count and last accessed time
      await File.findOneAndUpdate(
        { 
          tenantId: this.context.tenantId,
          originalPath: path,
          status: 'active'
        },
        {
          $inc: { accessCount: 1 },
          $set: { lastAccessedAt: new Date() }
        }
      );

      // Log operation
      await this.logFileOperation('read', metadata.id, path, {
        size: metadata.size
      });

      return {
        success: true,
        data: {
          content: content.toString(),
          metadata
        },
        operationId: `read_${metadata.id}`,
        metadata: {
          operation: 'read_file',
          fileId: metadata.id,
          path
        }
      };
    } catch (error) {
      await this.logFileOperation('read', '', path, {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to read file'
      };
    }
  }

  /**
   * Update file content
   */
  async updateFile(
    path: string,
    content: string | Buffer,
    changeDescription?: string
  ): Promise<FileOperationResult> {
    try {
      const existingFile = await this.findActiveFile(path);
      if (!existingFile) {
        throw new Error('File not found');
      }

      const fileMetadata = await fileSystemManager.updateFile(path, content, this.context);

      // Update database record
      const updatedFile = await File.findOneAndUpdate(
        { 
          tenantId: this.context.tenantId,
          originalPath: path,
          status: 'active'
        },
        {
          $set: {
            size: fileMetadata.size,
            hash: fileMetadata.hash,
            checksum: fileMetadata.hash,
            lastModifiedBy: this.context.userId,
            updatedAt: new Date()
          },
          $inc: { version: 1 }
        },
        { new: true }
      );

      if (!updatedFile) {
        throw new Error('File metadata update failed');
      }

      // Log operation
      await this.logFileOperation('write', existingFile.fileId, path, {
        size: fileMetadata.size,
        changeDescription
      });

      return {
        success: true,
        data: fileMetadata,
        operationId: `update_${fileMetadata.id}`,
        metadata: {
          operation: 'update_file',
          fileId: existingFile.fileId,
          path
        }
      };
    } catch (error) {
      await this.logFileOperation('write', '', path, {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update file'
      };
    }
  }

  /**
   * Delete a file
   */
  async deleteFile(path: string): Promise<FileOperationResult> {
    try {
      const existingFile = await this.findActiveFile(path);
      if (!existingFile) {
        throw new Error('File not found');
      }

      await fileSystemManager.deleteFile(path, this.context);

      // Mark as deleted in database
      const fileDoc = await File.findOneAndUpdate(
        { 
          tenantId: this.context.tenantId,
          originalPath: path,
          status: 'active'
        },
        {
          $set: {
            status: 'deleted',
            lastModifiedBy: this.context.userId,
            updatedAt: new Date()
          }
        }
      );

      if (!fileDoc) {
        throw new Error('File metadata delete failed');
      }

      // Log operation
      await this.logFileOperation('delete', existingFile.fileId, path);

      return {
        success: true,
        data: { deleted: true },
        operationId: `delete_${existingFile.fileId}`,
        metadata: {
          operation: 'delete_file',
          fileId: existingFile.fileId,
          path
        }
      };
    } catch (error) {
      await this.logFileOperation('delete', '', path, {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete file'
      };
    }
  }

  /**
   * List files in directory
   */
  async listFiles(
    path: string = '',
    options: FileSearchOptions = {}
  ): Promise<FileOperationResult> {
    try {
      const files = await fileSystemManager.listFiles(path, this.context);

      // Apply search filters
      let filteredFiles = files;

      if (options.pattern) {
        const regex = new RegExp(this.escapeRegex(options.pattern), 'i');
        filteredFiles = filteredFiles.filter(file => regex.test(file.filename));
      }

      if (options.mimeType) {
        filteredFiles = filteredFiles.filter(file => file.mimeType === options.mimeType);
      }

      if (options.tags && options.tags.length > 0) {
        filteredFiles = filteredFiles.filter(file => 
          options.tags!.some(tag => file.tags.includes(tag))
        );
      }

      if (options.sizeRange) {
        filteredFiles = filteredFiles.filter(file => 
          file.size >= (options.sizeRange!.min || 0) &&
          file.size <= (options.sizeRange!.max || Infinity)
        );
      }

      if (options.dateRange) {
        filteredFiles = filteredFiles.filter(file => 
          file.createdAt >= options.dateRange!.start &&
          file.createdAt <= options.dateRange!.end
        );
      }

      // Sort files
      if (options.sortBy) {
        filteredFiles.sort((a, b) => {
          let aValue, bValue;
          
          switch (options.sortBy) {
            case 'name':
              aValue = a.filename.toLowerCase();
              bValue = b.filename.toLowerCase();
              break;
            case 'size':
              aValue = a.size;
              bValue = b.size;
              break;
            case 'date':
              aValue = a.createdAt.getTime();
              bValue = b.createdAt.getTime();
              break;
            case 'type':
              aValue = a.mimeType;
              bValue = b.mimeType;
              break;
            default:
              aValue = a.filename.toLowerCase();
              bValue = b.filename.toLowerCase();
          }

          if (aValue < bValue) return options.sortOrder === 'desc' ? 1 : -1;
          if (aValue > bValue) return options.sortOrder === 'desc' ? -1 : 1;
          return 0;
        });
      }

      // Apply pagination
      const totalFiles = filteredFiles.length;
      const offset = options.offset || 0;
      const limit = options.limit || 50;
      const paginatedFiles = filteredFiles.slice(offset, offset + limit);

      return {
        success: true,
        data: {
          files: paginatedFiles,
          pagination: {
            total: totalFiles,
            offset,
            limit,
            hasMore: offset + limit < totalFiles
          }
        },
        metadata: {
          operation: 'list_files',
          path,
          totalFiles
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to list files'
      };
    }
  }

  /**
   * Copy a file
   */
  async copyFile(sourcePath: string, destinationPath: string): Promise<FileOperationResult> {
    try {
      const sourceFile = await this.findActiveFile(sourcePath);
      if (!sourceFile) {
        throw new Error('Source file not found');
      }

      // Read source file
      const { content, metadata } = await fileSystemManager.readFile(sourcePath, this.context);

      // Create destination file
      const newMetadata = await fileSystemManager.createFile(
        destinationPath,
        content,
        {
          permissions: metadata.permissions,
          tags: [...metadata.tags, 'copy']
        },
        this.context
      );

      await this.persistFileRecord(newMetadata, destinationPath);

      // Log operation
      await this.logFileOperation('copy', newMetadata.id, destinationPath, {
        sourcePath,
        destinationPath
      });

      return {
        success: true,
        data: newMetadata,
        operationId: `copy_${newMetadata.id}`,
        metadata: {
          operation: 'copy_file',
          fileId: newMetadata.id,
          sourcePath,
          destinationPath
        }
      };
    } catch (error) {
      await this.logFileOperation('copy', '', destinationPath, {
        error: error instanceof Error ? error.message : 'Unknown error',
        sourcePath,
        destinationPath
      });

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to copy file'
      };
    }
  }

  /**
   * Get file system statistics
   */
  async getStats(): Promise<FileOperationResult> {
    try {
      const stats = await fileSystemManager.getStats({
        tenantId: this.context.tenantId,
        agentId: this.context.agentId,
        projectId: this.context.projectId
      });

      return {
        success: true,
        data: stats,
        metadata: {
          operation: 'get_stats',
          agentId: this.context.agentId
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get file system statistics'
      };
    }
  }

  /**
   * Share a file
   */
  async shareFile(
    path: string,
    shareWith: Array<{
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
    }>,
    options: {
      shareType: 'internal' | 'external' | 'public' | 'temporary';
      accessLevel: 'view' | 'edit' | 'full';
      expiresAt?: Date;
      password?: string;
    }
  ): Promise<FileOperationResult> {
    try {
      // Find file in database
      const fileDoc = await File.findOne({
        tenantId: this.context.tenantId,
        originalPath: path,
        status: 'active'
      });

      if (!fileDoc) {
        throw new Error('File not found');
      }

      const shareId = this.createShareId();
      const passwordHash = options.password
        ? await bcrypt.hash(options.password, 12)
        : undefined;

      // Create share record
      const shareDoc = new FileShare({
        shareId,
        tenantId: this.context.tenantId,
        fileId: fileDoc.fileId,
        sharedBy: this.context.userId,
        sharedWith: shareWith,
        shareType: options.shareType,
        accessLevel: options.accessLevel,
        expiresAt: options.expiresAt,
        shareUrl: this.createShareUrl(shareId),
        password: passwordHash,
        isActive: true,
        downloadCount: 0,
        viewCount: 0,
        allowComments: false,
        allowVersionHistory: false,
        allowDownload: true,
        requireAuth: options.shareType !== 'public',
        notificationSettings: {
          onAccess: false,
          onDownload: false,
          onComment: false,
          onExpiry: true
        },
        accessLog: [],
        metadata: {},
        tags: []
      });

      await shareDoc.save();

      // Log operation
      await this.logFileOperation('share', fileDoc.fileId, path, {
        shareId: shareDoc.shareId,
        shareType: options.shareType,
        accessLevel: options.accessLevel
      });

      return {
        success: true,
        data: {
          shareId: shareDoc.shareId,
          shareUrl: shareDoc.shareUrl,
          expiresAt: shareDoc.expiresAt
        },
        operationId: `share_${shareDoc.shareId}`,
        metadata: {
          operation: 'share_file',
          fileId: fileDoc.fileId,
          path
        }
      };
    } catch (error) {
      await this.logFileOperation('share', '', path, {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to share file'
      };
    }
  }

  /**
   * Search files
   */
  async searchFiles(query: string, options: FileSearchOptions = {}): Promise<FileOperationResult> {
    try {
      const searchFilters: any = {
        tenantId: this.context.tenantId,
        status: 'active'
      };

      if (this.context.agentId) {
        searchFilters.agentId = this.context.agentId;
      }

      if (this.context.projectId) {
        searchFilters.projectId = this.context.projectId;
      }

      // Add text search
      if (query) {
        const escapedQuery = this.escapeRegex(query);
        searchFilters.$or = [
          { filename: { $regex: escapedQuery, $options: 'i' } },
          { tags: { $regex: escapedQuery, $options: 'i' } },
          { 'metadata.description': { $regex: escapedQuery, $options: 'i' } }
        ];
      }

      // Add additional filters
      if (options.mimeType) {
        searchFilters.mimeType = options.mimeType;
      }

      if (options.tags && options.tags.length > 0) {
        searchFilters.tags = { $in: options.tags };
      }

      if (options.sizeRange) {
        searchFilters.size = { $gte: options.sizeRange.min ?? 0 };
        if (Number.isFinite(options.sizeRange.max)) {
          searchFilters.size.$lte = options.sizeRange.max;
        }
      }

      if (options.dateRange) {
        searchFilters.createdAt = {
          $gte: options.dateRange.start,
          $lte: options.dateRange.end
        };
      }

      // Build sort criteria
      const sortCriteria: any = {};
      if (options.sortBy) {
        const sortField = this.mapSearchSortField(options.sortBy);
        sortCriteria[sortField] = options.sortOrder === 'desc' ? -1 : 1;
      } else {
        sortCriteria.createdAt = -1;
      }

      // Execute search
      const files = await File.find(searchFilters)
        .sort(sortCriteria)
        .limit(options.limit || 50)
        .skip(options.offset || 0)
        .lean();

      const totalFiles = await File.countDocuments(searchFilters);

      return {
        success: true,
        data: {
          files,
          pagination: {
            total: totalFiles,
            offset: options.offset || 0,
            limit: options.limit || 50,
            hasMore: (options.offset || 0) + (options.limit || 50) < totalFiles
          }
        },
        metadata: {
          operation: 'search_files',
          query,
          totalFiles
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to search files'
      };
    }
  }

  /**
   * Get file capabilities for agent
   */
  static getCapabilities(): AgentCapability[] {
    return [
      {
        name: 'file_create',
        description: 'Create new files in the agent workspace',
        parameters: {
          path: 'string',
          content: 'string|Buffer',
          metadata: 'object'
        }
      },
      {
        name: 'file_read',
        description: 'Read file content from the agent workspace',
        parameters: {
          path: 'string'
        }
      },
      {
        name: 'file_update',
        description: 'Update existing files in the agent workspace',
        parameters: {
          path: 'string',
          content: 'string|Buffer',
          changeDescription: 'string'
        }
      },
      {
        name: 'file_delete',
        description: 'Delete files from the agent workspace',
        parameters: {
          path: 'string'
        }
      },
      {
        name: 'file_list',
        description: 'List files in the agent workspace',
        parameters: {
          path: 'string',
          options: 'FileSearchOptions'
        }
      },
      {
        name: 'file_copy',
        description: 'Copy files within the agent workspace',
        parameters: {
          sourcePath: 'string',
          destinationPath: 'string'
        }
      },
      {
        name: 'file_share',
        description: 'Share files with other agents or users',
        parameters: {
          path: 'string',
          shareWith: 'array',
          options: 'object'
        }
      },
      {
        name: 'file_search',
        description: 'Search for files in the agent workspace',
        parameters: {
          query: 'string',
          options: 'FileSearchOptions'
        }
      },
      {
        name: 'file_stats',
        description: 'Get file system statistics for the agent',
        parameters: {}
      }
    ];
  }

  private async persistFileRecord(fileMetadata: FileMetadata, physicalPath: string): Promise<void> {
    const fileDoc = new File({
      fileId: fileMetadata.id,
      tenantId: this.context.tenantId,
      projectId: this.context.projectId,
      agentId: this.context.agentId,
      filename: fileMetadata.filename,
      originalPath: fileMetadata.originalPath,
      physicalPath,
      size: fileMetadata.size,
      mimeType: fileMetadata.mimeType,
      hash: fileMetadata.hash,
      checksum: fileMetadata.hash,
      createdBy: this.context.userId,
      lastModifiedBy: this.context.userId,
      permissions: fileMetadata.permissions,
      tags: fileMetadata.tags,
      status: 'active',
      version: fileMetadata.version,
      isCurrentVersion: true,
      accessCount: 0
    });

    await fileDoc.save();
  }

  private async findActiveFile(path: string): Promise<any> {
    return File.findOne({
      tenantId: this.context.tenantId,
      originalPath: path,
      status: 'active'
    });
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  private createShareId(): string {
    return `share_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  }

  private createShareUrl(shareId: string): string {
    return `/shared/${shareId}`;
  }

  private mapSearchSortField(sortBy: NonNullable<FileSearchOptions['sortBy']>): string {
    const sortFields: Record<NonNullable<FileSearchOptions['sortBy']>, string> = {
      name: 'filename',
      size: 'size',
      date: 'createdAt',
      type: 'mimeType'
    };

    return sortFields[sortBy];
  }

  /**
   * Log file operation
   */
  private async logFileOperation(
    operation: string,
    fileId: string,
    path: string,
    metadata: Record<string, any> = {}
  ): Promise<void> {
    try {
      const operationDoc = new FileOperation({
        operationId: `${operation}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        tenantId: this.context.tenantId,
        fileId,
        userId: this.context.userId,
        agentId: this.context.agentId,
        projectId: this.context.projectId,
        operation: operation as any,
        status: metadata.error ? 'failed' : 'completed',
        filePath: path,
        metadata,
        error: metadata.error ? {
          code: 'OPERATION_ERROR',
          message: metadata.error,
          timestamp: new Date()
        } : undefined,
        duration: 0,
        ipAddress: this.context.ipAddress,
        userAgent: this.context.userAgent,
        sessionId: this.context.sessionId,
        auditTrail: [{
          timestamp: new Date(),
          action: operation,
          details: `File ${operation} operation on ${path}`,
          performedBy: this.context.userId
        }],
        tags: [],
        priority: 'medium',
        retryCount: 0,
        maxRetries: 3,
        completedAt: new Date()
      });

      await operationDoc.save();

      // Also log to audit system
      await auditLogger.logEvent(
        {
          tenantId: this.context.tenantId,
          userId: this.context.userId,
          ipAddress: this.context.ipAddress || 'unknown',
          userAgent: this.context.userAgent || 'agent',
          method: operation.toUpperCase(),
          endpoint: path
        },
        {
          eventType: 'file_operation',
          category: 'filesystem',
          severity: metadata.error ? 'error' : 'info',
          description: `File ${operation} operation`,
          metadata: {
            agentId: this.context.agentId,
            projectId: this.context.projectId,
            fileId,
            ...metadata
          }
        }
      );
    } catch (error) {
      console.error('Failed to log file operation:', error);
    }
  }
}

export default FileCapabilities;

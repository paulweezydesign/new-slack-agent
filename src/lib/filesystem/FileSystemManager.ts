// @ts-nocheck
import { promises as fs } from 'fs';
import path from 'path';
import { createHash } from 'crypto';
import { auditLogger } from '@/lib/security/auditLogger';
import { validateTenantAccess } from '@/lib/database/isolatedQuery';

export interface FileSystemConfig {
  baseWorkspaceDir: string;
  maxFileSize: number;
  allowedExtensions: string[];
  blockedExtensions: string[];
  maxDirectoryDepth: number;
  quotaPerAgent: number; // bytes
  quotaPerTenant: number; // bytes
  enableVersioning: boolean;
  maxVersionsPerFile: number;
  enableBackups: boolean;
  backupRetentionDays: number;
}

export interface FileMetadata {
  id: string;
  filename: string;
  originalPath: string;
  size: number;
  mimeType: string;
  hash: string;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  tenantId: string;
  projectId?: string;
  agentId?: string;
  permissions: FilePermissions;
  tags: string[];
  isDeleted: boolean;
  version: number;
  parentVersionId?: string;
}

export interface FilePermissions {
  owner: string;
  group?: string;
  read: string[]; // user/agent IDs
  write: string[]; // user/agent IDs
  execute: string[]; // user/agent IDs
  inherit: boolean;
  public: boolean;
}

export interface FileOperation {
  type: 'create' | 'read' | 'write' | 'delete' | 'copy' | 'move' | 'chmod';
  path: string;
  userId: string;
  agentId?: string;
  tenantId: string;
  projectId?: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

export interface FileSystemStats {
  totalFiles: number;
  totalSize: number;
  usedQuota: number;
  availableQuota: number;
  filesByType: Record<string, number>;
  recentOperations: FileOperation[];
}

export class FileSystemManager {
  private config: FileSystemConfig;
  private operationLog: FileOperation[] = [];

  constructor(config: FileSystemConfig) {
    this.config = config;
  }

  /**
   * Initialize file system with proper directory structure
   */
  async initialize(): Promise<void> {
    try {
      // Create base workspace directory
      await fs.mkdir(this.config.baseWorkspaceDir, { recursive: true });
      
      // Create subdirectories
      const subdirs = ['agents', 'projects', 'shared', 'temp', 'backups', 'versions'];
      for (const subdir of subdirs) {
        await fs.mkdir(path.join(this.config.baseWorkspaceDir, subdir), { recursive: true });
      }
      
      console.log('File system initialized successfully');
    } catch (error) {
      console.error('Failed to initialize file system:', error);
      throw new Error(`File system initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Create a secure sandboxed workspace for an agent
   */
  async createAgentWorkspace(agentId: string, tenantId: string): Promise<string> {
    this.validateIdentifiers(agentId, tenantId);
    
    const workspacePath = path.join(this.config.baseWorkspaceDir, 'agents', tenantId, agentId);
    
    try {
      await fs.mkdir(workspacePath, { recursive: true });
      
      // Create standard workspace structure
      const workspaceDirs = ['input', 'output', 'temp', 'configs', 'logs'];
      for (const dir of workspaceDirs) {
        await fs.mkdir(path.join(workspacePath, dir), { recursive: true });
      }
      
      await this.logOperation({
        type: 'create',
        path: workspacePath,
        userId: 'system',
        agentId,
        tenantId,
        timestamp: new Date(),
        metadata: { operation: 'create_workspace' }
      });
      
      return workspacePath;
    } catch (error) {
      throw new Error(`Failed to create agent workspace: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Create a project workspace
   */
  async createProjectWorkspace(projectId: string, tenantId: string): Promise<string> {
    this.validateIdentifiers(projectId, tenantId);
    
    const workspacePath = path.join(this.config.baseWorkspaceDir, 'projects', tenantId, projectId);
    
    try {
      await fs.mkdir(workspacePath, { recursive: true });
      
      // Create project structure
      const projectDirs = ['src', 'assets', 'docs', 'configs', 'outputs', 'shared'];
      for (const dir of projectDirs) {
        await fs.mkdir(path.join(workspacePath, dir), { recursive: true });
      }
      
      await this.logOperation({
        type: 'create',
        path: workspacePath,
        userId: 'system',
        tenantId,
        projectId,
        timestamp: new Date(),
        metadata: { operation: 'create_project_workspace' }
      });
      
      return workspacePath;
    } catch (error) {
      throw new Error(`Failed to create project workspace: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Securely create a file
   */
  async createFile(
    relativePath: string,
    content: Buffer | string,
    metadata: Partial<FileMetadata>,
    context: { userId: string; agentId?: string; tenantId: string; projectId?: string }
  ): Promise<FileMetadata> {
    const sanitizedPath = this.sanitizePath(relativePath);
    const fullPath = this.resolvePath(sanitizedPath, context);
    
    // Security validations
    await this.validateFileOperation('create', fullPath, context);
    await this.validateFileContent(content, sanitizedPath);
    await this.validateQuota(context, content.length);
    
    try {
      // Ensure directory exists
      await fs.mkdir(path.dirname(fullPath), { recursive: true });
      
      // Write file
      await fs.writeFile(fullPath, content);
      
      // Calculate hash
      const hash = this.calculateHash(content);
      
      // Create metadata
      const fileMetadata: FileMetadata = {
        id: this.generateFileId(),
        filename: path.basename(sanitizedPath),
        originalPath: sanitizedPath,
        size: content.length,
        mimeType: this.getMimeType(sanitizedPath),
        hash,
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: context.userId,
        tenantId: context.tenantId,
        projectId: context.projectId,
        agentId: context.agentId,
        permissions: {
          owner: context.userId,
          read: [context.userId],
          write: [context.userId],
          execute: [],
          inherit: true,
          public: false
        },
        tags: metadata.tags || [],
        isDeleted: false,
        version: 1,
        ...metadata
      };
      
      await this.logOperation({
        type: 'create',
        path: fullPath,
        userId: context.userId,
        agentId: context.agentId,
        tenantId: context.tenantId,
        projectId: context.projectId,
        timestamp: new Date(),
        metadata: { size: content.length, hash }
      });
      
      return fileMetadata;
    } catch (error) {
      throw new Error(`Failed to create file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Securely read a file
   */
  async readFile(
    relativePath: string,
    context: { userId: string; agentId?: string; tenantId: string; projectId?: string }
  ): Promise<{ content: Buffer; metadata: FileMetadata }> {
    const sanitizedPath = this.sanitizePath(relativePath);
    const fullPath = this.resolvePath(sanitizedPath, context);
    
    // Security validations
    await this.validateFileOperation('read', fullPath, context);
    
    try {
      const content = await fs.readFile(fullPath);
      const stats = await fs.stat(fullPath);
      
      // Create basic metadata (in real implementation, this would come from database)
      const metadata: FileMetadata = {
        id: this.generateFileId(),
        filename: path.basename(sanitizedPath),
        originalPath: sanitizedPath,
        size: stats.size,
        mimeType: this.getMimeType(sanitizedPath),
        hash: this.calculateHash(content),
        createdAt: stats.birthtime,
        updatedAt: stats.mtime,
        createdBy: context.userId,
        tenantId: context.tenantId,
        projectId: context.projectId,
        agentId: context.agentId,
        permissions: {
          owner: context.userId,
          read: [context.userId],
          write: [context.userId],
          execute: [],
          inherit: true,
          public: false
        },
        tags: [],
        isDeleted: false,
        version: 1
      };
      
      await this.logOperation({
        type: 'read',
        path: fullPath,
        userId: context.userId,
        agentId: context.agentId,
        tenantId: context.tenantId,
        projectId: context.projectId,
        timestamp: new Date(),
        metadata: { size: content.length }
      });
      
      return { content, metadata };
    } catch (error) {
      throw new Error(`Failed to read file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Securely update a file
   */
  async updateFile(
    relativePath: string,
    content: Buffer | string,
    context: { userId: string; agentId?: string; tenantId: string; projectId?: string }
  ): Promise<FileMetadata> {
    const sanitizedPath = this.sanitizePath(relativePath);
    const fullPath = this.resolvePath(sanitizedPath, context);
    
    // Security validations
    await this.validateFileOperation('write', fullPath, context);
    await this.validateFileContent(content, sanitizedPath);
    await this.validateQuota(context, content.length);
    
    try {
      // Backup existing file if versioning is enabled
      if (this.config.enableVersioning) {
        await this.createFileVersion(fullPath, context);
      }
      
      // Update file
      await fs.writeFile(fullPath, content);
      
      // Calculate new hash
      const hash = this.calculateHash(content);
      
      // Create updated metadata
      const fileMetadata: FileMetadata = {
        id: this.generateFileId(),
        filename: path.basename(sanitizedPath),
        originalPath: sanitizedPath,
        size: content.length,
        mimeType: this.getMimeType(sanitizedPath),
        hash,
        createdAt: new Date(), // Would be fetched from database in real implementation
        updatedAt: new Date(),
        createdBy: context.userId,
        tenantId: context.tenantId,
        projectId: context.projectId,
        agentId: context.agentId,
        permissions: {
          owner: context.userId,
          read: [context.userId],
          write: [context.userId],
          execute: [],
          inherit: true,
          public: false
        },
        tags: [],
        isDeleted: false,
        version: 1 // Would be incremented in real implementation
      };
      
      await this.logOperation({
        type: 'write',
        path: fullPath,
        userId: context.userId,
        agentId: context.agentId,
        tenantId: context.tenantId,
        projectId: context.projectId,
        timestamp: new Date(),
        metadata: { size: content.length, hash }
      });
      
      return fileMetadata;
    } catch (error) {
      throw new Error(`Failed to update file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Securely delete a file
   */
  async deleteFile(
    relativePath: string,
    context: { userId: string; agentId?: string; tenantId: string; projectId?: string }
  ): Promise<void> {
    const sanitizedPath = this.sanitizePath(relativePath);
    const fullPath = this.resolvePath(sanitizedPath, context);
    
    // Security validations
    await this.validateFileOperation('delete', fullPath, context);
    
    try {
      // Backup file if backups are enabled
      if (this.config.enableBackups) {
        await this.createFileBackup(fullPath, context);
      }
      
      // Delete file
      await fs.unlink(fullPath);
      
      await this.logOperation({
        type: 'delete',
        path: fullPath,
        userId: context.userId,
        agentId: context.agentId,
        tenantId: context.tenantId,
        projectId: context.projectId,
        timestamp: new Date()
      });
    } catch (error) {
      throw new Error(`Failed to delete file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * List files in a directory
   */
  async listFiles(
    relativePath: string,
    context: { userId: string; agentId?: string; tenantId: string; projectId?: string }
  ): Promise<FileMetadata[]> {
    const sanitizedPath = this.sanitizePath(relativePath);
    const fullPath = this.resolvePath(sanitizedPath, context);
    
    // Security validations
    await this.validateFileOperation('read', fullPath, context);
    
    try {
      const entries = await fs.readdir(fullPath, { withFileTypes: true });
      const files: FileMetadata[] = [];
      
      for (const entry of entries) {
        if (entry.isFile()) {
          const filePath = path.join(fullPath, entry.name);
          const stats = await fs.stat(filePath);
          
          files.push({
            id: this.generateFileId(),
            filename: entry.name,
            originalPath: path.join(sanitizedPath, entry.name),
            size: stats.size,
            mimeType: this.getMimeType(entry.name),
            hash: '', // Would be calculated or fetched from database
            createdAt: stats.birthtime,
            updatedAt: stats.mtime,
            createdBy: context.userId,
            tenantId: context.tenantId,
            projectId: context.projectId,
            agentId: context.agentId,
            permissions: {
              owner: context.userId,
              read: [context.userId],
              write: [context.userId],
              execute: [],
              inherit: true,
              public: false
            },
            tags: [],
            isDeleted: false,
            version: 1
          });
        }
      }
      
      return files;
    } catch (error) {
      throw new Error(`Failed to list files: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get file system statistics
   */
  async getStats(context: { tenantId: string; agentId?: string; projectId?: string }): Promise<FileSystemStats> {
    const basePath = context.agentId
      ? path.join(this.config.baseWorkspaceDir, 'agents', context.tenantId, context.agentId)
      : context.projectId
      ? path.join(this.config.baseWorkspaceDir, 'projects', context.tenantId, context.projectId)
      : path.join(this.config.baseWorkspaceDir, 'agents', context.tenantId);
    
    try {
      const stats = await this.calculateDirectoryStats(basePath);
      
      return {
        totalFiles: stats.fileCount,
        totalSize: stats.totalSize,
        usedQuota: stats.totalSize,
        availableQuota: this.config.quotaPerAgent - stats.totalSize,
        filesByType: stats.filesByType,
        recentOperations: this.operationLog.slice(-10)
      };
    } catch (error) {
      throw new Error(`Failed to get file system stats: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Private helper methods

  private validateIdentifiers(id: string, tenantId: string): void {
    if (!id || !tenantId) {
      throw new Error('Invalid identifiers provided');
    }
    
    // Validate format (basic UUID check)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id) || !uuidRegex.test(tenantId)) {
      throw new Error('Invalid identifier format');
    }
  }

  private sanitizePath(inputPath: string): string {
    // Remove dangerous characters and path traversal attempts
    const sanitized = inputPath
      .replace(/\.\./g, '')
      .replace(/[<>:"|?*\x00-\x1f]/g, '')
      .replace(/^\/+/, '')
      .replace(/\/+/g, '/')
      .trim();
    
    if (!sanitized) {
      throw new Error('Invalid file path');
    }
    
    return sanitized;
  }

  private resolvePath(
    relativePath: string,
    context: { agentId?: string; tenantId: string; projectId?: string }
  ): string {
    let basePath: string;
    
    if (context.agentId) {
      basePath = path.join(this.config.baseWorkspaceDir, 'agents', context.tenantId, context.agentId);
    } else if (context.projectId) {
      basePath = path.join(this.config.baseWorkspaceDir, 'projects', context.tenantId, context.projectId);
    } else {
      basePath = path.join(this.config.baseWorkspaceDir, 'shared', context.tenantId);
    }
    
    const fullPath = path.resolve(basePath, relativePath);
    
    // Ensure the resolved path is within the allowed directory
    if (!fullPath.startsWith(basePath)) {
      throw new Error('Path traversal attempt detected');
    }
    
    return fullPath;
  }

  private async validateFileOperation(
    operation: string,
    fullPath: string,
    context: { userId: string; tenantId: string }
  ): Promise<void> {
    // Validate tenant access
    if (!validateTenantAccess(context.tenantId, context.tenantId, 'agent')) {
      throw new Error('Tenant access denied');
    }
    
    // Check directory depth
    const relativePath = path.relative(this.config.baseWorkspaceDir, fullPath);
    const depth = relativePath.split(path.sep).length;
    if (depth > this.config.maxDirectoryDepth) {
      throw new Error('Directory depth exceeded');
    }
    
    // Log security event
    await auditLogger.logSecurity(
      {
        tenantId: context.tenantId,
        userId: context.userId,
        ipAddress: 'filesystem',
        userAgent: 'FileSystemManager',
        method: operation.toUpperCase(),
        endpoint: fullPath
      },
      'file_operation',
      {
        operation,
        path: fullPath,
        allowed: true
      }
    );
  }

  private async validateFileContent(content: Buffer | string, filename: string): Promise<void> {
    const size = content.length;
    
    // Check file size
    if (size > this.config.maxFileSize) {
      throw new Error(`File size exceeds limit: ${size} > ${this.config.maxFileSize}`);
    }
    
    // Check file extension
    const ext = path.extname(filename).toLowerCase();
    
    if (this.config.blockedExtensions.includes(ext)) {
      throw new Error(`File extension not allowed: ${ext}`);
    }
    
    if (this.config.allowedExtensions.length > 0 && !this.config.allowedExtensions.includes(ext)) {
      throw new Error(`File extension not in allowed list: ${ext}`);
    }
    
    // Basic content validation for executable files
    if (['.exe', '.bat', '.sh', '.cmd'].includes(ext)) {
      throw new Error('Executable files are not allowed');
    }
  }

  private async validateQuota(
    context: { tenantId: string; agentId?: string },
    additionalSize: number
  ): Promise<void> {
    const stats = await this.getStats(context);
    
    if (stats.usedQuota + additionalSize > this.config.quotaPerAgent) {
      throw new Error('Agent quota exceeded');
    }
  }

  private calculateHash(content: Buffer | string): string {
    return createHash('sha256').update(content).digest('hex');
  }

  private getMimeType(filename: string): string {
    const ext = path.extname(filename).toLowerCase();
    const mimeTypes: Record<string, string> = {
      '.txt': 'text/plain',
      '.json': 'application/json',
      '.js': 'application/javascript',
      '.ts': 'application/typescript',
      '.html': 'text/html',
      '.css': 'text/css',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.pdf': 'application/pdf',
      '.md': 'text/markdown'
    };
    
    return mimeTypes[ext] || 'application/octet-stream';
  }

  private generateFileId(): string {
    return `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async createFileVersion(filePath: string, context: { tenantId: string; userId: string }): Promise<void> {
    const versionDir = path.join(this.config.baseWorkspaceDir, 'versions', context.tenantId);
    await fs.mkdir(versionDir, { recursive: true });
    
    const versionPath = path.join(versionDir, `${path.basename(filePath)}.${Date.now()}`);
    await fs.copyFile(filePath, versionPath);
  }

  private async createFileBackup(filePath: string, context: { tenantId: string; userId: string }): Promise<void> {
    const backupDir = path.join(this.config.baseWorkspaceDir, 'backups', context.tenantId);
    await fs.mkdir(backupDir, { recursive: true });
    
    const backupPath = path.join(backupDir, `${path.basename(filePath)}.${Date.now()}.backup`);
    await fs.copyFile(filePath, backupPath);
  }

  private async calculateDirectoryStats(dirPath: string): Promise<{
    fileCount: number;
    totalSize: number;
    filesByType: Record<string, number>;
  }> {
    const stats = {
      fileCount: 0,
      totalSize: 0,
      filesByType: {} as Record<string, number>
    };
    
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        
        if (entry.isFile()) {
          const fileStat = await fs.stat(fullPath);
          stats.fileCount++;
          stats.totalSize += fileStat.size;
          
          const ext = path.extname(entry.name).toLowerCase();
          stats.filesByType[ext] = (stats.filesByType[ext] || 0) + 1;
        } else if (entry.isDirectory()) {
          const subStats = await this.calculateDirectoryStats(fullPath);
          stats.fileCount += subStats.fileCount;
          stats.totalSize += subStats.totalSize;
          
          Object.entries(subStats.filesByType).forEach(([ext, count]) => {
            stats.filesByType[ext] = (stats.filesByType[ext] || 0) + count;
          });
        }
      }
    } catch (error) {
      // Directory doesn't exist or can't be accessed
    }
    
    return stats;
  }

  private async logOperation(operation: FileOperation): Promise<void> {
    this.operationLog.push(operation);
    
    // Keep only recent operations in memory
    if (this.operationLog.length > 1000) {
      this.operationLog = this.operationLog.slice(-100);
    }
    
    // Log to audit system
    await auditLogger.logEvent(
      {
        tenantId: operation.tenantId,
        userId: operation.userId,
        ipAddress: 'filesystem',
        userAgent: 'FileSystemManager',
        method: operation.type.toUpperCase(),
        endpoint: operation.path
      },
      {
        eventType: 'file_operation',
        category: 'filesystem',
        severity: 'info',
        description: `File ${operation.type} operation`,
        metadata: {
          agentId: operation.agentId,
          projectId: operation.projectId,
          ...operation.metadata
        }
      }
    );
  }
}

// Default configuration
export const defaultFileSystemConfig: FileSystemConfig = {
  baseWorkspaceDir: process.env.WORKSPACE_DIR || './workspaces',
  maxFileSize: 10 * 1024 * 1024, // 10MB
  allowedExtensions: ['.txt', '.json', '.js', '.ts', '.html', '.css', '.md', '.png', '.jpg', '.jpeg', '.gif', '.pdf'],
  blockedExtensions: ['.exe', '.bat', '.sh', '.cmd', '.ps1', '.dll', '.so'],
  maxDirectoryDepth: 10,
  quotaPerAgent: 100 * 1024 * 1024, // 100MB
  quotaPerTenant: 1024 * 1024 * 1024, // 1GB
  enableVersioning: true,
  maxVersionsPerFile: 10,
  enableBackups: true,
  backupRetentionDays: 30
};

// Create singleton instance
export const fileSystemManager = new FileSystemManager(defaultFileSystemConfig);

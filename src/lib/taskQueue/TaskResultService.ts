// @ts-nocheck
import mongoose from 'mongoose';
import { ITaskResult, TaskResult } from '../models/TaskQueue';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

export interface TaskResultQuery {
  tenantId?: string;
  projectId?: string;
  taskId?: string;
  executionId?: string;
  status?: 'success' | 'failure' | 'partial';
  dateRange?: {
    start: Date;
    end: Date;
  };
  qualityScoreRange?: {
    min: number;
    max: number;
  };
  tags?: string[];
  limit?: number;
  offset?: number;
  sortBy?: 'createdAt' | 'executionTime' | 'qualityScore';
  sortOrder?: 'asc' | 'desc';
}

export interface ResultArtifact {
  type: 'file' | 'code' | 'documentation' | 'test' | 'report' | 'image' | 'data';
  name: string;
  content: any;
  metadata?: Record<string, any>;
}

export interface ResultMetrics {
  executionTime: number;
  resourceUsage: {
    cpu: number;
    memory: number;
    network?: number;
    storage?: number;
  };
  qualityScore?: number;
  customMetrics?: Record<string, number>;
}

export interface ResultAnalytics {
  totalResults: number;
  successRate: number;
  averageExecutionTime: number;
  averageQualityScore: number;
  resourceUtilization: {
    avgCpu: number;
    avgMemory: number;
    peakCpu: number;
    peakMemory: number;
  };
  topErrorTypes: Array<{
    error: string;
    count: number;
    percentage: number;
  }>;
  performanceTrends: Array<{
    date: Date;
    successRate: number;
    avgExecutionTime: number;
    avgQualityScore: number;
  }>;
}

export class TaskResultService {
  private static instance: TaskResultService;
  private artifactStoragePath: string;

  private constructor() {
    this.artifactStoragePath = process.env.ARTIFACT_STORAGE_PATH || './storage/artifacts';
    this.ensureStorageDirectory();
  }

  static getInstance(): TaskResultService {
    if (!TaskResultService.instance) {
      TaskResultService.instance = new TaskResultService();
    }
    return TaskResultService.instance;
  }

  /**
   * Store a task result with artifacts
   */
  async storeResult(
    taskId: string,
    executionId: string,
    status: 'success' | 'failure' | 'partial',
    output: any,
    artifacts: ResultArtifact[] = [],
    metrics: ResultMetrics,
    logs: Array<{
      timestamp: Date;
      level: 'debug' | 'info' | 'warn' | 'error';
      message: string;
      source: string;
      context?: Record<string, any>;
    }> = []
  ): Promise<ITaskResult> {
    const resultId = this.generateResultId();

    // Store artifacts to file system
    const storedArtifacts = await this.storeArtifacts(resultId, artifacts);

    // Create result document
    const result = new TaskResult({
      resultId,
      taskId,
      executionId,
      status,
      output,
      artifacts: storedArtifacts,
      metrics,
      logs,
      createdAt: new Date()
    });

    await result.save();
    return result;
  }

  /**
   * Update an existing result
   */
  async updateResult(
    resultId: string,
    updates: Partial<{
      status: 'success' | 'failure' | 'partial';
      output: any;
      artifacts: ResultArtifact[];
      metrics: Partial<ResultMetrics>;
      logs: any[];
    }>
  ): Promise<ITaskResult | null> {
    const result = await TaskResult.findOne({ resultId });
    if (!result) {
      return null;
    }

    // Handle artifact updates
    if (updates.artifacts) {
      const storedArtifacts = await this.storeArtifacts(resultId, updates.artifacts);
      updates.artifacts = storedArtifacts as any;
    }

    // Merge metrics if provided
    if (updates.metrics) {
      updates.metrics = { ...result.metrics, ...updates.metrics };
    }

    Object.assign(result, updates);
    await result.save();
    return result;
  }

  /**
   * Retrieve a result by ID
   */
  async getResult(resultId: string): Promise<ITaskResult | null> {
    return await TaskResult.findOne({ resultId });
  }

  /**
   * Retrieve results by task ID
   */
  async getResultsByTask(taskId: string): Promise<ITaskResult[]> {
    return await TaskResult.find({ taskId }).sort({ createdAt: -1 });
  }

  /**
   * Retrieve the latest result for a task
   */
  async getLatestResult(taskId: string): Promise<ITaskResult | null> {
    return await TaskResult.findOne({ taskId }).sort({ createdAt: -1 });
  }

  /**
   * Query results with filters and pagination
   */
  async queryResults(query: TaskResultQuery): Promise<{
    results: ITaskResult[];
    totalCount: number;
    hasMore: boolean;
  }> {
    const filter: any = {};

    // Build filter based on query parameters
    if (query.taskId) filter.taskId = query.taskId;
    if (query.executionId) filter.executionId = query.executionId;
    if (query.status) filter.status = query.status;

    if (query.dateRange) {
      filter.createdAt = {
        $gte: query.dateRange.start,
        $lte: query.dateRange.end
      };
    }

    if (query.qualityScoreRange) {
      filter['metrics.qualityScore'] = {
        $gte: query.qualityScoreRange.min,
        $lte: query.qualityScoreRange.max
      };
    }

    // Sorting
    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder === 'asc' ? 1 : -1;
    const sort: any = { [sortBy]: sortOrder };

    // Pagination
    const limit = query.limit || 50;
    const offset = query.offset || 0;

    // Execute query
    const results = await TaskResult.find(filter)
      .sort(sort)
      .limit(limit)
      .skip(offset);

    const totalCount = await TaskResult.countDocuments(filter);
    const hasMore = offset + results.length < totalCount;

    return {
      results,
      totalCount,
      hasMore
    };
  }

  /**
   * Get artifact content
   */
  async getArtifact(resultId: string, artifactName: string): Promise<{
    content: any;
    metadata: Record<string, any>;
  } | null> {
    const result = await this.getResult(resultId);
    if (!result) {
      return null;
    }

    const artifact = result.artifacts.find(a => a.name === artifactName);
    if (!artifact) {
      return null;
    }

    try {
      const content = await fs.readFile(artifact.path, 'utf-8');
      return {
        content: artifact.type === 'data' ? JSON.parse(content) : content,
        metadata: artifact.metadata || {}
      };
    } catch (error) {
      console.error(`Failed to read artifact: ${artifact.path}`, error);
      return null;
    }
  }

  /**
   * Delete a result and its artifacts
   */
  async deleteResult(resultId: string): Promise<boolean> {
    const result = await TaskResult.findOne({ resultId });
    if (!result) {
      return false;
    }

    // Delete artifacts from file system
    await this.deleteArtifacts(result.artifacts);

    // Delete result document
    await TaskResult.deleteOne({ resultId });
    return true;
  }

  /**
   * Cleanup old results based on retention policy
   */
  async cleanupOldResults(retentionDays: number = 30): Promise<{
    deletedCount: number;
    freedSpace: number;
  }> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    const oldResults = await TaskResult.find({
      createdAt: { $lt: cutoffDate }
    });

    let freedSpace = 0;
    
    // Delete artifacts and calculate freed space
    for (const result of oldResults) {
      for (const artifact of result.artifacts) {
        try {
          const stats = await fs.stat(artifact.path);
          freedSpace += stats.size;
          await fs.unlink(artifact.path);
        } catch (error) {
          // Artifact file might already be deleted
        }
      }
    }

    // Delete result documents
    const deleteResult = await TaskResult.deleteMany({
      createdAt: { $lt: cutoffDate }
    });

    return {
      deletedCount: deleteResult.deletedCount || 0,
      freedSpace
    };
  }

  /**
   * Generate analytics for results
   */
  async generateAnalytics(
    tenantId?: string,
    projectId?: string,
    dateRange?: { start: Date; end: Date }
  ): Promise<ResultAnalytics> {
    const filter: any = {};
    
    if (tenantId) filter.tenantId = tenantId;
    if (projectId) filter.projectId = projectId;
    if (dateRange) {
      filter.createdAt = {
        $gte: dateRange.start,
        $lte: dateRange.end
      };
    }

    const pipeline = [
      { $match: filter },
      {
        $group: {
          _id: null,
          totalResults: { $sum: 1 },
          successCount: {
            $sum: { $cond: [{ $eq: ['$status', 'success'] }, 1, 0] }
          },
          totalExecutionTime: { $sum: '$metrics.executionTime' },
          avgQualityScore: { $avg: '$metrics.qualityScore' },
          avgCpu: { $avg: '$metrics.resourceUsage.cpu' },
          avgMemory: { $avg: '$metrics.resourceUsage.memory' },
          maxCpu: { $max: '$metrics.resourceUsage.cpu' },
          maxMemory: { $max: '$metrics.resourceUsage.memory' },
          errors: {
            $push: {
              $cond: [
                { $eq: ['$status', 'failure'] },
                '$output.error',
                null
              ]
            }
          }
        }
      }
    ];

    const [analytics] = await TaskResult.aggregate(pipeline);

    if (!analytics) {
      return {
        totalResults: 0,
        successRate: 0,
        averageExecutionTime: 0,
        averageQualityScore: 0,
        resourceUtilization: {
          avgCpu: 0,
          avgMemory: 0,
          peakCpu: 0,
          peakMemory: 0
        },
        topErrorTypes: [],
        performanceTrends: []
      };
    }

    // Calculate error statistics
    const errors = analytics.errors.filter((e: any) => e !== null);
    const errorCounts = errors.reduce((acc: any, error: string) => {
      acc[error] = (acc[error] || 0) + 1;
      return acc;
    }, {});

    const topErrorTypes = Object.entries(errorCounts)
      .map(([error, count]: [string, any]) => ({
        error,
        count,
        percentage: (count / errors.length) * 100
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Generate performance trends (simplified - group by day)
    const trendsFilter = { ...filter };
    if (!dateRange) {
      // Default to last 30 days for trends
      trendsFilter.createdAt = {
        $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      };
    }

    const trendsPipeline = [
      { $match: trendsFilter },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$createdAt'
            }
          },
          totalCount: { $sum: 1 },
          successCount: {
            $sum: { $cond: [{ $eq: ['$status', 'success'] }, 1, 0] }
          },
          avgExecutionTime: { $avg: '$metrics.executionTime' },
          avgQualityScore: { $avg: '$metrics.qualityScore' }
        }
      },
      { $sort: { _id: 1 } }
    ];

    const trendsData = await TaskResult.aggregate(trendsPipeline);
    
    const performanceTrends = trendsData.map((trend: any) => ({
      date: new Date(trend._id),
      successRate: (trend.successCount / trend.totalCount) * 100,
      avgExecutionTime: trend.avgExecutionTime,
      avgQualityScore: trend.avgQualityScore || 0
    }));

    return {
      totalResults: analytics.totalResults,
      successRate: (analytics.successCount / analytics.totalResults) * 100,
      averageExecutionTime: analytics.totalExecutionTime / analytics.totalResults,
      averageQualityScore: analytics.avgQualityScore || 0,
      resourceUtilization: {
        avgCpu: analytics.avgCpu || 0,
        avgMemory: analytics.avgMemory || 0,
        peakCpu: analytics.maxCpu || 0,
        peakMemory: analytics.maxMemory || 0
      },
      topErrorTypes,
      performanceTrends
    };
  }

  /**
   * Export results to different formats
   */
  async exportResults(
    query: TaskResultQuery,
    format: 'json' | 'csv' | 'xlsx'
  ): Promise<{
    content: Buffer | string;
    filename: string;
    contentType: string;
  }> {
    const { results } = await this.queryResults({ ...query, limit: 10000 });

    switch (format) {
      case 'json':
        return {
          content: JSON.stringify(results, null, 2),
          filename: `task-results-${Date.now()}.json`,
          contentType: 'application/json'
        };

      case 'csv':
        const csv = this.convertToCSV(results);
        return {
          content: csv,
          filename: `task-results-${Date.now()}.csv`,
          contentType: 'text/csv'
        };

      default:
        throw new Error(`Unsupported export format: ${format}`);
    }
  }

  // Private helper methods

  private async ensureStorageDirectory(): Promise<void> {
    try {
      await fs.mkdir(this.artifactStoragePath, { recursive: true });
    } catch (error) {
      console.error('Failed to create artifact storage directory:', error);
    }
  }

  private generateResultId(): string {
    return `result_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async storeArtifacts(
    resultId: string,
    artifacts: ResultArtifact[]
  ): Promise<any[]> {
    const storedArtifacts = [];

    for (const artifact of artifacts) {
      const artifactId = `${resultId}_${artifact.name}_${Date.now()}`;
      const filename = `${artifactId}.${this.getFileExtension(artifact.type)}`;
      const filepath = path.join(this.artifactStoragePath, filename);

      try {
        let content: string;
        if (typeof artifact.content === 'object') {
          content = JSON.stringify(artifact.content, null, 2);
        } else {
          content = String(artifact.content);
        }

        await fs.writeFile(filepath, content, 'utf-8');

        // Calculate file stats
        const stats = await fs.stat(filepath);
        const checksum = crypto
          .createHash('sha256')
          .update(content)
          .digest('hex');

        storedArtifacts.push({
          type: artifact.type,
          name: artifact.name,
          path: filepath,
          size: stats.size,
          checksum,
          metadata: artifact.metadata || {}
        });
      } catch (error) {
        console.error(`Failed to store artifact ${artifact.name}:`, error);
        // Continue with other artifacts
      }
    }

    return storedArtifacts;
  }

  private async deleteArtifacts(artifacts: any[]): Promise<void> {
    for (const artifact of artifacts) {
      try {
        await fs.unlink(artifact.path);
      } catch (error) {
        // File might already be deleted
      }
    }
  }

  private getFileExtension(artifactType: string): string {
    const extensions: Record<string, string> = {
      file: 'txt',
      code: 'txt',
      documentation: 'md',
      test: 'txt',
      report: 'json',
      image: 'png',
      data: 'json'
    };
    
    return extensions[artifactType] || 'txt';
  }

  private convertToCSV(results: ITaskResult[]): string {
    if (results.length === 0) {
      return 'No results found';
    }

    const headers = [
      'resultId',
      'taskId',
      'executionId',
      'status',
      'executionTime',
      'qualityScore',
      'cpuUsage',
      'memoryUsage',
      'createdAt'
    ];

    const rows = results.map(result => [
      result.resultId,
      result.taskId,
      result.executionId,
      result.status,
      result.metrics.executionTime,
      result.metrics.qualityScore || '',
      result.metrics.resourceUsage.cpu,
      result.metrics.resourceUsage.memory,
      result.createdAt.toISOString()
    ]);

    return [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');
  }
}

export const taskResultService = TaskResultService.getInstance();

import { AgentOutput, IAgentOutput } from '@/lib/models/AgentOutput';
import connectToDatabase from '@/lib/mongodb';
import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';

export interface CreateAgentOutputParams {
  tenantId: string;
  projectId: string;
  taskId?: string;
  agentId: string;
  agentName: string;
  agentType: string;
  title: string;
  description: string;
  outputType: 'file' | 'report' | 'analysis' | 'code' | 'documentation' | 'data' | 'image' | 'other';
  fileType?: string;
  mimeType?: string;
  content?: string;
  filePath?: string;
  fileSize?: number;
  fileUrl?: string;
  structuredData?: any;
  tags?: string[];
  isPublic?: boolean;
  processingTime?: number;
  resourcesUsed?: {
    cpuTime?: number;
    memoryUsed?: number;
    apiCalls?: number;
    cost?: number;
  };
  dependencies?: Array<{
    type: 'input' | 'reference' | 'template';
    id: string;
    name: string;
    url?: string;
  }>;
}

export interface UpdateAgentOutputParams {
  outputId: string;
  tenantId: string;
  updates: Partial<IAgentOutput>;
  userId?: string;
  changes?: string;
}

export interface FilterAgentOutputsParams {
  tenantId: string;
  projectId?: string;
  agentId?: string;
  outputType?: string;
  status?: string;
  tags?: string[];
  dateFrom?: Date;
  dateTo?: Date;
  search?: string;
  limit?: number;
  offset?: number;
  sortBy?: 'generatedAt' | 'lastModified' | 'views' | 'downloads' | 'qualityScore';
  sortOrder?: 'asc' | 'desc';
}

export interface OutputAnalytics {
  totalOutputs: number;
  outputsByType: Record<string, number>;
  outputsByAgent: Record<string, number>;
  outputsByStatus: Record<string, number>;
  averageQualityScore: number;
  totalViews: number;
  totalDownloads: number;
  totalShares: number;
  processingTimeStats: {
    average: number;
    min: number;
    max: number;
  };
  resourceUsageStats: {
    totalCost: number;
    totalApiCalls: number;
    averageMemoryUsed: number;
  };
}

export class AgentOutputService {
  private static instance: AgentOutputService;
  private readonly outputStoragePath: string;

  private constructor() {
    this.outputStoragePath = process.env.AGENT_OUTPUT_STORAGE_PATH || './storage/agent-outputs';
    this.ensureStorageDirectory();
  }

  public static getInstance(): AgentOutputService {
    if (!AgentOutputService.instance) {
      AgentOutputService.instance = new AgentOutputService();
    }
    return AgentOutputService.instance;
  }

  private async ensureStorageDirectory(): Promise<void> {
    try {
      await fs.mkdir(this.outputStoragePath, { recursive: true });
    } catch (error) {
      console.error('Failed to create output storage directory:', error);
    }
  }

  public async createOutput(params: CreateAgentOutputParams): Promise<IAgentOutput> {
    await connectToDatabase();

    const outputId = randomUUID();
    const now = new Date();

    // Calculate quality metrics (simplified - could be more sophisticated)
    const qualityMetrics = this.calculateQualityMetrics(params);

    const output = new AgentOutput({
      outputId,
      tenantId: params.tenantId,
      projectId: params.projectId,
      taskId: params.taskId,
      agentId: params.agentId,
      agentName: params.agentName,
      agentType: params.agentType,
      title: params.title,
      description: params.description,
      outputType: params.outputType,
      fileType: params.fileType,
      mimeType: params.mimeType,
      content: params.content,
      filePath: params.filePath,
      fileSize: params.fileSize,
      fileUrl: params.fileUrl,
      structuredData: params.structuredData,
      qualityMetrics,
      status: 'completed',
      isPublic: params.isPublic || false,
      version: 1,
      previousVersions: [],
      tags: params.tags || [],
      collaborators: [],
      views: 0,
      downloads: 0,
      shares: 0,
      feedback: [],
      generatedAt: now,
      lastModified: now,
      processingTime: params.processingTime || 0,
      resourcesUsed: params.resourcesUsed || {},
      dependencies: params.dependencies || [],
      exportHistory: [],
    });

    const savedOutput = await output.save();
    return savedOutput;
  }

  public async updateOutput(params: UpdateAgentOutputParams): Promise<IAgentOutput | null> {
    await connectToDatabase();

    const currentOutput = await AgentOutput.findOne({
      outputId: params.outputId,
      tenantId: params.tenantId,
    });

    if (!currentOutput) {
      return null;
    }

    // Create version history entry if content changed
    if (params.updates.content || params.updates.structuredData) {
      const versionEntry = {
        version: currentOutput.version,
        outputId: currentOutput.outputId,
        timestamp: new Date(),
        changes: params.changes || 'Content updated',
      };

      currentOutput.previousVersions.push(versionEntry);
      currentOutput.version += 1;
    }

    // Update quality metrics if content changed
    if (params.updates.content || params.updates.structuredData) {
      const qualityMetrics = this.calculateQualityMetrics({
        ...currentOutput.toObject(),
        ...params.updates,
      });
      params.updates.qualityMetrics = qualityMetrics;
    }

    params.updates.lastModified = new Date();

    const updatedOutput = await AgentOutput.findOneAndUpdate(
      { outputId: params.outputId, tenantId: params.tenantId },
      { $set: params.updates },
      { new: true }
    );

    return updatedOutput;
  }

  public async getOutput(outputId: string, tenantId: string): Promise<IAgentOutput | null> {
    await connectToDatabase();

    // Increment view count
    await AgentOutput.findOneAndUpdate(
      { outputId, tenantId },
      { $inc: { views: 1 } }
    );

    const output = await AgentOutput.findOne({ outputId, tenantId });
    return output;
  }

  public async getOutputsByAgent(agentId: string, tenantId: string, limit = 50): Promise<IAgentOutput[]> {
    await connectToDatabase();

    const outputs = await AgentOutput.find({
      agentId,
      tenantId,
    })
      .sort({ generatedAt: -1 })
      .limit(limit);

    return outputs;
  }

  public async getOutputsByProject(projectId: string, tenantId: string, limit = 100): Promise<IAgentOutput[]> {
    await connectToDatabase();

    const outputs = await AgentOutput.find({
      projectId,
      tenantId,
    })
      .sort({ generatedAt: -1 })
      .limit(limit);

    return outputs;
  }

  public async filterOutputs(params: FilterAgentOutputsParams): Promise<{
    outputs: IAgentOutput[];
    total: number;
    hasMore: boolean;
  }> {
    await connectToDatabase();

    const query: any = { tenantId: params.tenantId };

    if (params.projectId) query.projectId = params.projectId;
    if (params.agentId) query.agentId = params.agentId;
    if (params.outputType) query.outputType = params.outputType;
    if (params.status) query.status = params.status;
    if (params.tags && params.tags.length > 0) query.tags = { $in: params.tags };

    if (params.dateFrom || params.dateTo) {
      query.generatedAt = {};
      if (params.dateFrom) query.generatedAt.$gte = params.dateFrom;
      if (params.dateTo) query.generatedAt.$lte = params.dateTo;
    }

    if (params.search) {
      query.$text = { $search: params.search };
    }

    const limit = params.limit || 20;
    const offset = params.offset || 0;

    const sortField = params.sortBy || 'generatedAt';
    const sortOrder = params.sortOrder === 'asc' ? 1 : -1;

    let sortOptions: any = {};
    if (sortField === 'qualityScore') {
      sortOptions = { 'qualityMetrics.overallScore': sortOrder };
    } else {
      sortOptions = { [sortField]: sortOrder };
    }

    const [outputs, total] = await Promise.all([
      AgentOutput.find(query)
        .sort(sortOptions)
        .skip(offset)
        .limit(limit),
      AgentOutput.countDocuments(query),
    ]);

    return {
      outputs,
      total,
      hasMore: offset + limit < total,
    };
  }

  public async getOutputAnalytics(tenantId: string, projectId?: string): Promise<OutputAnalytics> {
    await connectToDatabase();

    const matchStage: any = { tenantId };
    if (projectId) matchStage.projectId = projectId;

    const analytics = await AgentOutput.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalOutputs: { $sum: 1 },
          outputsByType: { $push: '$outputType' },
          outputsByAgent: { $push: '$agentId' },
          outputsByStatus: { $push: '$status' },
          averageQualityScore: { $avg: '$qualityMetrics.overallScore' },
          totalViews: { $sum: '$views' },
          totalDownloads: { $sum: '$downloads' },
          totalShares: { $sum: '$shares' },
          processingTimes: { $push: '$processingTime' },
          costs: { $push: '$resourcesUsed.cost' },
          apiCalls: { $push: '$resourcesUsed.apiCalls' },
          memoryUsed: { $push: '$resourcesUsed.memoryUsed' },
        },
      },
    ]);

    if (analytics.length === 0) {
      return {
        totalOutputs: 0,
        outputsByType: {},
        outputsByAgent: {},
        outputsByStatus: {},
        averageQualityScore: 0,
        totalViews: 0,
        totalDownloads: 0,
        totalShares: 0,
        processingTimeStats: { average: 0, min: 0, max: 0 },
        resourceUsageStats: { totalCost: 0, totalApiCalls: 0, averageMemoryUsed: 0 },
      };
    }

    const data = analytics[0];

    // Process aggregated data
    const outputsByType = this.arrayToCountMap(data.outputsByType);
    const outputsByAgent = this.arrayToCountMap(data.outputsByAgent);
    const outputsByStatus = this.arrayToCountMap(data.outputsByStatus);

    const processingTimes = data.processingTimes.filter((t: number) => t > 0);
    const costs = data.costs.filter((c: number) => c > 0);
    const apiCalls = data.apiCalls.filter((a: number) => a > 0);
    const memoryUsages = data.memoryUsed.filter((m: number) => m > 0);

    return {
      totalOutputs: data.totalOutputs,
      outputsByType,
      outputsByAgent,
      outputsByStatus,
      averageQualityScore: Math.round(data.averageQualityScore * 100) / 100,
      totalViews: data.totalViews,
      totalDownloads: data.totalDownloads,
      totalShares: data.totalShares,
      processingTimeStats: {
        average: processingTimes.length > 0 ? processingTimes.reduce((a: number, b: number) => a + b, 0) / processingTimes.length : 0,
        min: processingTimes.length > 0 ? Math.min(...processingTimes) : 0,
        max: processingTimes.length > 0 ? Math.max(...processingTimes) : 0,
      },
      resourceUsageStats: {
        totalCost: costs.reduce((a: number, b: number) => a + b, 0),
        totalApiCalls: apiCalls.reduce((a: number, b: number) => a + b, 0),
        averageMemoryUsed: memoryUsages.length > 0 ? memoryUsages.reduce((a: number, b: number) => a + b, 0) / memoryUsages.length : 0,
      },
    };
  }

  public async exportOutput(outputId: string, tenantId: string, format: string, userId: string): Promise<string> {
    await connectToDatabase();

    const output = await AgentOutput.findOne({ outputId, tenantId });
    if (!output) {
      throw new Error('Output not found');
    }

    const exportId = randomUUID();
    const exportPath = path.join(this.outputStoragePath, tenantId, `${exportId}.${format}`);

    // Create export based on format
    let exportedContent: string;
    switch (format.toLowerCase()) {
      case 'json':
        exportedContent = JSON.stringify(output.toObject(), null, 2);
        break;
      case 'txt':
        exportedContent = this.formatOutputAsText(output);
        break;
      case 'md':
        exportedContent = this.formatOutputAsMarkdown(output);
        break;
      default:
        throw new Error(`Unsupported export format: ${format}`);
    }

    // Ensure directory exists
    await fs.mkdir(path.dirname(exportPath), { recursive: true });

    // Write export file
    await fs.writeFile(exportPath, exportedContent, 'utf8');

    // Update export history
    const exportEntry = {
      id: exportId,
      format,
      exportedAt: new Date(),
      exportedBy: userId,
      downloadUrl: `/api/outputs/${outputId}/exports/${exportId}`,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    };

    await AgentOutput.findOneAndUpdate(
      { outputId, tenantId },
      { $push: { exportHistory: exportEntry } }
    );

    return exportPath;
  }

  public async addFeedback(
    outputId: string,
    tenantId: string,
    userId: string,
    rating: 1 | 2 | 3 | 4 | 5,
    comment?: string
  ): Promise<void> {
    await connectToDatabase();

    const feedbackEntry = {
      id: randomUUID(),
      userId,
      rating,
      comment,
      timestamp: new Date(),
    };

    await AgentOutput.findOneAndUpdate(
      { outputId, tenantId },
      { $push: { feedback: feedbackEntry } }
    );
  }

  public async shareOutput(outputId: string, tenantId: string): Promise<void> {
    await connectToDatabase();

    await AgentOutput.findOneAndUpdate(
      { outputId, tenantId },
      { $inc: { shares: 1 } }
    );
  }

  public async recordDownload(outputId: string, tenantId: string): Promise<void> {
    await connectToDatabase();

    await AgentOutput.findOneAndUpdate(
      { outputId, tenantId },
      { $inc: { downloads: 1 } }
    );
  }

  public async deleteOutput(outputId: string, tenantId: string): Promise<boolean> {
    await connectToDatabase();

    const result = await AgentOutput.deleteOne({ outputId, tenantId });
    return result.deletedCount > 0;
  }

  private calculateQualityMetrics(params: any): {
    completeness: number;
    accuracy: number;
    relevance: number;
    clarity: number;
    overallScore: number;
  } {
    // Simplified quality metrics calculation
    // In a real implementation, this would use more sophisticated analysis
    
    let completeness = 50;
    let accuracy = 80;
    let relevance = 75;
    let clarity = 70;

    // Boost completeness if we have rich content
    if (params.content && params.content.length > 100) completeness += 20;
    if (params.structuredData) completeness += 20;
    if (params.description && params.description.length > 50) completeness += 10;

    // Boost accuracy based on agent type
    if (params.agentType === 'research') accuracy += 10;
    if (params.agentType === 'backend') accuracy += 5;

    // Boost relevance if linked to task
    if (params.taskId) relevance += 15;
    if (params.tags && params.tags.length > 0) relevance += 10;

    // Boost clarity if well-structured
    if (params.structuredData?.summary) clarity += 15;
    if (params.structuredData?.recommendations) clarity += 10;
    if (params.title && params.title.length > 5) clarity += 5;

    // Ensure values are within bounds
    completeness = Math.min(100, Math.max(0, completeness));
    accuracy = Math.min(100, Math.max(0, accuracy));
    relevance = Math.min(100, Math.max(0, relevance));
    clarity = Math.min(100, Math.max(0, clarity));

    const overallScore = Math.round((completeness + accuracy + relevance + clarity) / 4);

    return {
      completeness,
      accuracy,
      relevance,
      clarity,
      overallScore,
    };
  }

  private arrayToCountMap(array: any[]): Record<string, number> {
    return array.reduce((acc, item) => {
      acc[item] = (acc[item] || 0) + 1;
      return acc;
    }, {});
  }

  private formatOutputAsText(output: IAgentOutput): string {
    let content = `Agent Output Report\n`;
    content += `===================\n\n`;
    content += `Title: ${output.title}\n`;
    content += `Description: ${output.description}\n`;
    content += `Agent: ${output.agentName} (${output.agentType})\n`;
    content += `Generated: ${output.generatedAt.toISOString()}\n`;
    content += `Status: ${output.status}\n`;
    content += `Quality Score: ${output.qualityMetrics.overallScore}/100\n\n`;

    if (output.structuredData?.summary) {
      content += `Summary:\n${output.structuredData.summary}\n\n`;
    }

    if (output.content) {
      content += `Content:\n${output.content}\n\n`;
    }

    if (output.structuredData?.findings && output.structuredData.findings.length > 0) {
      content += `Findings:\n`;
      output.structuredData.findings.forEach((finding, index) => {
        content += `${index + 1}. ${finding.title} (${finding.type})\n`;
        content += `   ${finding.description}\n`;
        if (finding.severity) {
          content += `   Severity: ${finding.severity}\n`;
        }
        content += `\n`;
      });
    }

    if (output.structuredData?.recommendations && output.structuredData.recommendations.length > 0) {
      content += `Recommendations:\n`;
      output.structuredData.recommendations.forEach((rec, index) => {
        content += `${index + 1}. ${rec.title} (Priority: ${rec.priority}, Effort: ${rec.effort})\n`;
        content += `   ${rec.description}\n\n`;
      });
    }

    return content;
  }

  private formatOutputAsMarkdown(output: IAgentOutput): string {
    let content = `# ${output.title}\n\n`;
    content += `**Description:** ${output.description}\n\n`;
    content += `**Agent:** ${output.agentName} (${output.agentType})\n`;
    content += `**Generated:** ${output.generatedAt.toISOString()}\n`;
    content += `**Status:** ${output.status}\n`;
    content += `**Quality Score:** ${output.qualityMetrics.overallScore}/100\n\n`;

    if (output.structuredData?.summary) {
      content += `## Summary\n\n${output.structuredData.summary}\n\n`;
    }

    if (output.content) {
      content += `## Content\n\n${output.content}\n\n`;
    }

    if (output.structuredData?.findings && output.structuredData.findings.length > 0) {
      content += `## Findings\n\n`;
      output.structuredData.findings.forEach((finding, index) => {
        content += `### ${index + 1}. ${finding.title}\n\n`;
        content += `**Type:** ${finding.type}\n`;
        if (finding.severity) {
          content += `**Severity:** ${finding.severity}\n`;
        }
        content += `\n${finding.description}\n\n`;
      });
    }

    if (output.structuredData?.recommendations && output.structuredData.recommendations.length > 0) {
      content += `## Recommendations\n\n`;
      output.structuredData.recommendations.forEach((rec, index) => {
        content += `### ${index + 1}. ${rec.title}\n\n`;
        content += `**Priority:** ${rec.priority} | **Effort:** ${rec.effort}\n\n`;
        content += `${rec.description}\n\n`;
      });
    }

    return content;
  }
}

// Client-side interface for QA Agent
// This file contains only types and interfaces that can be used on the client-side

export interface TestCase {
  id: string;
  name: string;
  description: string;
  testType: 'unit' | 'integration' | 'e2e' | 'accessibility' | 'performance' | 'security';
  filePath: string;
  code: string;
  expectedOutcome: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  tags: string[];
  dependencies?: string[];
}

export interface TestResult {
  testCaseId: string;
  status: 'passed' | 'failed' | 'skipped' | 'error';
  executionTime: number;
  output?: string;
  error?: string;
  coverage?: {
    lines: number;
    functions: number;
    branches: number;
    statements: number;
  };
}

export interface TestSuite {
  id: string;
  name: string;
  description: string;
  testCases: TestCase[];
  configuration: {
    timeout: number;
    retries: number;
    parallel: boolean;
    coverage: boolean;
  };
}

export interface BugReport {
  id: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  priority: 'low' | 'medium' | 'high' | 'critical';
  type: 'bug' | 'security' | 'performance' | 'accessibility' | 'usability';
  filePath: string;
  lineNumber?: number;
  reproductionSteps: string[];
  expectedBehavior: string;
  actualBehavior: string;
  environment: {
    os: string;
    browser?: string;
    version?: string;
  };
  status: 'new' | 'assigned' | 'in_progress' | 'resolved' | 'closed';
  createdAt: Date;
  updatedAt: Date;
}

export interface CodeAnalysisResult {
  filePath: string;
  issues: {
    type: 'error' | 'warning' | 'info';
    rule: string;
    message: string;
    line: number;
    column: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
  }[];
  metrics: {
    complexity: number;
    maintainability: number;
    duplicateLines: number;
    codeSmells: number;
    technicalDebt: number;
  };
  suggestions: string[];
}

export interface TestReport {
  id: string;
  timestamp: Date;
  testSuite: string;
  summary: {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
    duration: number;
  };
  results: TestResult[];
  coverage: {
    overall: number;
    files: { [filePath: string]: number };
  };
  bugs: BugReport[];
  recommendations: string[];
}

export interface QAAgentCapability {
  name: string;
  description: string;
  parameters?: any;
}

export interface QAAgentStatus {
  id: string;
  name: string;
  status: 'idle' | 'processing' | 'completed' | 'error';
  currentTask?: string;
  progress?: number;
  lastUpdate: Date;
  capabilities: QAAgentCapability[];
}

export interface QAMetrics {
  overallQualityScore: number;
  testCoverage: number;
  bugCount: number;
  criticalIssues: number;
  securityIssues: number;
  passRate: number;
  riskLevel: string;
}

// API Request/Response types
export interface QATaskRequest {
  taskType: 'code_review' | 'generate_tests' | 'execute_tests' | 'bug_detection' | 'accessibility_audit' | 'performance_analysis' | 'security_audit' | 'generate_report';
  parameters: {
    filePaths?: string[];
    testTypes?: string[];
    scanTypes?: string[];
    urls?: string[];
    reportType?: 'comprehensive' | 'summary' | 'executive';
    format?: 'json' | 'html' | 'pdf';
    [key: string]: any;
  };
}

export interface QATaskResponse {
  taskId: string;
  status: 'accepted' | 'processing' | 'completed' | 'failed';
  result?: any;
  error?: string;
  progress?: number;
  estimatedCompletion?: Date;
}

// Client-side QA Agent interface
export class QAAgentClient {
  private baseUrl = '/api/agents/qa';

  async getStatus(): Promise<QAAgentStatus> {
    const response = await fetch(`${this.baseUrl}/status`);
    if (!response.ok) {
      throw new Error('Failed to get QA agent status');
    }
    return response.json();
  }

  async submitTask(task: QATaskRequest): Promise<QATaskResponse> {
    const response = await fetch(`${this.baseUrl}/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(task),
    });

    if (!response.ok) {
      throw new Error('Failed to submit QA task');
    }
    return response.json();
  }

  async getTaskStatus(taskId: string): Promise<QATaskResponse> {
    const response = await fetch(`${this.baseUrl}/tasks/${taskId}`);
    if (!response.ok) {
      throw new Error('Failed to get task status');
    }
    return response.json();
  }

  async getMetrics(): Promise<QAMetrics> {
    const response = await fetch(`${this.baseUrl}/metrics`);
    if (!response.ok) {
      throw new Error('Failed to get QA metrics');
    }
    return response.json();
  }

  async getBugReports(): Promise<BugReport[]> {
    const response = await fetch(`${this.baseUrl}/bugs`);
    if (!response.ok) {
      throw new Error('Failed to get bug reports');
    }
    return response.json();
  }

  async getTestReports(): Promise<TestReport[]> {
    const response = await fetch(`${this.baseUrl}/reports`);
    if (!response.ok) {
      throw new Error('Failed to get test reports');
    }
    return response.json();
  }

  async downloadReport(reportId: string, format: 'json' | 'html' | 'pdf' = 'json'): Promise<Blob> {
    const response = await fetch(`${this.baseUrl}/reports/${reportId}/download?format=${format}`);
    if (!response.ok) {
      throw new Error('Failed to download report');
    }
    return response.blob();
  }
}
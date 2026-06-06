// @ts-nocheck
import { BaseAgent, type AgentCapability, type AgentTask, type AgentContext } from './BaseAgent';
// import { promises as fs } from 'fs';
// import path from 'path';
// import { spawn } from 'child_process';
// import { promisify } from 'util';

// Conditional imports for Node.js modules (server-side only)
let fs: any, path: any, spawn: any, promisify: any;
if (typeof window === 'undefined') {
  // Server-side imports
  fs = require('fs').promises;
  path = require('path');
  spawn = require('child_process').spawn;
  promisify = require('util').promisify;
}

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

export interface QAWorkspace {
  projectPath: string;
  testDirectory: string;
  reportDirectory: string;
  coverageDirectory: string;
  configFiles: {
    jest?: string;
    eslint?: string;
    prettier?: string;
    typescript?: string;
  };
}

export class QAAgent extends BaseAgent {
  private workspace: QAWorkspace;
  private testSuites: Map<string, TestSuite> = new Map();
  private bugReports: Map<string, BugReport> = new Map();
  private testReports: Map<string, TestReport> = new Map();

  constructor(
    id: string,
    name: string,
    capabilities: AgentCapability[],
    context: AgentContext,
    config: any = {}
  ) {
    const qaCapabilities: AgentCapability[] = [
      {
        name: 'code_review',
        description: 'Perform automated code reviews and static analysis',
        parameters: { supportedLanguages: ['typescript', 'javascript', 'react'] }
      },
      {
        name: 'test_generation',
        description: 'Generate unit, integration, and e2e tests',
        parameters: { frameworks: ['jest', 'cypress', 'playwright'] }
      },
      {
        name: 'bug_detection',
        description: 'Detect and report bugs, security vulnerabilities, and performance issues',
        parameters: { scanTypes: ['static', 'dynamic', 'security'] }
      },
      {
        name: 'test_execution',
        description: 'Execute test suites and generate reports',
        parameters: { parallel: true, coverage: true }
      },
      {
        name: 'accessibility_testing',
        description: 'Test for accessibility compliance (WCAG, Section 508)',
        parameters: { standards: ['WCAG2.1', 'Section508'] }
      },
      {
        name: 'performance_testing',
        description: 'Analyze performance and identify bottlenecks',
        parameters: { metrics: ['loadTime', 'memoryUsage', 'cpuUsage'] }
      },
      {
        name: 'security_testing',
        description: 'Perform security audits and vulnerability assessments',
        parameters: { scanTypes: ['SAST', 'DAST', 'dependency'] }
      },
      {
        name: 'quality_reporting',
        description: 'Generate comprehensive quality reports and metrics',
        parameters: { formats: ['html', 'json', 'xml', 'pdf'] }
      },
      ...capabilities
    ];

    super(id, name, 'qa', qaCapabilities, context, config);

    this.workspace = this.initializeWorkspace();
  }

  private initializeWorkspace(): QAWorkspace {
    const projectPath = this.context.workingDirectory || process.cwd();
    const testDirectory = path ? path.join(projectPath, 'qa-tests') : `${projectPath}/qa-tests`;
    const reportDirectory = path ? path.join(projectPath, 'qa-reports') : `${projectPath}/qa-reports`;
    const coverageDirectory = path ? path.join(projectPath, 'qa-coverage') : `${projectPath}/qa-coverage`;

    return {
      projectPath,
      testDirectory,
      reportDirectory,
      coverageDirectory,
      configFiles: {
        jest: path ? path.join(projectPath, 'jest.config.js') : `${projectPath}/jest.config.js`,
        eslint: path ? path.join(projectPath, 'eslint.config.js') : `${projectPath}/eslint.config.js`,
        prettier: path ? path.join(projectPath, '.prettierrc') : `${projectPath}/.prettierrc`,
        typescript: path ? path.join(projectPath, 'tsconfig.json') : `${projectPath}/tsconfig.json`
      }
    };
  }

  protected async executeTask(task: AgentTask): Promise<void> {
    task.status = 'in_progress';
    
    try {
      switch (task.title) {
        case 'code_review':
          await this.performCodeReview(task);
          break;
        case 'generate_tests':
          await this.generateTests(task);
          break;
        case 'execute_tests':
          await this.executeTests(task);
          break;
        case 'bug_detection':
          await this.detectBugs(task);
          break;
        case 'accessibility_audit':
          await this.performAccessibilityAudit(task);
          break;
        case 'performance_analysis':
          await this.performanceAnalysis(task);
          break;
        case 'security_audit':
          await this.performSecurityAudit(task);
          break;
        case 'generate_report':
          await this.generateReport(task);
          break;
        default:
          throw new Error(`Unknown task type: ${task.title}`);
      }

      task.status = 'completed';
      task.completedAt = new Date();
    } catch (error) {
      task.status = 'failed';
      task.error = error instanceof Error ? error.message : 'Unknown error';
      throw error;
    }
  }

  private async performCodeReview(task: AgentTask): Promise<void> {
    const { filePaths, rules } = task.description ? JSON.parse(task.description) : {};
    const results: CodeAnalysisResult[] = [];

    await this.ensureWorkspaceDirectories();

    for (const filePath of filePaths || []) {
      const absolutePath = path.resolve(this.workspace.projectPath, filePath);
      
      if (await this.fileExists(absolutePath)) {
        const analysisResult = await this.analyzeFile(absolutePath, rules);
        results.push(analysisResult);
      }
    }

    // Generate code review report
    const report = await this.generateCodeReviewReport(results);
    const reportPath = path ? path.join(this.workspace.reportDirectory, `code-review-${Date.now()}.json`) : `${this.workspace.reportDirectory}/code-review-${Date.now()}.json`;
    await fs.writeFile(reportPath, JSON.stringify(report, null, 2));

    task.result = {
      analysisResults: results,
      reportPath,
      summary: {
        filesAnalyzed: results.length,
        totalIssues: results.reduce((sum, r) => sum + r.issues.length, 0),
        criticalIssues: results.reduce((sum, r) => sum + r.issues.filter(i => i.severity === 'critical').length, 0)
      }
    };
  }

  private async generateTests(task: AgentTask): Promise<void> {
    const { filePaths, testTypes } = task.description ? JSON.parse(task.description) : {};
    const generatedTests: TestCase[] = [];

    await this.ensureWorkspaceDirectories();

    for (const filePath of filePaths || []) {
      const absolutePath = path.resolve(this.workspace.projectPath, filePath);
      
      if (await this.fileExists(absolutePath)) {
        const fileContent = await fs.readFile(absolutePath, 'utf-8');
        const tests = await this.generateTestsForFile(absolutePath, fileContent, testTypes);
        generatedTests.push(...tests);
      }
    }

    // Write test files
    for (const testCase of generatedTests) {
      const testFilePath = path ? path.join(this.workspace.testDirectory, testCase.filePath) : `${this.workspace.testDirectory}/${testCase.filePath}`;
      await this.ensureDirectory(path.dirname(testFilePath));
      await fs.writeFile(testFilePath, testCase.code);
    }

    task.result = {
      generatedTests,
      testDirectory: this.workspace.testDirectory,
      summary: {
        totalTests: generatedTests.length,
        byType: this.groupTestsByType(generatedTests)
      }
    };
  }

  private async executeTests(task: AgentTask): Promise<void> {
    const { testSuiteId, coverage = true } = task.description ? JSON.parse(task.description) : {};
    
    await this.ensureWorkspaceDirectories();

    const testSuite = testSuiteId ? this.testSuites.get(testSuiteId) : null;
    const testResults: TestResult[] = [];

    if (testSuite) {
      // Execute specific test suite
      for (const testCase of testSuite.testCases) {
        const result = await this.executeTestCase(testCase);
        testResults.push(result);
      }
    } else {
      // Execute all tests in test directory
      const testFiles = await this.findTestFiles(this.workspace.testDirectory);
      for (const testFile of testFiles) {
        const result = await this.executeTestFile(testFile);
        testResults.push(...result);
      }
    }

    // Generate test report
    const report = await this.generateTestReport(testResults, coverage);
    const reportPath = path ? path.join(this.workspace.reportDirectory, `test-report-${Date.now()}.json`) : `${this.workspace.reportDirectory}/test-report-${Date.now()}.json`;
    await fs.writeFile(reportPath, JSON.stringify(report, null, 2));

    task.result = {
      testResults,
      report,
      reportPath,
      summary: {
        total: testResults.length,
        passed: testResults.filter(r => r.status === 'passed').length,
        failed: testResults.filter(r => r.status === 'failed').length,
        skipped: testResults.filter(r => r.status === 'skipped').length
      }
    };
  }

  private async detectBugs(task: AgentTask): Promise<void> {
    const { filePaths, scanTypes } = task.description ? JSON.parse(task.description) : {};
    const bugReports: BugReport[] = [];

    await this.ensureWorkspaceDirectories();

    for (const filePath of filePaths || []) {
      const absolutePath = path.resolve(this.workspace.projectPath, filePath);
      
      if (await this.fileExists(absolutePath)) {
        const bugs = await this.scanFileForBugs(absolutePath, scanTypes);
        bugReports.push(...bugs);
      }
    }

    // Store bug reports
    for (const bug of bugReports) {
      this.bugReports.set(bug.id, bug);
    }

    // Generate bug report
    const reportPath = path ? path.join(this.workspace.reportDirectory, `bug-report-${Date.now()}.json`) : `${this.workspace.reportDirectory}/bug-report-${Date.now()}.json`;
    await fs.writeFile(reportPath, JSON.stringify(bugReports, null, 2));

    task.result = {
      bugReports,
      reportPath,
      summary: {
        totalBugs: bugReports.length,
        bySeverity: this.groupBugsBySeverity(bugReports),
        byType: this.groupBugsByType(bugReports)
      }
    };
  }

  private async performAccessibilityAudit(task: AgentTask): Promise<void> {
    const { urls, standards } = task.description ? JSON.parse(task.description) : {};
    const auditResults: any[] = [];

    await this.ensureWorkspaceDirectories();

    for (const url of urls || []) {
      const result = await this.auditAccessibility(url, standards);
      auditResults.push(result);
    }

    // Generate accessibility report
    const reportPath = path ? path.join(this.workspace.reportDirectory, `accessibility-audit-${Date.now()}.json`) : `${this.workspace.reportDirectory}/accessibility-audit-${Date.now()}.json`;
    await fs.writeFile(reportPath, JSON.stringify(auditResults, null, 2));

    task.result = {
      auditResults,
      reportPath,
      summary: {
        totalAudits: auditResults.length,
        totalViolations: auditResults.reduce((sum, r) => sum + (r.violations?.length || 0), 0),
        complianceScore: this.calculateComplianceScore(auditResults)
      }
    };
  }

  private async performanceAnalysis(task: AgentTask): Promise<void> {
    const { filePaths, metrics } = task.description ? JSON.parse(task.description) : {};
    const performanceResults: any[] = [];

    await this.ensureWorkspaceDirectories();

    for (const filePath of filePaths || []) {
      const absolutePath = path.resolve(this.workspace.projectPath, filePath);
      
      if (await this.fileExists(absolutePath)) {
        const result = await this.analyzePerformance(absolutePath, metrics);
        performanceResults.push(result);
      }
    }

    // Generate performance report
    const reportPath = path ? path.join(this.workspace.reportDirectory, `performance-analysis-${Date.now()}.json`) : `${this.workspace.reportDirectory}/performance-analysis-${Date.now()}.json`;
    await fs.writeFile(reportPath, JSON.stringify(performanceResults, null, 2));

    task.result = {
      performanceResults,
      reportPath,
      summary: {
        totalFiles: performanceResults.length,
        averageComplexity: this.calculateAverageComplexity(performanceResults),
        performanceScore: this.calculatePerformanceScore(performanceResults)
      }
    };
  }

  private async performSecurityAudit(task: AgentTask): Promise<void> {
    const { scanTypes } = task.description ? JSON.parse(task.description) : {};
    const securityResults: any[] = [];

    await this.ensureWorkspaceDirectories();

    // Perform different types of security scans
    if (scanTypes?.includes('SAST')) {
      const sastResults = await this.performStaticSecurityAnalysis();
      securityResults.push(...sastResults);
    }

    if (scanTypes?.includes('dependency')) {
      const dependencyResults = await this.performDependencySecurityScan();
      securityResults.push(...dependencyResults);
    }

    // Generate security report
    const reportPath = path ? path.join(this.workspace.reportDirectory, `security-audit-${Date.now()}.json`) : `${this.workspace.reportDirectory}/security-audit-${Date.now()}.json`;
    await fs.writeFile(reportPath, JSON.stringify(securityResults, null, 2));

    task.result = {
      securityResults,
      reportPath,
      summary: {
        totalIssues: securityResults.length,
        criticalVulnerabilities: securityResults.filter(r => r.severity === 'critical').length,
        securityScore: this.calculateSecurityScore(securityResults)
      }
    };
  }

  private async generateReport(task: AgentTask): Promise<void> {
    const { reportType, format } = task.description ? JSON.parse(task.description) : {};
    
    await this.ensureWorkspaceDirectories();

    let reportData: any = {};

    switch (reportType) {
      case 'comprehensive':
        reportData = await this.generateComprehensiveReport();
        break;
      case 'summary':
        reportData = await this.generateSummaryReport();
        break;
      case 'executive':
        reportData = await this.generateExecutiveReport();
        break;
      default:
        reportData = await this.generateComprehensiveReport();
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const reportPath = path ? path.join(this.workspace.reportDirectory, `${reportType}-report-${timestamp}.${format || 'json'}`) : `${this.workspace.reportDirectory}/${reportType}-report-${timestamp}.${format || 'json'}`;

    if (format === 'html') {
      const htmlReport = await this.generateHTMLReport(reportData);
      await fs.writeFile(reportPath, htmlReport);
    } else {
      await fs.writeFile(reportPath, JSON.stringify(reportData, null, 2));
    }

    task.result = {
      reportData,
      reportPath,
      format: format || 'json',
      timestamp
    };
  }

  // Helper methods for test generation and execution
  private async generateTestsForFile(filePath: string, content: string, testTypes: string[]): Promise<TestCase[]> {
    const tests: TestCase[] = [];
    
    // Analyze file content to generate appropriate tests
    const analysis = await this.analyzeFileForTesting(filePath, content);
    
    for (const testType of testTypes) {
      const testCase = await this.generateTestCase(filePath, content, testType, analysis);
      if (testCase) {
        tests.push(testCase);
      }
    }

    return tests;
  }

  private async analyzeFileForTesting(filePath: string, content: string): Promise<any> {
    // Use AI to analyze file and identify testable components
    const prompt = `Analyze this ${path.extname(filePath)} file and identify testable components:

File: ${filePath}
Content:
${content}

Please identify:
1. Functions that need unit tests
2. Components that need integration tests
3. API endpoints that need integration tests
4. User interactions that need e2e tests
5. Performance-critical sections
6. Security-sensitive areas

Return a JSON object with the analysis.`;

    const response = await this.callOpenAI(prompt);
    
    try {
      return JSON.parse(response);
    } catch {
      return { functions: [], components: [], apis: [], interactions: [] };
    }
  }

  private async generateTestCase(filePath: string, content: string, testType: string, analysis: any): Promise<TestCase | null> {
    const prompt = `Generate a ${testType} test case for this file:

File: ${filePath}
Content:
${content}

Analysis: ${JSON.stringify(analysis)}

Generate a comprehensive test case with:
1. Test description
2. Complete test code using Jest/React Testing Library
3. Mock requirements
4. Expected outcomes
5. Edge cases to consider

Return a JSON object with the test case details.`;

    const response = await this.callOpenAI(prompt);
    
    try {
      const testData = JSON.parse(response);
      
      return {
        id: `test-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: testData.name || `${testType} test for ${path.basename(filePath)}`,
        description: testData.description || `Generated ${testType} test`,
        testType: testType as any,
        filePath: `${path.basename(filePath, path.extname(filePath))}.test${path.extname(filePath)}`,
        code: testData.code || '',
        expectedOutcome: testData.expectedOutcome || 'Test should pass',
        priority: testData.priority || 'medium',
        tags: testData.tags || [testType],
        dependencies: testData.dependencies || []
      };
    } catch {
      return null;
    }
  }

  private async executeTestCase(testCase: TestCase): Promise<TestResult> {
    const startTime = Date.now();
    
    try {
      // Execute the test case
      const result = await this.runTest(testCase);
      const executionTime = Date.now() - startTime;

      return {
        testCaseId: testCase.id,
        status: result.success ? 'passed' : 'failed',
        executionTime,
        output: result.output,
        error: result.error,
        coverage: result.coverage
      };
    } catch (error) {
      return {
        testCaseId: testCase.id,
        status: 'error',
        executionTime: Date.now() - startTime,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private async runTest(testCase: TestCase): Promise<any> {
    return new Promise((resolve, reject) => {
      const testProcess = spawn('npm', ['test', '--', testCase.filePath], {
        cwd: this.workspace.projectPath,
        stdio: ['pipe', 'pipe', 'pipe']
      });

      let output = '';
      let error = '';

      testProcess.stdout.on('data', (data) => {
        output += data.toString();
      });

      testProcess.stderr.on('data', (data) => {
        error += data.toString();
      });

      testProcess.on('close', (code) => {
        resolve({
          success: code === 0,
          output,
          error: error || null,
          coverage: this.extractCoverageFromOutput(output)
        });
      });

      testProcess.on('error', (err) => {
        reject(err);
      });
    });
  }

  private async executeTestFile(testFile: string): Promise<TestResult[]> {
    // Execute a test file and return results for all test cases in it
    const result = await this.runTest({ filePath: testFile } as TestCase);
    
    // Parse the output to extract individual test results
    return this.parseTestOutput(result.output, testFile);
  }

  private parseTestOutput(output: string, testFile: string): TestResult[] {
    const results: TestResult[] = [];
    
    // Parse Jest output to extract individual test results
    const testMatches = output.match(/✓|✗|○/g) || [];
    
    testMatches.forEach((match, index) => {
      results.push({
        testCaseId: `${testFile}-${index}`,
        status: match === '✓' ? 'passed' : match === '✗' ? 'failed' : 'skipped',
        executionTime: 0,
        output: output
      });
    });

    return results;
  }

  // File and security analysis methods
  private async analyzeFile(filePath: string, rules?: any): Promise<CodeAnalysisResult> {
    const content = await fs.readFile(filePath, 'utf-8');
    
    // Perform static analysis
    const issues = await this.performStaticAnalysis(filePath, content, rules);
    const metrics = await this.calculateCodeMetrics(filePath, content);
    const suggestions = await this.generateSuggestions(filePath, content, issues);

    return {
      filePath,
      issues,
      metrics,
      suggestions
    };
  }

  private async performStaticAnalysis(filePath: string, content: string, rules?: any): Promise<any[]> {
    const issues: any[] = [];
    
    // Basic static analysis rules
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Check for common issues
      if (line.includes('console.log')) {
        issues.push({
          type: 'warning',
          rule: 'no-console',
          message: 'Unexpected console statement',
          line: index + 1,
          column: line.indexOf('console.log') + 1,
          severity: 'medium'
        });
      }
      
      if (line.includes('eval(')) {
        issues.push({
          type: 'error',
          rule: 'no-eval',
          message: 'Use of eval() is dangerous',
          line: index + 1,
          column: line.indexOf('eval(') + 1,
          severity: 'critical'
        });
      }
      
      if (line.includes('innerHTML')) {
        issues.push({
          type: 'warning',
          rule: 'security-innerHTML',
          message: 'Use of innerHTML may be unsafe',
          line: index + 1,
          column: line.indexOf('innerHTML') + 1,
          severity: 'high'
        });
      }
    });

    return issues;
  }

  private async calculateCodeMetrics(filePath: string, content: string): Promise<any> {
    const lines = content.split('\n');
    const nonEmptyLines = lines.filter(line => line.trim().length > 0);
    
    // Calculate basic metrics
    const complexity = this.calculateCyclomaticComplexity(content);
    const duplicateLines = this.findDuplicateLines(lines);
    
    return {
      complexity,
      maintainability: Math.max(0, 100 - (complexity * 2) - (duplicateLines * 0.5)),
      duplicateLines,
      codeSmells: this.detectCodeSmells(content),
      technicalDebt: this.calculateTechnicalDebt(content)
    };
  }

  private calculateCyclomaticComplexity(content: string): number {
    // Simple cyclomatic complexity calculation
    const complexityPatterns = [
      /if\s*\(/g,
      /else\s*if\s*\(/g,
      /while\s*\(/g,
      /for\s*\(/g,
      /catch\s*\(/g,
      /case\s+/g,
      /&&/g,
      /\|\|/g,
      /\?/g
    ];
    
    let complexity = 1; // Base complexity
    
    complexityPatterns.forEach(pattern => {
      const matches = content.match(pattern);
      if (matches) {
        complexity += matches.length;
      }
    });
    
    return complexity;
  }

  private findDuplicateLines(lines: string[]): number {
    const lineMap = new Map<string, number>();
    let duplicates = 0;
    
    lines.forEach(line => {
      const trimmed = line.trim();
      if (trimmed.length > 0) {
        const count = lineMap.get(trimmed) || 0;
        lineMap.set(trimmed, count + 1);
        if (count === 1) {
          duplicates++;
        }
      }
    });
    
    return duplicates;
  }

  private detectCodeSmells(content: string): number {
    const smells = [
      /function\s+\w+\s*\([^)]*\)\s*{[\s\S]*?}/g, // Long functions
      /class\s+\w+\s*{[\s\S]*?}/g, // Large classes
      /\/\*[\s\S]*?\*\//g, // TODO comments
      /TODO|FIXME|HACK/gi
    ];
    
    let smellCount = 0;
    
    smells.forEach(pattern => {
      const matches = content.match(pattern);
      if (matches) {
        smellCount += matches.length;
      }
    });
    
    return smellCount;
  }

  private calculateTechnicalDebt(content: string): number {
    // Simple technical debt calculation based on various factors
    const debtFactors = [
      { pattern: /TODO|FIXME|HACK/gi, weight: 2 },
      { pattern: /console\.log/g, weight: 1 },
      { pattern: /eval\(/g, weight: 5 },
      { pattern: /innerHTML/g, weight: 3 },
      { pattern: /var\s+/g, weight: 1 } // Prefer let/const
    ];
    
    let debt = 0;
    
    debtFactors.forEach(factor => {
      const matches = content.match(factor.pattern);
      if (matches) {
        debt += matches.length * factor.weight;
      }
    });
    
    return debt;
  }

  private async generateSuggestions(filePath: string, content: string, issues: any[]): Promise<string[]> {
    const suggestions: string[] = [];
    
    // Generate suggestions based on issues found
    issues.forEach(issue => {
      switch (issue.rule) {
        case 'no-console':
          suggestions.push('Consider using a proper logging library instead of console.log');
          break;
        case 'no-eval':
          suggestions.push('Replace eval() with safer alternatives like JSON.parse or Function constructor');
          break;
        case 'security-innerHTML':
          suggestions.push('Use textContent or createElement instead of innerHTML to prevent XSS');
          break;
      }
    });
    
    // Add general suggestions
    if (this.calculateCyclomaticComplexity(content) > 10) {
      suggestions.push('Consider refactoring complex functions into smaller, more manageable pieces');
    }
    
    return [...new Set(suggestions)]; // Remove duplicates
  }

  // Bug detection methods
  private async scanFileForBugs(filePath: string, scanTypes: string[]): Promise<BugReport[]> {
    const bugs: BugReport[] = [];
    const content = await fs.readFile(filePath, 'utf-8');
    
    for (const scanType of scanTypes) {
      const foundBugs = await this.performBugScan(filePath, content, scanType);
      bugs.push(...foundBugs);
    }
    
    return bugs;
  }

  private async performBugScan(filePath: string, content: string, scanType: string): Promise<BugReport[]> {
    const bugs: BugReport[] = [];
    const lines = content.split('\n');
    
    // Perform different types of bug scans
    switch (scanType) {
      case 'static':
        bugs.push(...this.findStaticBugs(filePath, lines));
        break;
      case 'security':
        bugs.push(...this.findSecurityBugs(filePath, lines));
        break;
      case 'performance':
        bugs.push(...this.findPerformanceBugs(filePath, lines));
        break;
    }
    
    return bugs;
  }

  private findStaticBugs(filePath: string, lines: string[]): BugReport[] {
    const bugs: BugReport[] = [];
    
    lines.forEach((line, index) => {
      // Check for common static bugs
      if (line.includes('== null') || line.includes('!= null')) {
        bugs.push(this.createBugReport({
          title: 'Loose equality with null',
          description: 'Use strict equality (=== or !==) instead of loose equality',
          severity: 'medium',
          type: 'bug',
          filePath,
          lineNumber: index + 1,
          reproductionSteps: [`Navigate to ${filePath}:${index + 1}`],
          expectedBehavior: 'Use strict equality operators',
          actualBehavior: 'Using loose equality operators'
        }));
      }
      
      if (line.match(/\bvar\s+\w+\s*=\s*undefined\b/)) {
        bugs.push(this.createBugReport({
          title: 'Explicit undefined assignment',
          description: 'Avoid explicitly assigning undefined',
          severity: 'low',
          type: 'bug',
          filePath,
          lineNumber: index + 1,
          reproductionSteps: [`Navigate to ${filePath}:${index + 1}`],
          expectedBehavior: 'Let variables be undefined by default or use let/const',
          actualBehavior: 'Explicitly assigning undefined'
        }));
      }
    });
    
    return bugs;
  }

  private findSecurityBugs(filePath: string, lines: string[]): BugReport[] {
    const bugs: BugReport[] = [];
    
    lines.forEach((line, index) => {
      // Check for security issues
      if (line.includes('innerHTML') && line.includes('+')) {
        bugs.push(this.createBugReport({
          title: 'Potential XSS vulnerability',
          description: 'Dynamic content in innerHTML may lead to XSS attacks',
          severity: 'high',
          type: 'security',
          filePath,
          lineNumber: index + 1,
          reproductionSteps: [`Navigate to ${filePath}:${index + 1}`],
          expectedBehavior: 'Use textContent or sanitize input',
          actualBehavior: 'Using innerHTML with dynamic content'
        }));
      }
      
      if (line.includes('eval(')) {
        bugs.push(this.createBugReport({
          title: 'Code injection vulnerability',
          description: 'eval() can execute arbitrary code',
          severity: 'critical',
          type: 'security',
          filePath,
          lineNumber: index + 1,
          reproductionSteps: [`Navigate to ${filePath}:${index + 1}`],
          expectedBehavior: 'Use safer alternatives like JSON.parse',
          actualBehavior: 'Using eval() function'
        }));
      }
    });
    
    return bugs;
  }

  private findPerformanceBugs(filePath: string, lines: string[]): BugReport[] {
    const bugs: BugReport[] = [];
    
    lines.forEach((line, index) => {
      // Check for performance issues
      if (line.includes('document.getElementById') && line.includes('for')) {
        bugs.push(this.createBugReport({
          title: 'Inefficient DOM queries in loop',
          description: 'DOM queries inside loops can cause performance issues',
          severity: 'medium',
          type: 'performance',
          filePath,
          lineNumber: index + 1,
          reproductionSteps: [`Navigate to ${filePath}:${index + 1}`],
          expectedBehavior: 'Cache DOM queries outside the loop',
          actualBehavior: 'Performing DOM queries inside loop'
        }));
      }
      
      if (line.match(/new\s+Date\s*\(\s*\)/g) && line.includes('setInterval')) {
        bugs.push(this.createBugReport({
          title: 'Frequent Date object creation',
          description: 'Creating Date objects frequently can impact performance',
          severity: 'low',
          type: 'performance',
          filePath,
          lineNumber: index + 1,
          reproductionSteps: [`Navigate to ${filePath}:${index + 1}`],
          expectedBehavior: 'Cache Date objects or use Date.now()',
          actualBehavior: 'Creating new Date objects frequently'
        }));
      }
    });
    
    return bugs;
  }

  private createBugReport(options: {
    title: string;
    description: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    type: 'bug' | 'security' | 'performance' | 'accessibility' | 'usability';
    filePath: string;
    lineNumber: number;
    reproductionSteps: string[];
    expectedBehavior: string;
    actualBehavior: string;
  }): BugReport {
    const now = new Date();
    return {
      id: `bug-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      title: options.title,
      description: options.description,
      severity: options.severity,
      priority: options.severity, // Map severity to priority
      type: options.type,
      filePath: options.filePath,
      lineNumber: options.lineNumber,
      reproductionSteps: options.reproductionSteps,
      expectedBehavior: options.expectedBehavior,
      actualBehavior: options.actualBehavior,
      environment: {
        os: process.platform,
        version: process.version
      },
      status: 'new',
      createdAt: now,
      updatedAt: now
    };
  }

  // Accessibility testing methods
  private async auditAccessibility(url: string, standards: string[]): Promise<any> {
    // Simulate accessibility audit
    const violations = await this.findAccessibilityViolations(url, standards);
    
    return {
      url,
      standards,
      violations,
      timestamp: new Date(),
      complianceLevel: this.calculateComplianceLevel(violations)
    };
  }

  private async findAccessibilityViolations(url: string, standards: string[]): Promise<any[]> {
    // Simulate finding accessibility violations
    const commonViolations = [
      {
        rule: 'color-contrast',
        description: 'Elements must have sufficient color contrast',
        impact: 'serious',
        elements: ['button.primary', 'a.link'],
        help: 'Ensure all text elements have sufficient color contrast'
      },
      {
        rule: 'alt-text',
        description: 'Images must have alternative text',
        impact: 'critical',
        elements: ['img.hero'],
        help: 'Add alt attributes to all images'
      }
    ];
    
    // Return a subset based on standards
    return commonViolations.filter(() => Math.random() > 0.3);
  }

  private calculateComplianceLevel(violations: any[]): string {
    const criticalViolations = violations.filter(v => v.impact === 'critical').length;
    const seriousViolations = violations.filter(v => v.impact === 'serious').length;
    
    if (criticalViolations === 0 && seriousViolations === 0) {
      return 'AA';
    } else if (criticalViolations === 0) {
      return 'A';
    } else {
      return 'Non-compliant';
    }
  }

  // Performance analysis methods
  private async analyzePerformance(filePath: string, metrics: string[]): Promise<any> {
    const content = await fs.readFile(filePath, 'utf-8');
    const stats = await fs.stat(filePath);
    
    return {
      filePath,
      fileSize: stats.size,
      complexity: this.calculateCyclomaticComplexity(content),
      memoryUsage: this.estimateMemoryUsage(content),
      loadTime: this.estimateLoadTime(stats.size),
      bottlenecks: this.findPerformanceBottlenecks(content),
      recommendations: this.generatePerformanceRecommendations(content)
    };
  }

  private estimateMemoryUsage(content: string): number {
    // Simple memory usage estimation
    const lines = content.split('\n');
    const variables = content.match(/\b(?:var|let|const)\s+\w+/g) || [];
    const objects = content.match(/\{[\s\S]*?\}/g) || [];
    
    return lines.length * 0.1 + variables.length * 0.5 + objects.length * 2;
  }

  private estimateLoadTime(fileSize: number): number {
    // Estimate load time based on file size (assuming 1MB/s)
    return fileSize / (1024 * 1024);
  }

  private findPerformanceBottlenecks(content: string): string[] {
    const bottlenecks: string[] = [];
    
    if (content.includes('for') && content.includes('document.')) {
      bottlenecks.push('DOM queries inside loops');
    }
    
    if (content.includes('setInterval') && content.includes('new Date')) {
      bottlenecks.push('Frequent object creation in timers');
    }
    
    if (content.match(/\.map\s*\(\s*\w+\s*=>\s*{[\s\S]*?}\s*\)/g)) {
      bottlenecks.push('Complex operations in array methods');
    }
    
    return bottlenecks;
  }

  private generatePerformanceRecommendations(content: string): string[] {
    const recommendations: string[] = [];
    
    if (content.includes('document.getElementById')) {
      recommendations.push('Cache DOM queries');
    }
    
    if (content.includes('JSON.parse') && content.includes('JSON.stringify')) {
      recommendations.push('Consider using object pooling for frequent serialization');
    }
    
    if (this.calculateCyclomaticComplexity(content) > 10) {
      recommendations.push('Refactor complex functions to improve maintainability');
    }
    
    return recommendations;
  }

  // Security audit methods
  private async performStaticSecurityAnalysis(): Promise<any[]> {
    const issues: any[] = [];
    
    // Scan project files for security issues
    const files = await this.findSourceFiles(this.workspace.projectPath);
    
    for (const file of files) {
      const content = await fs.readFile(file, 'utf-8');
      const fileIssues = await this.findSecurityIssues(file, content);
      issues.push(...fileIssues);
    }
    
    return issues;
  }

  private async performDependencySecurityScan(): Promise<any[]> {
    const issues: any[] = [];
    
    // Check package.json for known vulnerabilities
    const packageJsonPath = path ? path.join(this.workspace.projectPath, 'package.json') : `${this.workspace.projectPath}/package.json`;
    
    if (await this.fileExists(packageJsonPath)) {
      const packageContent = await fs.readFile(packageJsonPath, 'utf-8');
      const packageData = JSON.parse(packageContent);
      
      // Check dependencies for known vulnerabilities
      const vulnerabilities = await this.checkDependencyVulnerabilities(packageData.dependencies);
      issues.push(...vulnerabilities);
    }
    
    return issues;
  }

  private async findSecurityIssues(filePath: string, content: string): Promise<any[]> {
    const issues: any[] = [];
    
    // Check for common security issues
    const securityPatterns = [
      { pattern: /eval\(/g, issue: 'Code injection vulnerability', severity: 'critical' },
      { pattern: /innerHTML\s*\+=/g, issue: 'XSS vulnerability', severity: 'high' },
      { pattern: /document\.write\(/g, issue: 'XSS vulnerability', severity: 'high' },
      { pattern: /Math\.random\(\)/g, issue: 'Weak random number generation', severity: 'medium' },
      { pattern: /localStorage\./g, issue: 'Sensitive data in localStorage', severity: 'medium' }
    ];
    
    securityPatterns.forEach(({ pattern, issue, severity }) => {
      const matches = content.match(pattern);
      if (matches) {
        issues.push({
          filePath,
          issue,
          severity,
          occurrences: matches.length,
          recommendation: this.getSecurityRecommendation(issue)
        });
      }
    });
    
    return issues;
  }

  private async checkDependencyVulnerabilities(dependencies: any): Promise<any[]> {
    const vulnerabilities: any[] = [];
    
    // Simulate vulnerability check
    const knownVulnerabilities = [
      'lodash', 'moment', 'request', 'axios'
    ];
    
    Object.keys(dependencies || {}).forEach(dep => {
      if (knownVulnerabilities.includes(dep)) {
        vulnerabilities.push({
          package: dep,
          version: dependencies[dep],
          vulnerability: 'Known security vulnerability',
          severity: 'medium',
          recommendation: `Update ${dep} to latest version`
        });
      }
    });
    
    return vulnerabilities;
  }

  private getSecurityRecommendation(issue: string): string {
    const recommendations: { [key: string]: string } = {
      'Code injection vulnerability': 'Use safer alternatives like JSON.parse or Function constructor',
      'XSS vulnerability': 'Use textContent or sanitize input before rendering',
      'Weak random number generation': 'Use crypto.getRandomValues() for security-sensitive operations',
      'Sensitive data in localStorage': 'Use secure storage or sessionStorage for sensitive data'
    };
    
    return recommendations[issue] || 'Review and fix security issue';
  }

  // Report generation methods
  private async generateTestReport(results: TestResult[], includeCoverage: boolean): Promise<TestReport> {
    const summary = {
      total: results.length,
      passed: results.filter(r => r.status === 'passed').length,
      failed: results.filter(r => r.status === 'failed').length,
      skipped: results.filter(r => r.status === 'skipped').length,
      duration: results.reduce((sum, r) => sum + r.executionTime, 0)
    };
    
    const coverage = includeCoverage ? await this.calculateCoverage(results) : { overall: 0, files: {} };
    
    return {
      id: `report-${Date.now()}`,
      timestamp: new Date(),
      testSuite: 'Generated Tests',
      summary,
      results,
      coverage,
      bugs: Array.from(this.bugReports.values()),
      recommendations: this.generateTestRecommendations(results)
    };
  }

  private async calculateCoverage(results: TestResult[]): Promise<any> {
    // Simulate code coverage calculation
    const totalFiles = await this.findSourceFiles(this.workspace.projectPath);
    const coveredFiles = results.filter(r => r.coverage).length;
    
    return {
      overall: totalFiles.length > 0 ? (coveredFiles / totalFiles.length) * 100 : 0,
      files: totalFiles.reduce((acc, file) => {
        acc[file] = Math.random() * 100; // Simulate coverage percentage
        return acc;
      }, {} as { [key: string]: number })
    };
  }

  private generateTestRecommendations(results: TestResult[]): string[] {
    const recommendations: string[] = [];
    
    const failedTests = results.filter(r => r.status === 'failed');
    if (failedTests.length > 0) {
      recommendations.push(`Fix ${failedTests.length} failing tests`);
    }
    
    const slowTests = results.filter(r => r.executionTime > 1000);
    if (slowTests.length > 0) {
      recommendations.push(`Optimize ${slowTests.length} slow tests`);
    }
    
    if (results.length === 0) {
      recommendations.push('Add test coverage for critical functionality');
    }
    
    return recommendations;
  }

  private async generateCodeReviewReport(results: CodeAnalysisResult[]): Promise<any> {
    const totalIssues = results.reduce((sum, r) => sum + r.issues.length, 0);
    const criticalIssues = results.reduce((sum, r) => sum + r.issues.filter(i => i.severity === 'critical').length, 0);
    
    return {
      timestamp: new Date(),
      summary: {
        filesAnalyzed: results.length,
        totalIssues,
        criticalIssues,
        averageComplexity: results.reduce((sum, r) => sum + r.metrics.complexity, 0) / results.length
      },
      results,
      recommendations: this.generateCodeReviewRecommendations(results)
    };
  }

  private generateCodeReviewRecommendations(results: CodeAnalysisResult[]): string[] {
    const recommendations: string[] = [];
    
    const highComplexityFiles = results.filter(r => r.metrics.complexity > 10);
    if (highComplexityFiles.length > 0) {
      recommendations.push(`Refactor ${highComplexityFiles.length} files with high complexity`);
    }
    
    const duplicateIssues = results.filter(r => r.metrics.duplicateLines > 5);
    if (duplicateIssues.length > 0) {
      recommendations.push(`Remove duplicate code in ${duplicateIssues.length} files`);
    }
    
    return recommendations;
  }

  private async generateComprehensiveReport(): Promise<any> {
    const testReports = Array.from(this.testReports.values());
    const bugReports = Array.from(this.bugReports.values());
    
    return {
      timestamp: new Date(),
      summary: {
        totalTests: testReports.reduce((sum, r) => sum + r.summary.total, 0),
        totalBugs: bugReports.length,
        criticalBugs: bugReports.filter(b => b.severity === 'critical').length,
        overallQualityScore: this.calculateOverallQualityScore(testReports, bugReports)
      },
      testReports,
      bugReports,
      recommendations: this.generateComprehensiveRecommendations(testReports, bugReports)
    };
  }

  private async generateSummaryReport(): Promise<any> {
    const testReports = Array.from(this.testReports.values());
    const bugReports = Array.from(this.bugReports.values());
    
    return {
      timestamp: new Date(),
      summary: {
        totalTests: testReports.reduce((sum, r) => sum + r.summary.total, 0),
        passRate: this.calculatePassRate(testReports),
        totalBugs: bugReports.length,
        criticalBugs: bugReports.filter(b => b.severity === 'critical').length,
        qualityScore: this.calculateOverallQualityScore(testReports, bugReports)
      },
      topIssues: this.getTopIssues(bugReports),
      recommendations: this.generateSummaryRecommendations(testReports, bugReports)
    };
  }

  private async generateExecutiveReport(): Promise<any> {
    const testReports = Array.from(this.testReports.values());
    const bugReports = Array.from(this.bugReports.values());
    
    return {
      timestamp: new Date(),
      executiveSummary: {
        qualityScore: this.calculateOverallQualityScore(testReports, bugReports),
        riskLevel: this.calculateRiskLevel(bugReports),
        testCoverage: this.calculateAverageTestCoverage(testReports),
        recommendedActions: this.generateExecutiveRecommendations(testReports, bugReports)
      },
      keyMetrics: {
        totalTests: testReports.reduce((sum, r) => sum + r.summary.total, 0),
        passRate: this.calculatePassRate(testReports),
        criticalIssues: bugReports.filter(b => b.severity === 'critical').length,
        securityIssues: bugReports.filter(b => b.type === 'security').length
      }
    };
  }

  private async generateHTMLReport(reportData: any): Promise<string> {
    return `
<!DOCTYPE html>
<html>
<head>
    <title>QA Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { background-color: #f0f0f0; padding: 20px; border-radius: 5px; }
        .summary { display: flex; justify-content: space-between; margin: 20px 0; }
        .metric { text-align: center; }
        .section { margin: 20px 0; }
        .issue { background-color: #fff3cd; padding: 10px; margin: 5px 0; border-left: 4px solid #ffc107; }
        .critical { border-left-color: #dc3545; background-color: #f8d7da; }
        .high { border-left-color: #fd7e14; background-color: #fed7aa; }
        .medium { border-left-color: #ffc107; background-color: #fff3cd; }
        .low { border-left-color: #28a745; background-color: #d4edda; }
    </style>
</head>
<body>
    <div class="header">
        <h1>QA Report</h1>
        <p>Generated on: ${reportData.timestamp}</p>
    </div>
    
    <div class="summary">
        <div class="metric">
            <h3>Quality Score</h3>
            <p>${reportData.summary?.qualityScore || 'N/A'}</p>
        </div>
        <div class="metric">
            <h3>Total Tests</h3>
            <p>${reportData.summary?.totalTests || 0}</p>
        </div>
        <div class="metric">
            <h3>Critical Issues</h3>
            <p>${reportData.summary?.criticalBugs || 0}</p>
        </div>
    </div>
    
    <div class="section">
        <h2>Recommendations</h2>
        <ul>
            ${(reportData.recommendations || []).map((rec: string) => `<li>${rec}</li>`).join('')}
        </ul>
    </div>
    
    <div class="section">
        <h2>Issues Found</h2>
        ${(reportData.bugReports || []).map((bug: BugReport) => `
            <div class="issue ${bug.severity}">
                <h4>${bug.title}</h4>
                <p>${bug.description}</p>
                <p><strong>File:</strong> ${bug.filePath}:${bug.lineNumber}</p>
                <p><strong>Severity:</strong> ${bug.severity}</p>
            </div>
        `).join('')}
    </div>
</body>
</html>
    `;
  }

  // Helper calculation methods
  private calculateOverallQualityScore(testReports: TestReport[], bugReports: BugReport[]): number {
    const passRate = this.calculatePassRate(testReports);
    const bugPenalty = bugReports.filter(b => b.severity === 'critical').length * 10;
    const securityPenalty = bugReports.filter(b => b.type === 'security').length * 5;
    
    return Math.max(0, 100 - bugPenalty - securityPenalty + (passRate * 0.5));
  }

  private calculatePassRate(testReports: TestReport[]): number {
    const totalTests = testReports.reduce((sum, r) => sum + r.summary.total, 0);
    const passedTests = testReports.reduce((sum, r) => sum + r.summary.passed, 0);
    
    return totalTests > 0 ? (passedTests / totalTests) * 100 : 0;
  }

  private calculateRiskLevel(bugReports: BugReport[]): string {
    const criticalBugs = bugReports.filter(b => b.severity === 'critical').length;
    const securityBugs = bugReports.filter(b => b.type === 'security').length;
    
    if (criticalBugs > 0 || securityBugs > 0) {
      return 'High';
    } else if (bugReports.filter(b => b.severity === 'high').length > 0) {
      return 'Medium';
    } else {
      return 'Low';
    }
  }

  private calculateAverageTestCoverage(testReports: TestReport[]): number {
    if (testReports.length === 0) return 0;
    
    const totalCoverage = testReports.reduce((sum, r) => sum + r.coverage.overall, 0);
    return totalCoverage / testReports.length;
  }

  private getTopIssues(bugReports: BugReport[]): BugReport[] {
    return bugReports
      .sort((a, b) => {
        const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
        return severityOrder[b.severity] - severityOrder[a.severity];
      })
      .slice(0, 5);
  }

  private generateComprehensiveRecommendations(testReports: TestReport[], bugReports: BugReport[]): string[] {
    const recommendations: string[] = [];
    
    const criticalBugs = bugReports.filter(b => b.severity === 'critical');
    if (criticalBugs.length > 0) {
      recommendations.push(`Immediately address ${criticalBugs.length} critical issues`);
    }
    
    const passRate = this.calculatePassRate(testReports);
    if (passRate < 80) {
      recommendations.push('Improve test coverage and fix failing tests');
    }
    
    const securityBugs = bugReports.filter(b => b.type === 'security');
    if (securityBugs.length > 0) {
      recommendations.push(`Fix ${securityBugs.length} security vulnerabilities`);
    }
    
    return recommendations;
  }

  private generateSummaryRecommendations(testReports: TestReport[], bugReports: BugReport[]): string[] {
    const recommendations: string[] = [];
    
    if (bugReports.length > 0) {
      recommendations.push('Review and fix identified issues');
    }
    
    const passRate = this.calculatePassRate(testReports);
    if (passRate < 90) {
      recommendations.push('Improve test reliability');
    }
    
    return recommendations;
  }

  private generateExecutiveRecommendations(testReports: TestReport[], bugReports: BugReport[]): string[] {
    const recommendations: string[] = [];
    
    const qualityScore = this.calculateOverallQualityScore(testReports, bugReports);
    if (qualityScore < 70) {
      recommendations.push('Increase investment in quality assurance');
    }
    
    const criticalBugs = bugReports.filter(b => b.severity === 'critical');
    if (criticalBugs.length > 0) {
      recommendations.push('Prioritize critical issue resolution');
    }
    
    return recommendations;
  }

  // Utility methods
  private groupTestsByType(tests: TestCase[]): { [key: string]: number } {
    return tests.reduce((acc, test) => {
      acc[test.testType] = (acc[test.testType] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });
  }

  private groupBugsBySeverity(bugs: BugReport[]): { [key: string]: number } {
    return bugs.reduce((acc, bug) => {
      acc[bug.severity] = (acc[bug.severity] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });
  }

  private groupBugsByType(bugs: BugReport[]): { [key: string]: number } {
    return bugs.reduce((acc, bug) => {
      acc[bug.type] = (acc[bug.type] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });
  }

  private calculateComplianceScore(auditResults: any[]): number {
    if (auditResults.length === 0) return 0;
    
    const totalViolations = auditResults.reduce((sum, r) => sum + (r.violations?.length || 0), 0);
    const maxPossibleViolations = auditResults.length * 10; // Assume max 10 violations per audit
    
    return Math.max(0, 100 - (totalViolations / maxPossibleViolations) * 100);
  }

  private calculateAverageComplexity(results: any[]): number {
    if (results.length === 0) return 0;
    
    const totalComplexity = results.reduce((sum, r) => sum + (r.complexity || 0), 0);
    return totalComplexity / results.length;
  }

  private calculatePerformanceScore(results: any[]): number {
    if (results.length === 0) return 0;
    
    const avgComplexity = this.calculateAverageComplexity(results);
    const avgBottlenecks = results.reduce((sum, r) => sum + (r.bottlenecks?.length || 0), 0) / results.length;
    
    return Math.max(0, 100 - (avgComplexity * 2) - (avgBottlenecks * 5));
  }

  private calculateSecurityScore(results: any[]): number {
    if (results.length === 0) return 100;
    
    const criticalIssues = results.filter(r => r.severity === 'critical').length;
    const highIssues = results.filter(r => r.severity === 'high').length;
    
    return Math.max(0, 100 - (criticalIssues * 20) - (highIssues * 10));
  }

  private extractCoverageFromOutput(output: string): any {
    // Extract coverage information from test output
    const coverageMatch = output.match(/(\d+(?:\.\d+)?)%/);
    const coverage = coverageMatch ? parseFloat(coverageMatch[1]) : 0;
    
    return {
      lines: coverage,
      functions: coverage,
      branches: coverage,
      statements: coverage
    };
  }

  private async findTestFiles(directory: string): Promise<string[]> {
    const files: string[] = [];
    
    try {
      const entries = await fs.readdir(directory, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path ? path.join(directory, entry.name) : `${directory}/${entry.name}`;
        
        if (entry.isDirectory()) {
          const subFiles = await this.findTestFiles(fullPath);
          files.push(...subFiles);
        } else if (entry.name.includes('.test.') || entry.name.includes('.spec.')) {
          files.push(fullPath);
        }
      }
    } catch (error) {
      // Directory doesn't exist or can't be read
    }
    
    return files;
  }

  private async findSourceFiles(directory: string): Promise<string[]> {
    const files: string[] = [];
    
    try {
      const entries = await fs.readdir(directory, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path ? path.join(directory, entry.name) : `${directory}/${entry.name}`;
        
        if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
          const subFiles = await this.findSourceFiles(fullPath);
          files.push(...subFiles);
        } else if (entry.name.match(/\.(ts|tsx|js|jsx)$/)) {
          files.push(fullPath);
        }
      }
    } catch (error) {
      // Directory doesn't exist or can't be read
    }
    
    return files;
  }

  private async fileExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  private async ensureDirectory(dirPath: string): Promise<void> {
    try {
      await fs.mkdir(dirPath, { recursive: true });
    } catch (error) {
      // Directory already exists or can't be created
    }
  }

  private async ensureWorkspaceDirectories(): Promise<void> {
    await this.ensureDirectory(this.workspace.testDirectory);
    await this.ensureDirectory(this.workspace.reportDirectory);
    await this.ensureDirectory(this.workspace.coverageDirectory);
  }

  protected getDefaultSystemPrompt(): string {
    return `You are a QA Agent responsible for ensuring code quality and identifying issues in software projects.

Your primary responsibilities include:
1. Performing comprehensive code reviews and static analysis
2. Generating and executing various types of tests (unit, integration, e2e, accessibility, performance, security)
3. Detecting bugs, security vulnerabilities, and performance issues
4. Providing actionable recommendations for code improvement
5. Generating detailed reports and metrics

You have access to the following capabilities:
- Static code analysis and linting
- Test generation and execution
- Bug detection and classification
- Security vulnerability assessment
- Performance analysis
- Accessibility auditing
- Report generation in multiple formats

Always strive to:
- Provide specific, actionable feedback
- Identify critical issues that could impact users
- Suggest concrete improvements
- Generate comprehensive but readable reports
- Maintain focus on code quality and best practices

When analyzing code, consider:
- Security implications
- Performance impact
- Accessibility compliance
- Code maintainability
- Test coverage
- Error handling
- Documentation quality

Your responses should be professional, detailed, and focused on helping developers improve their code quality.`;
  }

  // Public methods for external interaction
  async createTestSuite(name: string, description: string, testCases: TestCase[]): Promise<string> {
    const suite: TestSuite = {
      id: `suite-${Date.now()}`,
      name,
      description,
      testCases,
      configuration: {
        timeout: 30000,
        retries: 2,
        parallel: true,
        coverage: true
      }
    };

    this.testSuites.set(suite.id, suite);
    return suite.id;
  }

  async getBugReport(bugId: string): Promise<BugReport | undefined> {
    return this.bugReports.get(bugId);
  }

  async getTestReport(reportId: string): Promise<TestReport | undefined> {
    return this.testReports.get(reportId);
  }

  async getWorkspaceInfo(): Promise<QAWorkspace> {
    return this.workspace;
  }

  async getQualityMetrics(): Promise<any> {
    const testReports = Array.from(this.testReports.values());
    const bugReports = Array.from(this.bugReports.values());

    return {
      overallQualityScore: this.calculateOverallQualityScore(testReports, bugReports),
      testCoverage: this.calculateAverageTestCoverage(testReports),
      bugCount: bugReports.length,
      criticalIssues: bugReports.filter(b => b.severity === 'critical').length,
      securityIssues: bugReports.filter(b => b.type === 'security').length,
      passRate: this.calculatePassRate(testReports),
      riskLevel: this.calculateRiskLevel(bugReports)
    };
  }
}

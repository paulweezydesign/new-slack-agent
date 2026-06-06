#!/usr/bin/env node

const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');

// Import all security test modules
const SecurityScanner = require('./security-scanner');
const AutomatedVulnerabilityScanner = require('./automated-vulnerability-scanner');
const APISecurityTester = require('./api-security-tester');
const DatabaseSecurityTester = require('./database-security-tester');
const FileUploadSecurityTester = require('./file-upload-security-tester');
const ComplianceChecker = require('./compliance-checker');
const PenetrationTester = require('./penetration-test');

class SecurityTestRunner {
  constructor(config = {}) {
    this.config = {
      baseUrl: config.baseUrl || 'http://localhost:3000',
      timeout: config.timeout || 30000,
      testSuite: config.testSuite || 'comprehensive', // quick, standard, comprehensive
      outputDir: config.outputDir || './security-reports',
      skipTests: config.skipTests || [],
      maxConcurrentTests: config.maxConcurrentTests || 3,
      ...config
    };
    
    this.testResults = {
      summary: {},
      individualTests: {},
      consolidatedVulnerabilities: [],
      recommendations: [],
      compliance: {}
    };

    this.availableTests = {
      'basic-security': SecurityScanner,
      'vulnerability-scan': AutomatedVulnerabilityScanner,
      'api-security': APISecurityTester,
      'database-security': DatabaseSecurityTester,
      'file-upload-security': FileUploadSecurityTester,
      'compliance-check': ComplianceChecker,
      'penetration-test': PenetrationTester
    };
  }

  async runComprehensiveSecurityTest() {
    console.log('🛡️  COMPREHENSIVE SECURITY TEST SUITE');
    console.log('=====================================');
    console.log(`Target: ${this.config.baseUrl}`);
    console.log(`Test Suite: ${this.config.testSuite}`);
    console.log(`Timeout: ${this.config.timeout}ms`);
    console.log(`Output Directory: ${this.config.outputDir}`);
    
    // Ensure output directory exists
    await this.ensureOutputDirectory();
    
    const overallStartTime = Date.now();
    
    try {
      // Phase 1: Pre-test preparation
      console.log('\n=== Phase 1: Pre-test Preparation ===');
      await this.prepareTestEnvironment();
      
      // Phase 2: Basic security assessment
      console.log('\n=== Phase 2: Basic Security Assessment ===');
      await this.runBasicSecurityTests();
      
      // Phase 3: Specialized security tests
      console.log('\n=== Phase 3: Specialized Security Tests ===');
      await this.runSpecializedTests();
      
      // Phase 4: Advanced security testing (comprehensive only)
      if (this.config.testSuite === 'comprehensive') {
        console.log('\n=== Phase 4: Advanced Security Testing ===');
        await this.runAdvancedTests();
      }
      
      // Phase 5: Compliance assessment
      console.log('\n=== Phase 5: Compliance Assessment ===');
      await this.runComplianceTests();
      
      // Phase 6: Analysis and reporting
      console.log('\n=== Phase 6: Analysis and Reporting ===');
      await this.analyzeResults();
      await this.generateReports();

      const overallDuration = Date.now() - overallStartTime;
      console.log(`\n✅ Security testing completed in ${Math.round(overallDuration / 1000)}s`);
      
      return this.testResults;
      
    } catch (error) {
      console.error('❌ Security test suite failed:', error);
      throw error;
    }
  }

  async ensureOutputDirectory() {
    try {
      await fs.mkdir(this.config.outputDir, { recursive: true });
    } catch (error) {
      throw new Error(`Failed to create output directory: ${error.message}`);
    }
  }

  async prepareTestEnvironment() {
    console.log('Preparing test environment...');
    
    // Test target accessibility
    try {
      const SecurityScannerClass = this.availableTests['basic-security'];
      const scanner = new SecurityScannerClass(this.config);
      const response = await scanner.makeRequest('/');
      
      console.log(`✅ Target accessible (Status: ${response.status})`);
      
      // Store basic info about target
      this.testResults.targetInfo = {
        url: this.config.baseUrl,
        accessible: true,
        initialStatus: response.status,
        serverHeader: response.headers.get('server'),
        poweredBy: response.headers.get('x-powered-by'),
        timestamp: new Date().toISOString()
      };
      
    } catch (error) {
      console.error(`❌ Target not accessible: ${error.message}`);
      throw new Error(`Cannot proceed with testing - target not accessible`);
    }
  }

  async runBasicSecurityTests() {
    console.log('Running basic security assessment...');
    
    if (this.shouldSkipTest('basic-security')) {
      console.log('⏭️  Skipping basic security tests');
      return;
    }

    try {
      const SecurityScannerClass = this.availableTests['basic-security'];
      const scanner = new SecurityScannerClass(this.config);
      
      const results = await scanner.runSecurityScan();
      this.testResults.individualTests['basic-security'] = results;
      
      console.log(`✅ Basic security scan completed - ${results.vulnerabilities.length} issues found`);
      
    } catch (error) {
      console.error('❌ Basic security test failed:', error.message);
      this.testResults.individualTests['basic-security'] = { error: error.message };
    }
  }

  async runSpecializedTests() {
    console.log('Running specialized security tests...');
    
    const specializedTests = [
      { name: 'vulnerability-scan', description: 'Automated Vulnerability Scanning' },
      { name: 'api-security', description: 'API Security Testing' },
      { name: 'database-security', description: 'Database Security Testing' },
      { name: 'file-upload-security', description: 'File Upload Security Testing' }
    ];

    // Run tests based on suite configuration
    const testsToRun = this.getTestsForSuite(specializedTests);
    
    for (const test of testsToRun) {
      if (this.shouldSkipTest(test.name)) {
        console.log(`⏭️  Skipping ${test.description}`);
        continue;
      }

      try {
        console.log(`Running ${test.description}...`);
        
        const TestClass = this.availableTests[test.name];
        const tester = new TestClass(this.config);
        
        let results;
        switch (test.name) {
          case 'vulnerability-scan':
            results = await tester.runFullVulnerabilityScan();
            break;
          case 'api-security':
            results = await tester.runAPISecurityTest();
            break;
          case 'database-security':
            results = await tester.runDatabaseSecurityTest();
            break;
          case 'file-upload-security':
            results = await tester.runFileUploadSecurityTest();
            break;
          default:
            results = await tester.runSecurityScan();
        }
        
        this.testResults.individualTests[test.name] = results;
        console.log(`✅ ${test.description} completed - ${results.vulnerabilities?.length || 0} issues found`);
        
      } catch (error) {
        console.error(`❌ ${test.description} failed:`, error.message);
        this.testResults.individualTests[test.name] = { error: error.message };
      }
    }
  }

  async runAdvancedTests() {
    console.log('Running advanced security tests...');
    
    const advancedTests = [
      { name: 'penetration-test', description: 'Penetration Testing' }
    ];

    for (const test of advancedTests) {
      if (this.shouldSkipTest(test.name)) {
        console.log(`⏭️  Skipping ${test.description}`);
        continue;
      }

      try {
        console.log(`Running ${test.description}...`);
        console.log('⚠️  WARNING: This includes active exploitation attempts');
        
        const TestClass = this.availableTests[test.name];
        const tester = new TestClass(this.config);
        
        const results = await tester.runPenetrationTest();
        this.testResults.individualTests[test.name] = results;
        
        console.log(`✅ ${test.description} completed - ${results.exploits?.length || 0} exploits found`);
        
      } catch (error) {
        console.error(`❌ ${test.description} failed:`, error.message);
        this.testResults.individualTests[test.name] = { error: error.message };
      }
    }
  }

  async runComplianceTests() {
    console.log('Running compliance assessment...');
    
    if (this.shouldSkipTest('compliance-check')) {
      console.log('⏭️  Skipping compliance tests');
      return;
    }

    try {
      const ComplianceCheckerClass = this.availableTests['compliance-check'];
      const checker = new ComplianceCheckerClass(this.config);
      
      const results = await checker.runComplianceCheck();
      this.testResults.compliance = results;
      
      console.log(`✅ Compliance assessment completed - ${results.summary.overallScore}% compliant`);
      
    } catch (error) {
      console.error('❌ Compliance assessment failed:', error.message);
      this.testResults.compliance = { error: error.message };
    }
  }

  async analyzeResults() {
    console.log('Analyzing security test results...');
    
    // Consolidate all vulnerabilities
    this.consolidateVulnerabilities();
    
    // Generate overall summary
    this.generateOverallSummary();
    
    // Generate recommendations
    this.generateRecommendations();
    
    // Calculate risk metrics
    this.calculateRiskMetrics();
  }

  consolidateVulnerabilities() {
    const allVulnerabilities = [];
    
    Object.entries(this.testResults.individualTests).forEach(([testName, results]) => {
      if (results.vulnerabilities) {
        results.vulnerabilities.forEach(vuln => {
          allVulnerabilities.push({
            ...vuln,
            source: testName,
            testType: testName
          });
        });
      }
      
      if (results.exploits) {
        results.exploits.forEach(exploit => {
          allVulnerabilities.push({
            ...exploit,
            type: exploit.type || 'Exploit',
            source: testName,
            testType: testName
          });
        });
      }
    });

    // Add compliance findings
    if (this.testResults.compliance.findings) {
      this.testResults.compliance.findings.forEach(finding => {
        allVulnerabilities.push({
          ...finding,
          source: 'compliance-check',
          testType: 'compliance'
        });
      });
    }

    // Deduplicate similar vulnerabilities
    this.testResults.consolidatedVulnerabilities = this.deduplicateVulnerabilities(allVulnerabilities);
  }

  deduplicateVulnerabilities(vulnerabilities) {
    const unique = [];
    const seen = new Set();
    
    vulnerabilities.forEach(vuln => {
      const key = `${vuln.type}-${vuln.endpoint || vuln.category}-${vuln.severity}`;
      
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(vuln);
      } else {
        // If duplicate, find existing and merge evidence
        const existing = unique.find(v => 
          v.type === vuln.type && 
          (v.endpoint === vuln.endpoint || v.category === vuln.category) && 
          v.severity === vuln.severity
        );
        
        if (existing && vuln.evidence) {
          existing.evidence = `${existing.evidence}; ${vuln.evidence}`;
          existing.sources = existing.sources || [existing.source];
          existing.sources.push(vuln.source);
        }
      }
    });
    
    return unique;
  }

  generateOverallSummary() {
    const vulnerabilities = this.testResults.consolidatedVulnerabilities;
    const compliance = this.testResults.compliance;
    
    this.testResults.summary = {
      timestamp: new Date().toISOString(),
      target: this.config.baseUrl,
      testSuite: this.config.testSuite,
      testsRun: Object.keys(this.testResults.individualTests).length,
      totalVulnerabilities: vulnerabilities.length,
      severityBreakdown: {
        critical: vulnerabilities.filter(v => v.severity === 'critical').length,
        high: vulnerabilities.filter(v => v.severity === 'high').length,
        medium: vulnerabilities.filter(v => v.severity === 'medium').length,
        low: vulnerabilities.filter(v => v.severity === 'low').length
      },
      complianceScore: compliance.summary?.overallScore || 0,
      overallRiskScore: this.calculateOverallRiskScore(),
      riskLevel: this.determineRiskLevel()
    };
  }

  calculateOverallRiskScore() {
    const vulnerabilities = this.testResults.consolidatedVulnerabilities;
    const weights = { critical: 15, high: 8, medium: 3, low: 1 };
    
    return vulnerabilities.reduce((score, vuln) => {
      return score + (weights[vuln.severity] || 1);
    }, 0);
  }

  determineRiskLevel() {
    const score = this.testResults.summary.overallRiskScore;
    const critical = this.testResults.summary.severityBreakdown.critical;
    
    if (critical > 0 || score > 100) return 'CRITICAL';
    if (score > 50) return 'HIGH';
    if (score > 20) return 'MEDIUM';
    return 'LOW';
  }

  generateRecommendations() {
    const vulnerabilities = this.testResults.consolidatedVulnerabilities;
    const recommendations = [];
    
    // Priority recommendations based on critical/high severity issues
    const criticalIssues = vulnerabilities.filter(v => v.severity === 'critical');
    const highIssues = vulnerabilities.filter(v => v.severity === 'high');
    
    if (criticalIssues.length > 0) {
      recommendations.push({
        priority: 'URGENT',
        timeline: 'Immediate (24-48 hours)',
        description: `Address ${criticalIssues.length} critical security vulnerabilities`,
        actions: this.getUniqueRecommendations(criticalIssues),
        affectedAreas: [...new Set(criticalIssues.map(v => v.type))]
      });
    }
    
    if (highIssues.length > 0) {
      recommendations.push({
        priority: 'HIGH',
        timeline: '1-2 weeks',
        description: `Address ${highIssues.length} high-severity security issues`,
        actions: this.getUniqueRecommendations(highIssues),
        affectedAreas: [...new Set(highIssues.map(v => v.type))]
      });
    }
    
    // Compliance recommendations
    if (this.testResults.compliance.recommendations) {
      recommendations.push(...this.testResults.compliance.recommendations.map(rec => ({
        ...rec,
        source: 'compliance'
      })));
    }
    
    // General security improvements
    recommendations.push({
      priority: 'MEDIUM',
      timeline: '1-3 months',
      description: 'Implement comprehensive security monitoring and testing',
      actions: [
        'Set up automated security scanning in CI/CD pipeline',
        'Implement security monitoring and alerting',
        'Conduct regular security assessments',
        'Establish incident response procedures',
        'Provide security training for development team'
      ],
      affectedAreas: ['Infrastructure', 'Process', 'Training']
    });
    
    this.testResults.recommendations = recommendations;
  }

  getUniqueRecommendations(vulnerabilities) {
    const recommendations = vulnerabilities
      .map(v => v.recommendation)
      .filter(rec => rec)
      .filter((rec, index, arr) => arr.indexOf(rec) === index);
    
    return recommendations;
  }

  async generateReports() {
    console.log('Generating security reports...');
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    
    // Generate comprehensive JSON report
    const jsonReport = {
      ...this.testResults,
      metadata: {
        generatedAt: new Date().toISOString(),
        version: '1.0.0',
        testSuite: this.config.testSuite,
        target: this.config.baseUrl
      }
    };
    
    const jsonFilename = path.join(this.config.outputDir, `security-report-${timestamp}.json`);
    await fs.writeFile(jsonFilename, JSON.stringify(jsonReport, null, 2));
    console.log(`📄 JSON report: ${jsonFilename}`);
    
    // Generate executive summary
    const execSummary = this.generateExecutiveSummary();
    const summaryFilename = path.join(this.config.outputDir, `executive-summary-${timestamp}.md`);
    await fs.writeFile(summaryFilename, execSummary);
    console.log(`📄 Executive summary: ${summaryFilename}`);
    
    // Generate detailed markdown report
    const markdownReport = this.generateMarkdownReport();
    const mdFilename = path.join(this.config.outputDir, `detailed-report-${timestamp}.md`);
    await fs.writeFile(mdFilename, markdownReport);
    console.log(`📄 Detailed report: ${mdFilename}`);
    
    // Generate CSV for vulnerability tracking
    const csvReport = this.generateCSVReport();
    const csvFilename = path.join(this.config.outputDir, `vulnerabilities-${timestamp}.csv`);
    await fs.writeFile(csvFilename, csvReport);
    console.log(`📄 CSV report: ${csvFilename}`);
    
    console.log(`\n📁 All reports saved to: ${this.config.outputDir}`);
  }

  generateExecutiveSummary() {
    const summary = this.testResults.summary;
    
    return `# Security Assessment Executive Summary

## Target Application
- **URL:** ${this.config.baseUrl}
- **Assessment Date:** ${new Date().toLocaleDateString()}
- **Test Suite:** ${this.config.testSuite.toUpperCase()}

## Overall Risk Assessment
- **Risk Level:** ${summary.riskLevel}
- **Risk Score:** ${summary.overallRiskScore}
- **Compliance Score:** ${summary.complianceScore}%

## Vulnerability Summary
- **Total Vulnerabilities:** ${summary.totalVulnerabilities}
- **Critical:** ${summary.severityBreakdown.critical}
- **High:** ${summary.severityBreakdown.high}
- **Medium:** ${summary.severityBreakdown.medium}
- **Low:** ${summary.severityBreakdown.low}

## Immediate Actions Required
${this.testResults.recommendations
  .filter(rec => rec.priority === 'URGENT' || rec.priority === 'HIGH')
  .map(rec => `### ${rec.priority} - ${rec.timeline}\n${rec.description}\n\n${rec.actions.map(action => `- ${action}`).join('\n')}`)
  .join('\n\n')}

## Recommendations
${this.testResults.recommendations
  .map(rec => `### ${rec.priority} Priority - ${rec.timeline}\n**${rec.description}**\n\n${rec.actions.map(action => `- ${action}`).join('\n')}`)
  .join('\n\n')}

---
*This report was generated by the Comprehensive Security Test Suite*
`;
  }

  generateMarkdownReport() {
    const vulnerabilities = this.testResults.consolidatedVulnerabilities;
    
    return `# Comprehensive Security Assessment Report

## Executive Summary
${this.generateExecutiveSummary()}

## Detailed Findings

### Critical Vulnerabilities
${this.formatVulnerabilitiesBySevertity(vulnerabilities, 'critical')}

### High Severity Vulnerabilities
${this.formatVulnerabilitiesBySevertity(vulnerabilities, 'high')}

### Medium Severity Vulnerabilities
${this.formatVulnerabilitiesBySevertity(vulnerabilities, 'medium')}

### Low Severity Vulnerabilities
${this.formatVulnerabilitiesBySevertity(vulnerabilities, 'low')}

## Test Results Summary
${Object.entries(this.testResults.individualTests).map(([testName, results]) => {
  if (results.error) {
    return `### ${testName}\n❌ **Failed:** ${results.error}`;
  }
  
  const vulnCount = results.vulnerabilities?.length || results.exploits?.length || 0;
  return `### ${testName}\n✅ **Completed:** ${vulnCount} issues found`;
}).join('\n\n')}

## Compliance Assessment
${this.testResults.compliance.summary ? 
  `- Overall Score: ${this.testResults.compliance.summary.overallScore}%
- Compliant: ${this.testResults.compliance.summary.compliant}
- Non-compliant: ${this.testResults.compliance.summary.nonCompliant}` : 
  'Compliance assessment not available'}

---
*Generated on ${new Date().toISOString()}*
`;
  }

  formatVulnerabilitiesBySevertity(vulnerabilities, severity) {
    const filtered = vulnerabilities.filter(v => v.severity === severity);
    
    if (filtered.length === 0) {
      return `No ${severity} severity vulnerabilities found.\n`;
    }
    
    return filtered.map(vuln => `
#### ${vuln.type}
- **Endpoint:** ${vuln.endpoint || vuln.category || 'N/A'}
- **Description:** ${vuln.description}
- **Evidence:** ${vuln.evidence || vuln.payload || 'N/A'}
- **Recommendation:** ${vuln.recommendation}
- **Source:** ${vuln.source}
`).join('\n');
  }

  generateCSVReport() {
    const vulnerabilities = this.testResults.consolidatedVulnerabilities;
    
    const headers = ['Type', 'Severity', 'Endpoint', 'Description', 'Recommendation', 'Evidence', 'Source'];
    const rows = vulnerabilities.map(vuln => [
      vuln.type || '',
      vuln.severity || '',
      vuln.endpoint || vuln.category || '',
      vuln.description || '',
      vuln.recommendation || '',
      vuln.evidence || vuln.payload || '',
      vuln.source || ''
    ]);
    
    return [headers, ...rows].map(row => 
      row.map(cell => `"${(cell || '').replace(/"/g, '""')}"`).join(',')
    ).join('\n');
  }

  getTestsForSuite(tests) {
    switch (this.config.testSuite) {
      case 'quick':
        return tests.slice(0, 2); // Run first 2 tests only
      case 'standard':
        return tests.slice(0, 3); // Run first 3 tests
      case 'comprehensive':
      default:
        return tests; // Run all tests
    }
  }

  shouldSkipTest(testName) {
    return this.config.skipTests.includes(testName);
  }

  calculateRiskMetrics() {
    // Additional risk calculations can be added here
  }
}

// CLI interface
if (require.main === module) {
  const args = process.argv.slice(2);
  const config = parseArgs(args);

  function parseArgs(args) {
    const config = {
      baseUrl: 'http://localhost:3000',
      testSuite: 'standard',
      outputDir: './security-reports',
      timeout: 30000,
      skipTests: []
    };

    for (let i = 0; i < args.length; i++) {
      switch (args[i]) {
        case '--url':
        case '-u':
          config.baseUrl = args[++i];
          break;
        case '--suite':
        case '-s':
          config.testSuite = args[++i];
          break;
        case '--output':
        case '-o':
          config.outputDir = args[++i];
          break;
        case '--timeout':
        case '-t':
          config.timeout = parseInt(args[++i]);
          break;
        case '--skip':
          config.skipTests = args[++i].split(',');
          break;
        case '--help':
        case '-h':
          console.log(`
Security Test Runner

Usage: node security-test-runner.js [options]

Options:
  -u, --url <url>        Target URL (default: http://localhost:3000)
  -s, --suite <suite>    Test suite: quick, standard, comprehensive (default: standard)
  -o, --output <dir>     Output directory (default: ./security-reports)
  -t, --timeout <ms>     Request timeout in milliseconds (default: 30000)
  --skip <tests>         Comma-separated list of tests to skip
  -h, --help             Show this help message

Examples:
  node security-test-runner.js --url https://example.com --suite comprehensive
  node security-test-runner.js --url http://localhost:3000 --skip penetration-test,file-upload-security
          `);
          process.exit(0);
      }
    }

    return config;
  }

  async function runSecurityTests() {
    const runner = new SecurityTestRunner(config);
    
    try {
      console.log('🚀 Starting comprehensive security testing...');
      console.log('⚠️  WARNING: Only run against applications you own or have explicit permission to test');
      console.log('Proceeding in 5 seconds...\n');
      
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      const results = await runner.runComprehensiveSecurityTest();
      
      console.log('\n🎯 FINAL SECURITY ASSESSMENT RESULTS');
      console.log('=====================================');
      console.log(`Risk Level: ${results.summary.riskLevel}`);
      console.log(`Total Vulnerabilities: ${results.summary.totalVulnerabilities}`);
      console.log(`Critical: ${results.summary.severityBreakdown.critical}`);
      console.log(`High: ${results.summary.severityBreakdown.high}`);
      console.log(`Medium: ${results.summary.severityBreakdown.medium}`);
      console.log(`Low: ${results.summary.severityBreakdown.low}`);
      console.log(`Compliance Score: ${results.summary.complianceScore}%`);
      console.log(`Overall Risk Score: ${results.summary.overallRiskScore}`);
      
      // Exit with appropriate code
      const hasHighRisk = results.summary.riskLevel === 'CRITICAL' || 
                         results.summary.riskLevel === 'HIGH';
      process.exit(hasHighRisk ? 1 : 0);
      
    } catch (error) {
      console.error('❌ Security testing failed:', error);
      process.exit(1);
    }
  }
  
  runSecurityTests();
}

module.exports = SecurityTestRunner;
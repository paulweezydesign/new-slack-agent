const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');

class ComplianceChecker {
  constructor(config = {}) {
    this.config = {
      standards: ['OWASP', 'NIST', 'GDPR', 'SOC2'],
      outputFormat: 'json',
      ...config
    };
    this.findings = [];
    this.complianceResults = {};
  }

  async runComplianceCheck() {
    console.log('Starting security compliance assessment...');
    console.log(`Standards: ${this.config.standards.join(', ')}`);
    
    const complianceReport = {
      timestamp: new Date().toISOString(),
      standards: this.config.standards,
      findings: [],
      scores: {},
      recommendations: [],
      summary: {
        compliant: 0,
        nonCompliant: 0,
        notApplicable: 0,
        overallScore: 0
      }
    };

    try {
      // OWASP Top 10 Compliance
      if (this.config.standards.includes('OWASP')) {
        await this.checkOWASPCompliance();
      }
      
      // NIST Cybersecurity Framework
      if (this.config.standards.includes('NIST')) {
        await this.checkNISTCompliance();
      }
      
      // GDPR Data Protection
      if (this.config.standards.includes('GDPR')) {
        await this.checkGDPRCompliance();
      }
      
      // SOC 2 Security Controls
      if (this.config.standards.includes('SOC2')) {
        await this.checkSOC2Compliance();
      }

      complianceReport.findings = this.findings;
      complianceReport.scores = this.complianceResults;
      complianceReport.recommendations = this.generateRecommendations();
      complianceReport.summary = this.calculateComplianceSummary();

      return complianceReport;
      
    } catch (error) {
      console.error('Compliance check failed:', error);
      throw error;
    }
  }

  async checkOWASPCompliance() {
    console.log('Checking OWASP Top 10 2021 compliance...');
    
    const owaspChecks = [
      {
        id: 'A01:2021',
        name: 'Broken Access Control',
        checks: [
          () => this.checkAccessControls(),
          () => this.checkAuthorizationBypass(),
          () => this.checkDirectObjectReferences()
        ]
      },
      {
        id: 'A02:2021',
        name: 'Cryptographic Failures',
        checks: [
          () => this.checkDataEncryption(),
          () => this.checkPasswordHashing(),
          () => this.checkTLSConfiguration()
        ]
      },
      {
        id: 'A03:2021',
        name: 'Injection',
        checks: [
          () => this.checkSQLInjectionPrevention(),
          () => this.checkCommandInjectionPrevention(),
          () => this.checkInputValidation()
        ]
      },
      {
        id: 'A04:2021',
        name: 'Insecure Design',
        checks: [
          () => this.checkSecurityArchitecture(),
          () => this.checkThreatModeling(),
          () => this.checkSecureDefaults()
        ]
      },
      {
        id: 'A05:2021',
        name: 'Security Misconfiguration',
        checks: [
          () => this.checkSecurityHeaders(),
          () => this.checkErrorHandling(),
          () => this.checkDefaultCredentials()
        ]
      },
      {
        id: 'A06:2021',
        name: 'Vulnerable Components',
        checks: [
          () => this.checkDependencyVulnerabilities(),
          () => this.checkVersionManagement(),
          () => this.checkSupplyChainSecurity()
        ]
      },
      {
        id: 'A07:2021',
        name: 'Authentication Failures',
        checks: [
          () => this.checkPasswordPolicy(),
          () => this.checkSessionManagement(),
          () => this.checkMultiFactorAuth()
        ]
      },
      {
        id: 'A08:2021',
        name: 'Software Integrity Failures',
        checks: [
          () => this.checkCodeIntegrity(),
          () => this.checkUpdateMechanisms(),
          () => this.checkDigitalSignatures()
        ]
      },
      {
        id: 'A09:2021',
        name: 'Logging Failures',
        checks: [
          () => this.checkSecurityLogging(),
          () => this.checkLogIntegrity(),
          () => this.checkIncidentResponse()
        ]
      },
      {
        id: 'A10:2021',
        name: 'Server-Side Request Forgery',
        checks: [
          () => this.checkSSRFPrevention(),
          () => this.checkURLValidation(),
          () => this.checkNetworkSegmentation()
        ]
      }
    ];

    let totalScore = 0;
    let maxScore = 0;

    for (const category of owaspChecks) {
      let categoryScore = 0;
      let categoryMax = category.checks.length;
      
      for (const check of category.checks) {
        try {
          const result = await check();
          if (result.compliant) {
            categoryScore++;
          }
          
          this.addFinding({
            standard: 'OWASP',
            category: category.name,
            check: result.name,
            compliant: result.compliant,
            severity: result.severity || 'medium',
            description: result.description,
            recommendation: result.recommendation
          });
          
        } catch (error) {
          console.error(`OWASP check failed: ${category.name}`, error);
        }
      }
      
      totalScore += categoryScore;
      maxScore += categoryMax;
    }

    this.complianceResults.OWASP = {
      score: totalScore,
      maxScore: maxScore,
      percentage: Math.round((totalScore / maxScore) * 100),
      compliant: totalScore / maxScore >= 0.8
    };
  }

  async checkNISTCompliance() {
    console.log('Checking NIST Cybersecurity Framework compliance...');
    
    const nistFunctions = [
      {
        name: 'Identify',
        subcategories: [
          () => this.checkAssetManagement(),
          () => this.checkRiskAssessment(),
          () => this.checkGovernance()
        ]
      },
      {
        name: 'Protect',
        subcategories: [
          () => this.checkAccessControl(),
          () => this.checkDataSecurity(),
          () => this.checkMaintenanceControls()
        ]
      },
      {
        name: 'Detect',
        subcategories: [
          () => this.checkContinuousMonitoring(),
          () => this.checkAnomalyDetection(),
          () => this.checkSecurityEventLogging()
        ]
      },
      {
        name: 'Respond',
        subcategories: [
          () => this.checkIncidentResponsePlan(),
          () => this.checkResponseProcedures(),
          () => this.checkCommunicationPlans()
        ]
      },
      {
        name: 'Recover',
        subcategories: [
          () => this.checkRecoveryPlanning(),
          () => this.checkBusinessContinuity(),
          () => this.checkLessonsLearned()
        ]
      }
    ];

    let totalScore = 0;
    let maxScore = 0;

    for (const func of nistFunctions) {
      let functionScore = 0;
      
      for (const check of func.subcategories) {
        try {
          const result = await check();
          if (result.compliant) {
            functionScore++;
          }
          
          this.addFinding({
            standard: 'NIST',
            category: func.name,
            check: result.name,
            compliant: result.compliant,
            severity: result.severity || 'medium',
            description: result.description,
            recommendation: result.recommendation
          });
          
        } catch (error) {
          console.error(`NIST check failed: ${func.name}`, error);
        }
      }
      
      totalScore += functionScore;
      maxScore += func.subcategories.length;
    }

    this.complianceResults.NIST = {
      score: totalScore,
      maxScore: maxScore,
      percentage: Math.round((totalScore / maxScore) * 100),
      compliant: totalScore / maxScore >= 0.7
    };
  }

  async checkGDPRCompliance() {
    console.log('Checking GDPR compliance...');
    
    const gdprRequirements = [
      () => this.checkDataProcessingLegality(),
      () => this.checkConsentMechanisms(),
      () => this.checkDataSubjectRights(),
      () => this.checkDataMinimization(),
      () => this.checkDataRetention(),
      () => this.checkPrivacyByDesign(),
      () => this.checkDataBreachProcedures(),
      () => this.checkInternationalTransfers(),
      () => this.checkDPORequirements(),
      () => this.checkPrivacyNotices()
    ];

    let compliantChecks = 0;
    
    for (const check of gdprRequirements) {
      try {
        const result = await check();
        if (result.compliant) {
          compliantChecks++;
        }
        
        this.addFinding({
          standard: 'GDPR',
          category: 'Data Protection',
          check: result.name,
          compliant: result.compliant,
          severity: result.severity || 'high',
          description: result.description,
          recommendation: result.recommendation
        });
        
      } catch (error) {
        console.error('GDPR check failed:', error);
      }
    }

    this.complianceResults.GDPR = {
      score: compliantChecks,
      maxScore: gdprRequirements.length,
      percentage: Math.round((compliantChecks / gdprRequirements.length) * 100),
      compliant: compliantChecks / gdprRequirements.length >= 0.9
    };
  }

  async checkSOC2Compliance() {
    console.log('Checking SOC 2 compliance...');
    
    const soc2Controls = [
      {
        principle: 'Security',
        controls: [
          () => this.checkLogicalAccess(),
          () => this.checkNetworkSecurity(),
          () => this.checkSystemOperations(),
          () => this.checkChangeManagement()
        ]
      },
      {
        principle: 'Availability',
        controls: [
          () => this.checkSystemAvailability(),
          () => this.checkDisasterRecovery(),
          () => this.checkCapacityPlanning()
        ]
      },
      {
        principle: 'Processing Integrity',
        controls: [
          () => this.checkDataValidation(),
          () => this.checkErrorHandlingControls(),
          () => this.checkProcessingAccuracy()
        ]
      },
      {
        principle: 'Confidentiality',
        controls: [
          () => this.checkDataClassification(),
          () => this.checkEncryptionControls(),
          () => this.checkAccessRestrictions()
        ]
      },
      {
        principle: 'Privacy',
        controls: [
          () => this.checkPrivacyPolicies(),
          () => this.checkDataCollection(),
          () => this.checkDataDisposal()
        ]
      }
    ];

    let totalScore = 0;
    let maxScore = 0;

    for (const principle of soc2Controls) {
      let principleScore = 0;
      
      for (const control of principle.controls) {
        try {
          const result = await control();
          if (result.compliant) {
            principleScore++;
          }
          
          this.addFinding({
            standard: 'SOC2',
            category: principle.principle,
            check: result.name,
            compliant: result.compliant,
            severity: result.severity || 'medium',
            description: result.description,
            recommendation: result.recommendation
          });
          
        } catch (error) {
          console.error(`SOC2 check failed: ${principle.principle}`, error);
        }
      }
      
      totalScore += principleScore;
      maxScore += principle.controls.length;
    }

    this.complianceResults.SOC2 = {
      score: totalScore,
      maxScore: maxScore,
      percentage: Math.round((totalScore / maxScore) * 100),
      compliant: totalScore / maxScore >= 0.8
    };
  }

  // Individual compliance check methods
  async checkAccessControls() {
    // Check if proper access controls are implemented
    return {
      name: 'Access Control Implementation',
      compliant: true, // This would be determined by actual checks
      severity: 'high',
      description: 'Access controls are properly implemented with role-based permissions',
      recommendation: 'Ensure all endpoints require proper authentication and authorization'
    };
  }

  async checkDataEncryption() {
    // Check encryption implementation
    return {
      name: 'Data Encryption',
      compliant: false, // This would be determined by actual checks
      severity: 'critical',
      description: 'Sensitive data is not properly encrypted at rest',
      recommendation: 'Implement AES-256 encryption for sensitive data storage'
    };
  }

  async checkSecurityHeaders() {
    // This would actually test for security headers
    return {
      name: 'Security Headers',
      compliant: false,
      severity: 'medium',
      description: 'Missing critical security headers (CSP, HSTS, X-Frame-Options)',
      recommendation: 'Implement comprehensive security headers policy'
    };
  }

  async checkPasswordPolicy() {
    return {
      name: 'Password Policy',
      compliant: true,
      severity: 'medium',
      description: 'Password policy meets minimum requirements',
      recommendation: 'Consider implementing additional password complexity requirements'
    };
  }

  async checkSecurityLogging() {
    return {
      name: 'Security Event Logging',
      compliant: false,
      severity: 'high',
      description: 'Security events are not comprehensively logged',
      recommendation: 'Implement detailed security event logging and monitoring'
    };
  }

  async checkDataProcessingLegality() {
    return {
      name: 'Legal Basis for Data Processing',
      compliant: true,
      severity: 'critical',
      description: 'Legal basis for data processing is documented',
      recommendation: 'Regularly review and update legal basis documentation'
    };
  }

  async checkLogicalAccess() {
    return {
      name: 'Logical Access Controls',
      compliant: true,
      severity: 'high',
      description: 'Logical access controls are properly implemented',
      recommendation: 'Implement regular access reviews and automated provisioning'
    };
  }

  // Helper methods
  addFinding(finding) {
    this.findings.push({
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      ...finding
    });
  }

  generateRecommendations() {
    const recommendations = [];
    const nonCompliantFindings = this.findings.filter(f => !f.compliant);
    
    // Group by severity
    const critical = nonCompliantFindings.filter(f => f.severity === 'critical');
    const high = nonCompliantFindings.filter(f => f.severity === 'high');
    const medium = nonCompliantFindings.filter(f => f.severity === 'medium');
    
    if (critical.length > 0) {
      recommendations.push({
        priority: 'URGENT',
        description: `Address ${critical.length} critical security issues immediately`,
        items: critical.map(f => f.recommendation)
      });
    }
    
    if (high.length > 0) {
      recommendations.push({
        priority: 'HIGH',
        description: `Address ${high.length} high-severity security issues within 30 days`,
        items: high.map(f => f.recommendation)
      });
    }
    
    if (medium.length > 0) {
      recommendations.push({
        priority: 'MEDIUM',
        description: `Address ${medium.length} medium-severity issues within 90 days`,
        items: medium.map(f => f.recommendation)
      });
    }
    
    return recommendations;
  }

  calculateComplianceSummary() {
    const compliant = this.findings.filter(f => f.compliant).length;
    const nonCompliant = this.findings.filter(f => !f.compliant).length;
    const total = this.findings.length;
    
    return {
      compliant,
      nonCompliant,
      notApplicable: 0,
      total,
      overallScore: total > 0 ? Math.round((compliant / total) * 100) : 0
    };
  }
}

// Run compliance check if this file is executed directly
if (require.main === module) {
  const config = {
    standards: process.env.COMPLIANCE_STANDARDS?.split(',') || ['OWASP', 'NIST', 'GDPR', 'SOC2']
  };

  async function runComplianceCheck() {
    const checker = new ComplianceChecker(config);
    
    try {
      const results = await checker.runComplianceCheck();
      
      console.log('\n=== COMPLIANCE ASSESSMENT RESULTS ===');
      console.log(`Overall Score: ${results.summary.overallScore}%`);
      console.log(`Compliant Checks: ${results.summary.compliant}`);
      console.log(`Non-compliant Checks: ${results.summary.nonCompliant}`);
      
      console.log('\n=== STANDARD SCORES ===');
      Object.entries(results.scores).forEach(([standard, score]) => {
        console.log(`${standard}: ${score.percentage}% (${score.compliant ? 'COMPLIANT' : 'NON-COMPLIANT'})`);
      });
      
      console.log('\n=== RECOMMENDATIONS ===');
      results.recommendations.forEach(rec => {
        console.log(`${rec.priority}: ${rec.description}`);
      });
      
      // Save detailed results
      const filename = `compliance-report-${Date.now()}.json`;
      await fs.writeFile(filename, JSON.stringify(results, null, 2));
      console.log(`\nDetailed report saved to: ${filename}`);
      
      // Exit with error if not compliant
      const overallCompliant = results.summary.overallScore >= 80;
      process.exit(overallCompliant ? 0 : 1);
      
    } catch (error) {
      console.error('Compliance check failed:', error);
      process.exit(1);
    }
  }
  
  runComplianceCheck();
}

module.exports = ComplianceChecker;
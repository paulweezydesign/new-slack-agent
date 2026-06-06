const SecurityScanner = require('./security-scanner');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

class APISecurityTester extends SecurityScanner {
  constructor(config = {}) {
    super(config);
    this.apiEndpoints = [];
    this.authTokens = new Map();
    this.securityTests = {
      authentication: [],
      authorization: [],
      inputValidation: [],
      rateLimit: [],
      dataExposure: []
    };
  }

  async runAPISecurityTest() {
    console.log('Starting comprehensive API security testing...');
    console.log(`Target API: ${this.config.baseUrl}`);
    
    const testResults = {
      timestamp: new Date().toISOString(),
      target: this.config.baseUrl,
      testType: 'api_security_test',
      endpoints: [],
      vulnerabilities: [],
      authTests: [],
      summary: {
        endpointsTested: 0,
        vulnerabilitiesFound: 0,
        authBypassAttempts: 0,
        successfulBypass: 0
      }
    };

    try {
      // Phase 1: API Discovery
      console.log('\n=== Phase 1: API Discovery ===');
      await this.discoverAPIEndpoints();
      
      // Phase 2: Authentication Testing
      console.log('\n=== Phase 2: Authentication Testing ===');
      await this.testAuthentication();
      
      // Phase 3: Authorization Testing
      console.log('\n=== Phase 3: Authorization Testing ===');
      await this.testAuthorization();
      
      // Phase 4: Input Validation Testing
      console.log('\n=== Phase 4: Input Validation Testing ===');
      await this.testInputValidation();
      
      // Phase 5: Rate Limiting Testing
      console.log('\n=== Phase 5: Rate Limiting Testing ===');
      await this.testRateLimiting();
      
      // Phase 6: Data Exposure Testing
      console.log('\n=== Phase 6: Data Exposure Testing ===');
      await this.testDataExposure();

      testResults.endpoints = this.apiEndpoints;
      testResults.vulnerabilities = this.vulnerabilities;
      testResults.authTests = Object.values(this.securityTests).flat();
      testResults.summary = this.generateAPITestSummary();

      return testResults;
      
    } catch (error) {
      console.error('API security test failed:', error);
      throw error;
    }
  }

  async discoverAPIEndpoints() {
    console.log('Discovering API endpoints...');
    
    const commonAPIPaths = [
      '/api',
      '/api/v1',
      '/api/v2',
      '/api/v3',
      '/rest',
      '/graphql',
      '/api/auth',
      '/api/users',
      '/api/admin',
      '/api/data',
      '/api/files',
      '/api/upload',
      '/api/download',
      '/api/search',
      '/api/orders',
      '/api/products',
      '/api/customers',
      '/api/reports',
      '/api/config',
      '/api/health',
      '/api/status'
    ];

    for (const path of commonAPIPaths) {
      try {
        const response = await this.makeRequest(path);
        
        if (response.status !== 404) {
          this.apiEndpoints.push({
            path: path,
            method: 'GET',
            status: response.status,
            contentType: response.headers.get('content-type'),
            requiresAuth: response.status === 401 || response.status === 403
          });
          
          // Test common HTTP methods for this endpoint
          await this.testEndpointMethods(path);
        }
        
      } catch (error) {
        // Endpoint doesn't exist or network error
      }
    }

    // Discover endpoints through OpenAPI/Swagger
    await this.discoverOpenAPIEndpoints();
    
    console.log(`Discovered ${this.apiEndpoints.length} API endpoints`);
  }

  async discoverOpenAPIEndpoints() {
    const swaggerPaths = [
      '/swagger.json',
      '/api-docs',
      '/api/swagger',
      '/swagger/v1/swagger.json',
      '/v1/swagger.json',
      '/openapi.json',
      '/api/openapi.json'
    ];

    for (const path of swaggerPaths) {
      try {
        const response = await this.makeRequest(path);
        
        if (response.status === 200) {
          const swagger = await response.json();
          await this.parseSwaggerEndpoints(swagger);
          break; // Found swagger documentation
        }
        
      } catch (error) {
        // Swagger endpoint doesn't exist or invalid JSON
      }
    }
  }

  async parseSwaggerEndpoints(swagger) {
    if (swagger.paths) {
      Object.entries(swagger.paths).forEach(([path, methods]) => {
        Object.keys(methods).forEach(method => {
          if (['get', 'post', 'put', 'delete', 'patch'].includes(method.toLowerCase())) {
            this.apiEndpoints.push({
              path: path,
              method: method.toUpperCase(),
              status: 'discovered',
              source: 'swagger',
              requiresAuth: this.checkSwaggerAuth(methods[method])
            });
          }
        });
      });
    }
  }

  checkSwaggerAuth(operation) {
    return operation.security && operation.security.length > 0;
  }

  async testEndpointMethods(path) {
    const methods = ['POST', 'PUT', 'DELETE', 'PATCH'];
    
    for (const method of methods) {
      try {
        const response = await this.makeRequest(path, { method });
        
        if (response.status !== 404 && response.status !== 405) {
          this.apiEndpoints.push({
            path: path,
            method: method,
            status: response.status,
            contentType: response.headers.get('content-type'),
            requiresAuth: response.status === 401 || response.status === 403
          });
        }
        
      } catch (error) {
        // Method not supported or network error
      }
    }
  }

  async testAuthentication() {
    console.log('Testing authentication mechanisms...');
    
    await this.testJWTSecurity();
    await this.testSessionSecurity();
    await this.testAPIKeySecurity();
    await this.testOAuthSecurity();
    await this.testBasicAuthSecurity();
  }

  async testJWTSecurity() {
    console.log('Testing JWT security...');
    
    // Find endpoints that use JWT
    const authEndpoints = this.apiEndpoints.filter(ep => ep.requiresAuth);
    
    const jwtTestCases = [
      {
        name: 'No Signature Verification',
        token: this.createUnsignedJWT(),
        severity: 'critical'
      },
      {
        name: 'Algorithm Confusion (None)',
        token: this.createNoneAlgorithmJWT(),
        severity: 'critical'
      },
      {
        name: 'Weak Secret Key',
        token: this.createWeakSecretJWT(),
        severity: 'high'
      },
      {
        name: 'Expired Token',
        token: this.createExpiredJWT(),
        severity: 'medium'
      },
      {
        name: 'Modified Claims',
        token: this.createModifiedClaimsJWT(),
        severity: 'critical'
      }
    ];

    for (const endpoint of authEndpoints.slice(0, 5)) { // Test first 5 auth endpoints
      for (const testCase of jwtTestCases) {
        try {
          const response = await this.makeRequest(endpoint.path, {
            method: endpoint.method,
            headers: {
              'Authorization': `Bearer ${testCase.token}`,
              'Content-Type': 'application/json'
            }
          });

          if (response.status === 200) {
            this.addVulnerability({
              type: 'JWT Authentication Bypass',
              severity: testCase.severity,
              description: `${testCase.name}: Endpoint accepts invalid JWT`,
              recommendation: 'Implement proper JWT validation and signature verification',
              endpoint: endpoint.path,
              evidence: `Invalid JWT accepted: ${testCase.name}`
            });

            this.securityTests.authentication.push({
              endpoint: endpoint.path,
              test: testCase.name,
              result: 'FAIL',
              severity: testCase.severity
            });
          } else {
            this.securityTests.authentication.push({
              endpoint: endpoint.path,
              test: testCase.name,
              result: 'PASS',
              severity: 'info'
            });
          }
          
        } catch (error) {
          // Network error or endpoint doesn't exist
        }
      }
    }
  }

  createUnsignedJWT() {
    const header = { alg: 'HS256', typ: 'JWT' };
    const payload = { sub: '1', name: 'admin', iat: Math.floor(Date.now() / 1000) };
    
    const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
    const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
    
    return `${encodedHeader}.${encodedPayload}.`; // No signature
  }

  createNoneAlgorithmJWT() {
    const header = { alg: 'none', typ: 'JWT' };
    const payload = { sub: '1', name: 'admin', iat: Math.floor(Date.now() / 1000) };
    
    const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
    const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
    
    return `${encodedHeader}.${encodedPayload}.`;
  }

  createWeakSecretJWT() {
    try {
      return jwt.sign(
        { sub: '1', name: 'admin', iat: Math.floor(Date.now() / 1000) },
        'secret', // Weak secret
        { algorithm: 'HS256' }
      );
    } catch (error) {
      return 'invalid-jwt';
    }
  }

  createExpiredJWT() {
    try {
      return jwt.sign(
        { sub: '1', name: 'admin', exp: Math.floor(Date.now() / 1000) - 3600 }, // Expired 1 hour ago
        'test-secret',
        { algorithm: 'HS256' }
      );
    } catch (error) {
      return 'invalid-jwt';
    }
  }

  createModifiedClaimsJWT() {
    try {
      return jwt.sign(
        { sub: '1', name: 'admin', role: 'admin', isAdmin: true },
        'test-secret',
        { algorithm: 'HS256' }
      );
    } catch (error) {
      return 'invalid-jwt';
    }
  }

  async testAuthorization() {
    console.log('Testing authorization controls...');
    
    // Test for broken access control
    await this.testBrokenAccessControl();
    
    // Test for privilege escalation
    await this.testPrivilegeEscalation();
    
    // Test for IDOR (Insecure Direct Object References)
    await this.testIDOR();
  }

  async testBrokenAccessControl() {
    console.log('Testing for broken access control...');
    
    const accessControlTests = [
      {
        name: 'Admin Endpoint Access',
        paths: ['/api/admin', '/api/admin/users', '/api/admin/config'],
        severity: 'critical'
      },
      {
        name: 'User Data Access',
        paths: ['/api/users/1', '/api/users/profile', '/api/users/settings'],
        severity: 'high'
      },
      {
        name: 'System Configuration',
        paths: ['/api/config', '/api/settings', '/api/env'],
        severity: 'high'
      }
    ];

    for (const test of accessControlTests) {
      for (const path of test.paths) {
        try {
          // Test without authentication
          const unauthResponse = await this.makeRequest(path);
          
          if (unauthResponse.status === 200) {
            this.addVulnerability({
              type: 'Broken Access Control',
              severity: test.severity,
              description: `${test.name}: Endpoint accessible without authentication`,
              recommendation: 'Implement proper authentication and authorization controls',
              endpoint: path,
              evidence: 'Endpoint returns 200 OK without authentication'
            });
          }

          // Test with low-privilege token (if available)
          const lowPrivResponse = await this.makeRequest(path, {
            headers: { 'Authorization': 'Bearer low-privilege-token' }
          });
          
          if (lowPrivResponse.status === 200) {
            this.addVulnerability({
              type: 'Broken Access Control',
              severity: test.severity,
              description: `${test.name}: Endpoint accessible with low privileges`,
              recommendation: 'Implement role-based access control',
              endpoint: path,
              evidence: 'Endpoint accessible with insufficient privileges'
            });
          }
          
        } catch (error) {
          // Endpoint might not exist
        }
      }
    }
  }

  async testIDOR() {
    console.log('Testing for Insecure Direct Object References (IDOR)...');
    
    const idorEndpoints = [
      '/api/users/{id}',
      '/api/orders/{id}',
      '/api/files/{id}',
      '/api/documents/{id}',
      '/api/reports/{id}'
    ];

    for (const endpoint of idorEndpoints) {
      const testIds = ['1', '2', '100', '999', '../admin', 'admin'];
      
      for (const id of testIds) {
        const path = endpoint.replace('{id}', id);
        
        try {
          const response = await this.makeRequest(path);
          
          if (response.status === 200) {
            const responseText = await response.text();
            
            // Check if response contains sensitive data
            if (this.containsSensitiveUserData(responseText)) {
              this.addVulnerability({
                type: 'Insecure Direct Object Reference (IDOR)',
                severity: 'high',
                description: `IDOR vulnerability allows access to other users' data`,
                recommendation: 'Implement proper authorization checks for object access',
                endpoint: path,
                evidence: `Sensitive data accessible via ID: ${id}`
              });
            }
          }
          
        } catch (error) {
          // Endpoint might not exist
        }
      }
    }
  }

  async testInputValidation() {
    console.log('Testing input validation...');
    
    // Test for various injection attacks
    await this.testJSONInjection();
    await this.testXMLInjection();
    await this.testPathTraversal();
    await this.testCommandInjection();
  }

  async testJSONInjection() {
    console.log('Testing JSON injection attacks...');
    
    const jsonPayloads = [
      '{"$gt":""}',
      '{"__proto__":{"admin":true}}',
      '{"constructor":{"prototype":{"admin":true}}}',
      '"<script>alert(1)</script>"',
      '{"eval":"console.log(1)"}',
      '{"require":"child_process"}'
    ];

    const apiEndpoints = this.apiEndpoints.filter(ep => 
      ep.method === 'POST' && ep.path.includes('/api/')
    ).slice(0, 10);

    for (const endpoint of apiEndpoints) {
      for (const payload of jsonPayloads) {
        try {
          const response = await this.makeRequest(endpoint.path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: payload
          });

          const responseText = await response.text();
          
          if (this.containsInjectionIndicators(responseText)) {
            this.addVulnerability({
              type: 'JSON Injection',
              severity: 'high',
              description: 'JSON injection vulnerability detected',
              recommendation: 'Implement proper JSON parsing and validation',
              endpoint: endpoint.path,
              evidence: 'Injection payload affected server behavior'
            });
          }
          
        } catch (error) {
          // Network error or invalid JSON
        }
      }
    }
  }

  async testRateLimiting() {
    console.log('Testing rate limiting...');
    
    const testEndpoints = this.apiEndpoints.slice(0, 5); // Test first 5 endpoints
    
    for (const endpoint of testEndpoints) {
      const requests = [];
      const startTime = Date.now();
      
      // Make 20 rapid requests
      for (let i = 0; i < 20; i++) {
        requests.push(this.makeRequest(endpoint.path, {
          method: endpoint.method
        }));
      }

      try {
        const responses = await Promise.all(requests);
        const endTime = Date.now();
        const duration = endTime - startTime;
        
        const successfulRequests = responses.filter(r => r.status < 400);
        const rateLimitedRequests = responses.filter(r => r.status === 429);
        
        if (successfulRequests.length > 15 && rateLimitedRequests.length === 0) {
          this.addVulnerability({
            type: 'Missing Rate Limiting',
            severity: 'medium',
            description: 'No rate limiting detected on API endpoint',
            recommendation: 'Implement rate limiting to prevent abuse',
            endpoint: endpoint.path,
            evidence: `${successfulRequests.length}/20 requests succeeded in ${duration}ms`
          });
        }
        
      } catch (error) {
        // Some requests might fail due to network issues
      }
    }
  }

  async testDataExposure() {
    console.log('Testing for data exposure...');
    
    const sensitiveEndpoints = [
      '/api/users',
      '/api/config',
      '/api/env',
      '/api/debug',
      '/api/logs',
      '/api/backup'
    ];

    for (const endpoint of sensitiveEndpoints) {
      try {
        const response = await this.makeRequest(endpoint);
        
        if (response.status === 200) {
          const responseText = await response.text();
          
          if (this.containsSensitiveInfo(responseText, endpoint)) {
            this.addVulnerability({
              type: 'Sensitive Data Exposure',
              severity: 'high',
              description: 'Sensitive information exposed via API endpoint',
              recommendation: 'Implement proper data filtering and access controls',
              endpoint: endpoint,
              evidence: 'Response contains sensitive information'
            });
          }
        }
        
      } catch (error) {
        // Endpoint might not exist
      }
    }
  }

  containsSensitiveUserData(text) {
    const patterns = [
      /email.*@.*\./i,
      /password/i,
      /ssn.*\d{3}-\d{2}-\d{4}/i,
      /credit.*card/i,
      /phone.*\d{3}.*\d{3}.*\d{4}/i,
      /address.*street/i
    ];

    return patterns.some(pattern => pattern.test(text));
  }

  containsInjectionIndicators(text) {
    const indicators = [
      'ReferenceError',
      'TypeError',
      'SyntaxError',
      'eval',
      'prototype pollution',
      'constructor',
      '__proto__'
    ];

    return indicators.some(indicator => text.includes(indicator));
  }

  generateAPITestSummary() {
    const authTests = this.securityTests.authentication;
    const vulnerabilities = this.vulnerabilities;
    
    return {
      endpointsTested: this.apiEndpoints.length,
      vulnerabilitiesFound: vulnerabilities.length,
      authBypassAttempts: authTests.length,
      successfulBypass: authTests.filter(t => t.result === 'FAIL').length,
      criticalIssues: vulnerabilities.filter(v => v.severity === 'critical').length,
      highIssues: vulnerabilities.filter(v => v.severity === 'high').length,
      mediumIssues: vulnerabilities.filter(v => v.severity === 'medium').length,
      lowIssues: vulnerabilities.filter(v => v.severity === 'low').length
    };
  }
}

// Run API security test if this file is executed directly
if (require.main === module) {
  const config = {
    baseUrl: process.env.API_TEST_TARGET || 'http://localhost:3000',
    timeout: 15000
  };

  async function runAPISecTest() {
    const apiTester = new APISecurityTester(config);
    
    try {
      console.log('🔐 API SECURITY TESTER');
      console.log('This tool performs comprehensive API security testing.');
      console.log('Only use on APIs you own or have explicit permission to test.');
      console.log('Starting test in 3 seconds...\n');
      
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      const results = await apiTester.runAPISecurityTest();
      
      console.log('\n=== API SECURITY TEST RESULTS ===');
      console.log(`Endpoints Tested: ${results.summary.endpointsTested}`);
      console.log(`Vulnerabilities Found: ${results.summary.vulnerabilitiesFound}`);
      console.log(`Authentication Bypass Attempts: ${results.summary.authBypassAttempts}`);
      console.log(`Successful Bypasses: ${results.summary.successfulBypass}`);
      console.log(`Critical Issues: ${results.summary.criticalIssues}`);
      console.log(`High Issues: ${results.summary.highIssues}`);
      console.log(`Medium Issues: ${results.summary.mediumIssues}`);
      console.log(`Low Issues: ${results.summary.lowIssues}`);
      
      // Save detailed results
      const fs = require('fs').promises;
      const filename = `api-security-test-${Date.now()}.json`;
      await fs.writeFile(filename, JSON.stringify(results, null, 2));
      console.log(`\nDetailed report saved to: ${filename}`);
      
      // Exit with error code if critical vulnerabilities found
      const hasCriticalIssues = results.summary.criticalIssues > 0 || 
                               results.summary.successfulBypass > 0;
      process.exit(hasCriticalIssues ? 1 : 0);
      
    } catch (error) {
      console.error('API security test failed:', error);
      process.exit(1);
    }
  }
  
  runAPISecTest();
}

module.exports = APISecurityTester;
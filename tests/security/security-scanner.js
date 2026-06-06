const fetch = require('node-fetch');
const crypto = require('crypto');

class SecurityScanner {
  constructor(config = {}) {
    this.config = {
      baseUrl: 'http://localhost:3000',
      timeout: 10000,
      userAgent: 'Security-Scanner/1.0',
      maxRedirects: 5,
      ...config
    };
    this.vulnerabilities = [];
    this.scanResults = {};
  }

  async runSecurityScan() {
    console.log('Starting comprehensive security scan...');
    console.log(`Target: ${this.config.baseUrl}`);
    
    const scanResults = {
      timestamp: new Date().toISOString(),
      target: this.config.baseUrl,
      scanType: 'security_scan',
      vulnerabilities: [],
      summary: {
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
        info: 0
      }
    };

    try {
      // Basic security headers check
      await this.scanSecurityHeaders();
      
      // SSL/TLS configuration
      await this.scanSSLConfiguration();
      
      // Information disclosure
      await this.scanInformationDisclosure();
      
      // Authentication mechanisms
      await this.scanAuthentication();
      
      // Session management
      await this.scanSessionManagement();
      
      // Cross-Site Scripting (XSS)
      await this.scanXSS();
      
      // SQL Injection
      await this.scanSQLInjection();
      
      // Cross-Site Request Forgery (CSRF)
      await this.scanCSRF();
      
      // Input validation
      await this.scanInputValidation();
      
      // Error handling
      await this.scanErrorHandling();

      scanResults.vulnerabilities = this.vulnerabilities;
      scanResults.summary = this.calculateSeveritySummary();

      return scanResults;
      
    } catch (error) {
      console.error('Security scan failed:', error);
      throw error;
    }
  }

  async makeRequest(path, options = {}) {
    const url = `${this.config.baseUrl}${path}`;
    const defaultOptions = {
      timeout: this.config.timeout,
      headers: {
        'User-Agent': this.config.userAgent,
        ...options.headers
      },
      redirect: 'manual'
    };

    const requestOptions = { ...defaultOptions, ...options };
    
    try {
      const response = await fetch(url, requestOptions);
      return response;
    } catch (error) {
      throw error;
    }
  }

  async scanSecurityHeaders() {
    console.log('Scanning security headers...');
    
    try {
      const response = await this.makeRequest('/');
      const headers = response.headers;
      
      const securityHeaders = {
        'strict-transport-security': 'HSTS not implemented',
        'content-security-policy': 'CSP not implemented',
        'x-frame-options': 'Clickjacking protection missing',
        'x-content-type-options': 'MIME sniffing protection missing',
        'x-xss-protection': 'XSS protection header missing',
        'referrer-policy': 'Referrer policy not set',
        'permissions-policy': 'Permissions policy not configured'
      };

      for (const [header, description] of Object.entries(securityHeaders)) {
        if (!headers.get(header)) {
          this.addVulnerability({
            type: 'Missing Security Header',
            severity: header === 'content-security-policy' ? 'high' : 'medium',
            description: description,
            recommendation: `Implement ${header} header`,
            endpoint: '/',
            evidence: `Header '${header}' not found in response`
          });
        }
      }

      // Check for information disclosure headers
      const disclosureHeaders = ['server', 'x-powered-by', 'x-aspnet-version'];
      disclosureHeaders.forEach(header => {
        const value = headers.get(header);
        if (value) {
          this.addVulnerability({
            type: 'Information Disclosure',
            severity: 'low',
            description: `Server information disclosed in ${header} header`,
            recommendation: `Remove or obfuscate ${header} header`,
            endpoint: '/',
            evidence: `${header}: ${value}`
          });
        }
      });

    } catch (error) {
      console.error('Security headers scan failed:', error.message);
    }
  }

  async scanInformationDisclosure() {
    console.log('Scanning for information disclosure...');
    
    const testPaths = [
      '/.env',
      '/config.json',
      '/package.json',
      '/.git/config',
      '/robots.txt',
      '/sitemap.xml',
      '/backup.sql',
      '/database.sql',
      '/phpinfo.php',
      '/info.php',
      '/test.php',
      '/admin',
      '/administrator',
      '/api/swagger',
      '/api/docs',
      '/graphql',
      '/.well-known/security.txt'
    ];

    for (const path of testPaths) {
      try {
        const response = await this.makeRequest(path);
        
        if (response.status === 200) {
          const contentType = response.headers.get('content-type') || '';
          const isJsonOrText = contentType.includes('application/json') || 
                              contentType.includes('text/');
          
          if (isJsonOrText) {
            const responseText = await response.text();
            
            // Check for sensitive information patterns
            if (this.containsSensitiveInfo(responseText, path)) {
              this.addVulnerability({
                type: 'Information Disclosure',
                severity: this.getSeverityForPath(path),
                description: `Sensitive information exposed at ${path}`,
                recommendation: `Restrict access to ${path} or remove sensitive content`,
                endpoint: path,
                evidence: `Accessible file contains sensitive information`
              });
            }
          }
        }
        
      } catch (error) {
        // Path doesn't exist or network error - this is expected
      }
    }
  }

  async scanAuthentication() {
    console.log('Scanning authentication mechanisms...');
    
    const authEndpoints = [
      '/api/auth/login',
      '/api/auth/signin',
      '/login',
      '/signin',
      '/api/login',
      '/auth/login'
    ];

    for (const endpoint of authEndpoints) {
      try {
        // Test for weak password requirements
        const weakCredentials = [
          { username: 'admin', password: 'admin' },
          { username: 'admin', password: 'password' },
          { username: 'admin', password: '123456' },
          { username: 'test', password: 'test' },
          { username: 'guest', password: 'guest' }
        ];

        for (const creds of weakCredentials) {
          const response = await this.makeRequest(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(creds)
          });

          if (response.status === 200 || response.status === 302) {
            this.addVulnerability({
              type: 'Weak Authentication',
              severity: 'critical',
              description: `Default or weak credentials accepted: ${creds.username}/${creds.password}`,
              recommendation: 'Enforce strong password policies and disable default accounts',
              endpoint: endpoint,
              evidence: `Successful login with weak credentials`
            });
          }
        }

        // Test for brute force protection
        await this.testBruteForceProtection(endpoint);
        
      } catch (error) {
        // Endpoint might not exist
      }
    }
  }

  async testBruteForceProtection(endpoint) {
    const attempts = [];
    const testCredentials = { username: 'testuser', password: 'wrongpassword' };
    
    // Make multiple failed login attempts
    for (let i = 0; i < 10; i++) {
      try {
        const startTime = Date.now();
        const response = await this.makeRequest(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(testCredentials)
        });
        const responseTime = Date.now() - startTime;
        
        attempts.push({
          attempt: i + 1,
          status: response.status,
          responseTime: responseTime
        });
        
      } catch (error) {
        // Network errors are acceptable
      }
    }

    // Analyze if rate limiting is in place
    const successfulAttempts = attempts.filter(a => a.responseTime < 5000);
    if (successfulAttempts.length >= 8) {
      this.addVulnerability({
        type: 'Insufficient Brute Force Protection',
        severity: 'high',
        description: 'No rate limiting detected on authentication endpoint',
        recommendation: 'Implement rate limiting and account lockout mechanisms',
        endpoint: endpoint,
        evidence: `${successfulAttempts.length}/10 rapid attempts succeeded`
      });
    }
  }

  async scanXSS() {
    console.log('Scanning for Cross-Site Scripting (XSS) vulnerabilities...');
    
    const xssPayloads = [
      '<script>alert("XSS")</script>',
      '"><script>alert("XSS")</script>',
      "'><script>alert('XSS')</script>",
      'javascript:alert("XSS")',
      '<img src=x onerror=alert("XSS")>',
      '<svg onload=alert("XSS")>',
      '${alert("XSS")}',
      '{{alert("XSS")}}',
      '<iframe src="javascript:alert(\'XSS\')"></iframe>'
    ];

    const testEndpoints = [
      { path: '/search', param: 'q' },
      { path: '/api/search', param: 'query' },
      { path: '/contact', param: 'message' },
      { path: '/comment', param: 'text' }
    ];

    for (const endpoint of testEndpoints) {
      for (const payload of xssPayloads) {
        try {
          // Test GET parameter injection
          const getResponse = await this.makeRequest(
            `${endpoint.path}?${endpoint.param}=${encodeURIComponent(payload)}`
          );
          
          if (getResponse.status === 200) {
            const responseText = await getResponse.text();
            if (responseText.includes(payload) && !this.isPayloadProperlyEscaped(responseText, payload)) {
              this.addVulnerability({
                type: 'Cross-Site Scripting (XSS)',
                severity: 'high',
                description: 'Reflected XSS vulnerability in GET parameter',
                recommendation: 'Implement proper input validation and output encoding',
                endpoint: endpoint.path,
                evidence: `Payload reflected unescaped: ${payload.substring(0, 50)}...`
              });
            }
          }

          // Test POST parameter injection
          const postResponse = await this.makeRequest(endpoint.path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ [endpoint.param]: payload })
          });

          if (postResponse.status === 200) {
            const responseText = await postResponse.text();
            if (responseText.includes(payload) && !this.isPayloadProperlyEscaped(responseText, payload)) {
              this.addVulnerability({
                type: 'Cross-Site Scripting (XSS)',
                severity: 'high',
                description: 'Reflected XSS vulnerability in POST parameter',
                recommendation: 'Implement proper input validation and output encoding',
                endpoint: endpoint.path,
                evidence: `Payload reflected unescaped: ${payload.substring(0, 50)}...`
              });
            }
          }
          
        } catch (error) {
          // Network errors are acceptable
        }
      }
    }
  }

  async scanSQLInjection() {
    console.log('Scanning for SQL Injection vulnerabilities...');
    
    const sqlPayloads = [
      "' OR '1'='1",
      "' OR '1'='1' --",
      "' OR '1'='1' /*",
      "'; DROP TABLE users; --",
      "' UNION SELECT NULL,NULL,NULL --",
      "1' OR '1'='1",
      "admin'--",
      "admin' #",
      "admin'/*",
      "' OR 1=1#",
      "' OR 1=1--",
      "') OR '1'='1--",
      "') OR ('1'='1--"
    ];

    const testEndpoints = [
      { path: '/api/users', param: 'id' },
      { path: '/api/search', param: 'query' },
      { path: '/login', param: 'username' },
      { path: '/api/products', param: 'category' }
    ];

    for (const endpoint of testEndpoints) {
      for (const payload of sqlPayloads) {
        try {
          // Test GET parameter injection
          const getResponse = await this.makeRequest(
            `${endpoint.path}?${endpoint.param}=${encodeURIComponent(payload)}`
          );
          
          const responseText = await getResponse.text();
          if (this.containsSQLError(responseText)) {
            this.addVulnerability({
              type: 'SQL Injection',
              severity: 'critical',
              description: 'SQL injection vulnerability detected via GET parameter',
              recommendation: 'Use parameterized queries and input validation',
              endpoint: endpoint.path,
              evidence: 'SQL error messages detected in response'
            });
          }

          // Test POST parameter injection
          const postResponse = await this.makeRequest(endpoint.path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ [endpoint.param]: payload })
          });

          const postResponseText = await postResponse.text();
          if (this.containsSQLError(postResponseText)) {
            this.addVulnerability({
              type: 'SQL Injection',
              severity: 'critical',
              description: 'SQL injection vulnerability detected via POST parameter',
              recommendation: 'Use parameterized queries and input validation',
              endpoint: endpoint.path,
              evidence: 'SQL error messages detected in response'
            });
          }
          
        } catch (error) {
          // Network errors are acceptable
        }
      }
    }
  }

  containsSensitiveInfo(text, path) {
    const sensitivePatterns = [
      /password\s*[:=]\s*["']?[^"'\s]+/i,
      /api[_-]?key\s*[:=]\s*["']?[^"'\s]+/i,
      /secret\s*[:=]\s*["']?[^"'\s]+/i,
      /token\s*[:=]\s*["']?[^"'\s]+/i,
      /database[_-]?url\s*[:=]/i,
      /mongodb[_-]?uri\s*[:=]/i,
      /mysql[_-]?host\s*[:=]/i,
      /private[_-]?key\s*[:=]/i
    ];

    return sensitivePatterns.some(pattern => pattern.test(text));
  }

  getSeverityForPath(path) {
    if (path.includes('.env') || path.includes('config') || path.includes('.git')) {
      return 'critical';
    }
    if (path.includes('backup') || path.includes('database') || path.includes('admin')) {
      return 'high';
    }
    return 'medium';
  }

  isPayloadProperlyEscaped(text, payload) {
    // Check if dangerous characters are properly escaped
    const escapedPayload = payload
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;');
    
    return text.includes(escapedPayload);
  }

  containsSQLError(text) {
    const sqlErrorPatterns = [
      /sql syntax.*mysql/i,
      /warning.*mysql_/i,
      /valid mysql result/i,
      /postgresql.*error/i,
      /warning.*pg_/i,
      /valid postgresql result/i,
      /sqlite_exec/i,
      /sqlite error/i,
      /oracle error/i,
      /oracle.*driver/i,
      /sqlserver.*driver/i,
      /microsoft.*odbc.*sql/i,
      /unclosed quotation mark/i,
      /quoted string not properly terminated/i
    ];

    return sqlErrorPatterns.some(pattern => pattern.test(text));
  }

  addVulnerability(vulnerability) {
    this.vulnerabilities.push({
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      ...vulnerability
    });
  }

  calculateSeveritySummary() {
    const summary = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      info: 0
    };

    this.vulnerabilities.forEach(vuln => {
      if (summary.hasOwnProperty(vuln.severity)) {
        summary[vuln.severity]++;
      }
    });

    return summary;
  }
}

module.exports = SecurityScanner;
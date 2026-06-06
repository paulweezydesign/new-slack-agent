const http = require('http');
const https = require('https');
const { URL } = require('url');

class LoadTester {
  constructor(config) {
    this.config = {
      baseUrl: 'http://localhost:3000',
      concurrency: 10,
      duration: 30000, // 30 seconds
      rampUpTime: 5000, // 5 seconds
      ...config
    };
    this.results = {
      requests: 0,
      responses: 0,
      errors: 0,
      responseTimes: [],
      statusCodes: {},
      startTime: null,
      endTime: null
    };
  }

  async runTest(scenarios) {
    console.log('Starting load test...');
    console.log(`Base URL: ${this.config.baseUrl}`);
    console.log(`Concurrency: ${this.config.concurrency}`);
    console.log(`Duration: ${this.config.duration}ms`);
    
    this.results.startTime = Date.now();
    
    const workers = [];
    for (let i = 0; i < this.config.concurrency; i++) {
      workers.push(this.runWorker(scenarios));
    }
    
    await Promise.all(workers);
    
    this.results.endTime = Date.now();
    return this.generateReport();
  }

  async runWorker(scenarios) {
    const endTime = Date.now() + this.config.duration;
    
    while (Date.now() < endTime) {
      for (const scenario of scenarios) {
        if (Date.now() >= endTime) break;
        
        try {
          await this.executeScenario(scenario);
        } catch (error) {
          this.results.errors++;
          console.error('Scenario error:', error.message);
        }
        
        // Small delay between requests
        await this.sleep(Math.random() * 100);
      }
    }
  }

  async executeScenario(scenario) {
    const startTime = Date.now();
    this.results.requests++;
    
    return new Promise((resolve, reject) => {
      const url = new URL(scenario.path, this.config.baseUrl);
      const client = url.protocol === 'https:' ? https : http;
      
      const options = {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search,
        method: scenario.method || 'GET',
        headers: {
          'User-Agent': 'LoadTester/1.0',
          'Accept': 'application/json',
          ...scenario.headers
        }
      };

      const req = client.request(options, (res) => {
        let data = '';
        
        res.on('data', (chunk) => {
          data += chunk;
        });
        
        res.on('end', () => {
          const responseTime = Date.now() - startTime;
          this.results.responses++;
          this.results.responseTimes.push(responseTime);
          
          const statusCode = res.statusCode;
          this.results.statusCodes[statusCode] = (this.results.statusCodes[statusCode] || 0) + 1;
          
          if (scenario.validate) {
            try {
              scenario.validate(res, data);
            } catch (validationError) {
              this.results.errors++;
              console.error('Validation error:', validationError.message);
            }
          }
          
          resolve();
        });
      });

      req.on('error', (error) => {
        this.results.errors++;
        reject(error);
      });

      if (scenario.body) {
        req.write(JSON.stringify(scenario.body));
      }

      req.end();
    });
  }

  generateReport() {
    const totalTime = this.results.endTime - this.results.startTime;
    const avgResponseTime = this.results.responseTimes.reduce((a, b) => a + b, 0) / this.results.responseTimes.length;
    const sortedTimes = this.results.responseTimes.sort((a, b) => a - b);
    const p95 = sortedTimes[Math.floor(sortedTimes.length * 0.95)];
    const p99 = sortedTimes[Math.floor(sortedTimes.length * 0.99)];
    const rps = this.results.responses / (totalTime / 1000);

    return {
      summary: {
        totalRequests: this.results.requests,
        totalResponses: this.results.responses,
        totalErrors: this.results.errors,
        successRate: ((this.results.responses - this.results.errors) / this.results.responses * 100).toFixed(2) + '%',
        totalTime: totalTime + 'ms',
        requestsPerSecond: rps.toFixed(2)
      },
      responseTimes: {
        average: avgResponseTime.toFixed(2) + 'ms',
        min: Math.min(...this.results.responseTimes) + 'ms',
        max: Math.max(...this.results.responseTimes) + 'ms',
        p95: p95 + 'ms',
        p99: p99 + 'ms'
      },
      statusCodes: this.results.statusCodes
    };
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Test scenarios
const authScenarios = [
  {
    name: 'Homepage Load',
    path: '/',
    method: 'GET',
    validate: (res, data) => {
      if (res.statusCode !== 200) {
        throw new Error(`Expected 200, got ${res.statusCode}`);
      }
    }
  },
  {
    name: 'API Health Check',
    path: '/api/health',
    method: 'GET',
    validate: (res, data) => {
      if (res.statusCode !== 200) {
        throw new Error(`Expected 200, got ${res.statusCode}`);
      }
    }
  },
  {
    name: 'Login Attempt',
    path: '/api/auth/signin',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: {
      email: 'test@example.com',
      password: 'password123'
    }
  }
];

const projectScenarios = [
  {
    name: 'Projects List',
    path: '/api/projects',
    method: 'GET',
    headers: {
      'Authorization': 'Bearer test-token'
    }
  },
  {
    name: 'Agents List',
    path: '/api/agents',
    method: 'GET',
    headers: {
      'Authorization': 'Bearer test-token'
    }
  }
];

// Run tests if this file is executed directly
if (require.main === module) {
  const config = {
    baseUrl: process.env.TEST_BASE_URL || 'http://localhost:3000',
    concurrency: parseInt(process.env.TEST_CONCURRENCY) || 5,
    duration: parseInt(process.env.TEST_DURATION) || 10000
  };

  const loadTester = new LoadTester(config);
  
  async function runAllTests() {
    console.log('=== Authentication Load Test ===');
    const authResults = await loadTester.runTest(authScenarios);
    console.log(JSON.stringify(authResults, null, 2));
    
    console.log('\n=== Project API Load Test ===');
    const projectResults = await loadTester.runTest(projectScenarios);
    console.log(JSON.stringify(projectResults, null, 2));
  }

  runAllTests().catch(console.error);
}

module.exports = LoadTester;
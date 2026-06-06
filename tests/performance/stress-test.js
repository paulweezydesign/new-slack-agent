const LoadTester = require('./load-test');

class StressTester extends LoadTester {
  constructor(config) {
    super({
      concurrency: 50,
      duration: 60000, // 1 minute
      rampUpTime: 10000, // 10 seconds
      maxConcurrency: 200,
      ...config
    });
    
    this.currentConcurrency = 1;
    this.rampUpStep = Math.ceil(this.config.concurrency / (this.config.rampUpTime / 1000));
  }

  async runStressTest(scenarios) {
    console.log('Starting stress test with gradual ramp-up...');
    console.log(`Starting concurrency: 1`);
    console.log(`Target concurrency: ${this.config.concurrency}`);
    console.log(`Max concurrency: ${this.config.maxConcurrency}`);
    console.log(`Ramp-up time: ${this.config.rampUpTime}ms`);
    console.log(`Test duration: ${this.config.duration}ms`);
    
    this.results.startTime = Date.now();
    const endTime = Date.now() + this.config.duration;
    
    // Phase 1: Ramp-up
    await this.rampUpPhase(scenarios);
    
    // Phase 2: Sustained load
    if (Date.now() < endTime) {
      await this.sustainedLoadPhase(scenarios, endTime);
    }
    
    // Phase 3: Spike test
    await this.spikeTestPhase(scenarios);
    
    this.results.endTime = Date.now();
    return this.generateStressReport();
  }

  async rampUpPhase(scenarios) {
    console.log('\n--- Ramp-up Phase ---');
    const rampUpEnd = Date.now() + this.config.rampUpTime;
    const workers = [];
    
    while (Date.now() < rampUpEnd && this.currentConcurrency <= this.config.concurrency) {
      // Add new workers gradually
      const newWorkers = Math.min(this.rampUpStep, this.config.concurrency - workers.length);
      
      for (let i = 0; i < newWorkers; i++) {
        workers.push(this.runTimedWorker(scenarios, rampUpEnd));
      }
      
      this.currentConcurrency = workers.length;
      console.log(`Current concurrency: ${this.currentConcurrency}`);
      
      await this.sleep(1000); // Add workers every second
    }
    
    await Promise.all(workers);
    console.log('Ramp-up phase completed');
  }

  async sustainedLoadPhase(scenarios, endTime) {
    console.log('\n--- Sustained Load Phase ---');
    const workers = [];
    
    for (let i = 0; i < this.config.concurrency; i++) {
      workers.push(this.runTimedWorker(scenarios, endTime));
    }
    
    await Promise.all(workers);
    console.log('Sustained load phase completed');
  }

  async spikeTestPhase(scenarios) {
    console.log('\n--- Spike Test Phase ---');
    const spikeDuration = 5000; // 5 seconds
    const spikeEndTime = Date.now() + spikeDuration;
    const spikeWorkers = [];
    
    // Sudden spike to maximum concurrency
    for (let i = 0; i < this.config.maxConcurrency; i++) {
      spikeWorkers.push(this.runTimedWorker(scenarios, spikeEndTime));
    }
    
    console.log(`Spike test: ${this.config.maxConcurrency} concurrent users for ${spikeDuration}ms`);
    
    await Promise.all(spikeWorkers);
    console.log('Spike test phase completed');
  }

  async runTimedWorker(scenarios, endTime) {
    while (Date.now() < endTime) {
      for (const scenario of scenarios) {
        if (Date.now() >= endTime) break;
        
        try {
          await this.executeScenario(scenario);
        } catch (error) {
          this.results.errors++;
          // Don't log every error in stress test to avoid spam
        }
        
        // Shorter delay in stress test
        await this.sleep(Math.random() * 50);
      }
    }
  }

  generateStressReport() {
    const baseReport = this.generateReport();
    const totalTime = this.results.endTime - this.results.startTime;
    
    // Additional stress test metrics
    const errorRate = (this.results.errors / this.results.requests * 100).toFixed(2);
    const throughput = this.results.responses / (totalTime / 1000);
    
    return {
      ...baseReport,
      stressMetrics: {
        peakConcurrency: this.config.maxConcurrency,
        sustainedConcurrency: this.config.concurrency,
        errorRate: errorRate + '%',
        throughput: throughput.toFixed(2) + ' req/s',
        testPhases: {
          rampUp: this.config.rampUpTime + 'ms',
          sustained: (this.config.duration - this.config.rampUpTime) + 'ms',
          spike: '5000ms'
        }
      },
      thresholds: {
        errorRateThreshold: '5%',
        responseTimeThreshold: '2000ms',
        throughputThreshold: '100 req/s',
        passed: {
          errorRate: parseFloat(errorRate) < 5,
          avgResponseTime: parseFloat(baseReport.responseTimes.average) < 2000,
          throughput: throughput > 100
        }
      }
    };
  }
}

// Memory and CPU monitoring
class ResourceMonitor {
  constructor() {
    this.measurements = [];
    this.interval = null;
  }

  start() {
    this.interval = setInterval(() => {
      const usage = process.memoryUsage();
      const cpuUsage = process.cpuUsage();
      
      this.measurements.push({
        timestamp: Date.now(),
        memory: {
          rss: usage.rss,
          heapUsed: usage.heapUsed,
          heapTotal: usage.heapTotal,
          external: usage.external
        },
        cpu: cpuUsage
      });
    }, 1000);
  }

  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  getReport() {
    if (this.measurements.length === 0) return null;

    const memoryUsages = this.measurements.map(m => m.memory.heapUsed);
    const maxMemory = Math.max(...memoryUsages);
    const avgMemory = memoryUsages.reduce((a, b) => a + b, 0) / memoryUsages.length;

    return {
      memory: {
        peak: (maxMemory / 1024 / 1024).toFixed(2) + ' MB',
        average: (avgMemory / 1024 / 1024).toFixed(2) + ' MB',
        samples: this.measurements.length
      },
      duration: this.measurements.length + ' seconds'
    };
  }
}

// Advanced stress test scenarios
const stressScenarios = [
  {
    name: 'Heavy Authentication Load',
    path: '/api/auth/signin',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: { email: 'stress@test.com', password: 'password123' }
  },
  {
    name: 'Concurrent Project Creation',
    path: '/api/projects',
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: {
      name: 'Stress Test Project',
      description: 'Created during stress testing'
    }
  },
  {
    name: 'Heavy API Reads',
    path: '/api/projects',
    method: 'GET',
    headers: { 'Authorization': 'Bearer test-token' }
  },
  {
    name: 'Agent List Heavy Load',
    path: '/api/agents',
    method: 'GET',
    headers: { 'Authorization': 'Bearer test-token' }
  },
  {
    name: 'Database Query Stress',
    path: '/api/dashboard/stats',
    method: 'GET',
    headers: { 'Authorization': 'Bearer test-token' }
  }
];

// Run stress test if this file is executed directly
if (require.main === module) {
  const config = {
    baseUrl: process.env.STRESS_BASE_URL || 'http://localhost:3000',
    concurrency: parseInt(process.env.STRESS_CONCURRENCY) || 20,
    maxConcurrency: parseInt(process.env.STRESS_MAX_CONCURRENCY) || 100,
    duration: parseInt(process.env.STRESS_DURATION) || 30000
  };

  async function runStressTest() {
    const monitor = new ResourceMonitor();
    const stressTester = new StressTester(config);
    
    console.log('Starting resource monitoring...');
    monitor.start();
    
    try {
      const results = await stressTester.runStressTest(stressScenarios);
      
      monitor.stop();
      const resourceReport = monitor.getReport();
      
      console.log('\n=== Stress Test Results ===');
      console.log(JSON.stringify(results, null, 2));
      
      if (resourceReport) {
        console.log('\n=== Resource Usage ===');
        console.log(JSON.stringify(resourceReport, null, 2));
      }
      
      // Performance assertions
      const passed = results.thresholds.passed;
      console.log('\n=== Performance Thresholds ===');
      console.log(`Error Rate: ${passed.errorRate ? 'PASS' : 'FAIL'}`);
      console.log(`Response Time: ${passed.avgResponseTime ? 'PASS' : 'FAIL'}`);
      console.log(`Throughput: ${passed.throughput ? 'PASS' : 'FAIL'}`);
      
      const overallPass = Object.values(passed).every(Boolean);
      console.log(`\nOverall: ${overallPass ? 'PASS' : 'FAIL'}`);
      
      process.exit(overallPass ? 0 : 1);
      
    } catch (error) {
      monitor.stop();
      console.error('Stress test failed:', error);
      process.exit(1);
    }
  }

  runStressTest();
}

module.exports = { StressTester, ResourceMonitor };
const { performance } = require('perf_hooks');
const fs = require('fs').promises;
const path = require('path');

class PerformanceBenchmark {
  constructor() {
    this.benchmarks = new Map();
    this.results = [];
  }

  // Benchmark a function
  async benchmark(name, fn, iterations = 1000) {
    console.log(`Running benchmark: ${name} (${iterations} iterations)`);
    
    const times = [];
    const memoryBefore = process.memoryUsage();
    
    // Warm-up runs
    for (let i = 0; i < Math.min(10, iterations); i++) {
      await fn();
    }
    
    // Actual benchmark runs
    for (let i = 0; i < iterations; i++) {
      const start = performance.now();
      await fn();
      const end = performance.now();
      times.push(end - start);
    }
    
    const memoryAfter = process.memoryUsage();
    
    const result = this.calculateStats(name, times, memoryBefore, memoryAfter);
    this.results.push(result);
    this.benchmarks.set(name, result);
    
    return result;
  }

  calculateStats(name, times, memoryBefore, memoryAfter) {
    const sorted = times.sort((a, b) => a - b);
    const sum = times.reduce((a, b) => a + b, 0);
    
    return {
      name,
      iterations: times.length,
      times: {
        min: sorted[0].toFixed(3),
        max: sorted[sorted.length - 1].toFixed(3),
        mean: (sum / times.length).toFixed(3),
        median: sorted[Math.floor(sorted.length / 2)].toFixed(3),
        p95: sorted[Math.floor(sorted.length * 0.95)].toFixed(3),
        p99: sorted[Math.floor(sorted.length * 0.99)].toFixed(3)
      },
      memory: {
        heapUsedDelta: ((memoryAfter.heapUsed - memoryBefore.heapUsed) / 1024 / 1024).toFixed(2) + ' MB',
        rssUsedDelta: ((memoryAfter.rss - memoryBefore.rss) / 1024 / 1024).toFixed(2) + ' MB'
      },
      throughput: (times.length / (sum / 1000)).toFixed(2) + ' ops/sec'
    };
  }

  // Compare benchmarks
  compare(name1, name2) {
    const bench1 = this.benchmarks.get(name1);
    const bench2 = this.benchmarks.get(name2);
    
    if (!bench1 || !bench2) {
      throw new Error('Benchmark not found');
    }
    
    const ratio = parseFloat(bench2.times.mean) / parseFloat(bench1.times.mean);
    const faster = ratio < 1 ? name1 : name2;
    const speedup = ratio < 1 ? (1 / ratio).toFixed(2) : ratio.toFixed(2);
    
    return {
      faster,
      speedup: `${speedup}x`,
      comparison: `${faster} is ${speedup}x faster than ${faster === name1 ? name2 : name1}`
    };
  }

  // Generate report
  generateReport() {
    return {
      timestamp: new Date().toISOString(),
      environment: {
        node: process.version,
        platform: process.platform,
        arch: process.arch,
        memory: process.memoryUsage()
      },
      benchmarks: this.results
    };
  }

  // Save report to file
  async saveReport(filename) {
    const report = this.generateReport();
    const filepath = path.join(__dirname, filename);
    await fs.writeFile(filepath, JSON.stringify(report, null, 2));
    console.log(`Report saved to: ${filepath}`);
    return filepath;
  }
}

// Database operation benchmarks
class DatabaseBenchmark {
  constructor(mongoose) {
    this.mongoose = mongoose;
    this.benchmark = new PerformanceBenchmark();
  }

  async runDatabaseBenchmarks() {
    console.log('=== Database Performance Benchmarks ===');
    
    // Mock User model for testing
    const userSchema = new this.mongoose.Schema({
      name: String,
      email: String,
      createdAt: { type: Date, default: Date.now }
    });
    
    const User = this.mongoose.model('BenchmarkUser', userSchema);
    
    // Clear test data
    await User.deleteMany({});
    
    // Benchmark: Single document creation
    await this.benchmark.benchmark('Single Document Insert', async () => {
      const user = new User({
        name: 'Test User ' + Math.random(),
        email: `test${Math.random()}@example.com`
      });
      await user.save();
    }, 100);
    
    // Create test data for read benchmarks
    const testUsers = [];
    for (let i = 0; i < 1000; i++) {
      testUsers.push({
        name: `User ${i}`,
        email: `user${i}@example.com`
      });
    }
    await User.insertMany(testUsers);
    
    // Benchmark: Single document read
    await this.benchmark.benchmark('Single Document Read', async () => {
      await User.findOne({ name: /User \d+/ });
    }, 500);
    
    // Benchmark: Multiple document read
    await this.benchmark.benchmark('Multiple Document Read', async () => {
      await User.find().limit(10);
    }, 200);
    
    // Benchmark: Document update
    await this.benchmark.benchmark('Document Update', async () => {
      await User.updateOne(
        { name: /User \d+/ },
        { $set: { updatedAt: new Date() } }
      );
    }, 100);
    
    // Benchmark: Aggregation query
    await this.benchmark.benchmark('Aggregation Query', async () => {
      await User.aggregate([
        { $match: { name: /User \d+/ } },
        { $group: { _id: null, count: { $sum: 1 } } }
      ]);
    }, 50);
    
    // Cleanup
    await User.deleteMany({});
    
    return this.benchmark.generateReport();
  }
}

// API response time benchmarks
class APIBenchmark {
  constructor(baseUrl = 'http://localhost:3000') {
    this.baseUrl = baseUrl;
    this.benchmark = new PerformanceBenchmark();
  }

  async runAPIBenchmarks() {
    console.log('=== API Performance Benchmarks ===');
    
    const fetch = require('node-fetch').default || require('node-fetch');
    
    // Benchmark: Homepage load
    await this.benchmark.benchmark('Homepage Load', async () => {
      const response = await fetch(`${this.baseUrl}/`);
      await response.text();
    }, 50);
    
    // Benchmark: API health check
    await this.benchmark.benchmark('Health Check API', async () => {
      const response = await fetch(`${this.baseUrl}/api/health`);
      await response.json();
    }, 100);
    
    // Benchmark: Authentication API
    await this.benchmark.benchmark('Auth API', async () => {
      const response = await fetch(`${this.baseUrl}/api/auth/signin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'password123'
        })
      });
      await response.json();
    }, 30);
    
    return this.benchmark.generateReport();
  }
}

// Algorithm performance benchmarks
class AlgorithmBenchmark {
  constructor() {
    this.benchmark = new PerformanceBenchmark();
  }

  async runAlgorithmBenchmarks() {
    console.log('=== Algorithm Performance Benchmarks ===');
    
    // Benchmark: Array operations
    const largeArray = Array.from({ length: 10000 }, (_, i) => i);
    
    await this.benchmark.benchmark('Array Map', () => {
      return largeArray.map(x => x * 2);
    }, 1000);
    
    await this.benchmark.benchmark('Array Filter', () => {
      return largeArray.filter(x => x % 2 === 0);
    }, 1000);
    
    await this.benchmark.benchmark('Array Reduce', () => {
      return largeArray.reduce((sum, x) => sum + x, 0);
    }, 1000);
    
    // Benchmark: Object operations
    const largeObject = {};
    for (let i = 0; i < 10000; i++) {
      largeObject[`key${i}`] = i;
    }
    
    await this.benchmark.benchmark('Object Keys', () => {
      return Object.keys(largeObject);
    }, 1000);
    
    await this.benchmark.benchmark('Object Values', () => {
      return Object.values(largeObject);
    }, 1000);
    
    // Benchmark: JSON operations
    const jsonData = { items: largeArray, metadata: largeObject };
    
    await this.benchmark.benchmark('JSON Stringify', () => {
      return JSON.stringify(jsonData);
    }, 100);
    
    const jsonString = JSON.stringify(jsonData);
    await this.benchmark.benchmark('JSON Parse', () => {
      return JSON.parse(jsonString);
    }, 100);
    
    return this.benchmark.generateReport();
  }
}

// Memory leak detection
class MemoryLeakDetector {
  constructor() {
    this.measurements = [];
    this.interval = null;
  }

  start(duration = 30000) {
    console.log(`Starting memory leak detection for ${duration}ms...`);
    
    this.interval = setInterval(() => {
      const usage = process.memoryUsage();
      this.measurements.push({
        timestamp: Date.now(),
        heapUsed: usage.heapUsed,
        heapTotal: usage.heapTotal,
        rss: usage.rss
      });
    }, 1000);
    
    setTimeout(() => this.stop(), duration);
  }

  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    
    return this.analyze();
  }

  analyze() {
    if (this.measurements.length < 2) {
      return { status: 'insufficient_data' };
    }
    
    const first = this.measurements[0];
    const last = this.measurements[this.measurements.length - 1];
    
    const heapGrowth = last.heapUsed - first.heapUsed;
    const rssGrowth = last.rss - first.rss;
    
    const heapTrend = this.calculateTrend(this.measurements.map(m => m.heapUsed));
    const rssTrend = this.calculateTrend(this.measurements.map(m => m.rss));
    
    return {
      status: 'completed',
      duration: last.timestamp - first.timestamp,
      heapGrowth: (heapGrowth / 1024 / 1024).toFixed(2) + ' MB',
      rssGrowth: (rssGrowth / 1024 / 1024).toFixed(2) + ' MB',
      trends: {
        heap: heapTrend > 0.5 ? 'increasing' : heapTrend < -0.5 ? 'decreasing' : 'stable',
        rss: rssTrend > 0.5 ? 'increasing' : rssTrend < -0.5 ? 'decreasing' : 'stable'
      },
      leakSuspected: heapGrowth > 10 * 1024 * 1024 && heapTrend > 0.7, // 10MB growth with strong upward trend
      measurements: this.measurements.length
    };
  }

  calculateTrend(values) {
    const n = values.length;
    const x = Array.from({ length: n }, (_, i) => i);
    const y = values;
    
    const xSum = x.reduce((a, b) => a + b, 0);
    const ySum = y.reduce((a, b) => a + b, 0);
    const xySum = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
    const x2Sum = x.reduce((sum, xi) => sum + xi * xi, 0);
    
    const slope = (n * xySum - xSum * ySum) / (n * x2Sum - xSum * xSum);
    return slope / (ySum / n); // Normalized slope
  }
}

// Run benchmarks if this file is executed directly
if (require.main === module) {
  async function runAllBenchmarks() {
    try {
      // Algorithm benchmarks (no dependencies)
      const algoBenchmark = new AlgorithmBenchmark();
      const algoResults = await algoBenchmark.runAlgorithmBenchmarks();
      await algoBenchmark.benchmark.saveReport('algorithm-benchmark.json');
      
      // API benchmarks (requires server to be running)
      try {
        const apiBenchmark = new APIBenchmark();
        const apiResults = await apiBenchmark.runAPIBenchmarks();
        await apiBenchmark.benchmark.saveReport('api-benchmark.json');
      } catch (error) {
        console.log('API benchmarks skipped - server not available');
      }
      
      // Memory leak detection
      const leakDetector = new MemoryLeakDetector();
      leakDetector.start(10000); // 10 seconds
      
      // Simulate some work that might cause leaks
      const data = [];
      for (let i = 0; i < 1000; i++) {
        data.push(new Array(1000).fill(Math.random()));
      }
      
      setTimeout(() => {
        const leakResults = leakDetector.stop();
        console.log('\n=== Memory Leak Detection ===');
        console.log(JSON.stringify(leakResults, null, 2));
      }, 10000);
      
    } catch (error) {
      console.error('Benchmark failed:', error);
      process.exit(1);
    }
  }
  
  runAllBenchmarks();
}

module.exports = {
  PerformanceBenchmark,
  DatabaseBenchmark,
  APIBenchmark,
  AlgorithmBenchmark,
  MemoryLeakDetector
};
#!/usr/bin/env node

/**
 * Real-time WebSocket Features Test Script
 * 
 * This script demonstrates and tests the enhanced real-time communication features:
 * - Connection quality monitoring
 * - Batched updates
 * - Performance metrics
 * - Auto-optimization
 */

const { io } = require('socket.io-client');

class RealtimeFeatureTester {
  constructor(serverUrl = 'http://localhost:3002') {
    this.serverUrl = serverUrl;
    this.socket = null;
    this.testResults = {
      connectionLatency: [],
      updateBatches: 0,
      reconnectCount: 0,
      totalUpdates: 0
    };
    this.isRunning = false;
  }

  async connect() {
    console.log('🔌 Connecting to real-time server...');
    
    // Create authentication token (mock for testing)
    const authToken = Buffer.from(JSON.stringify({
      userId: 'test-user-' + Date.now(),
      userEmail: 'test@example.com',
      tenantId: 'test-tenant',
      role: 'user'
    })).toString('base64');

    this.socket = io(this.serverUrl, {
      path: '/api/socket',
      auth: { token: authToken },
      transports: ['websocket', 'polling']
    });

    return new Promise((resolve, reject) => {
      this.socket.on('connect', () => {
        console.log('✅ Connected successfully');
        this.setupEventHandlers();
        resolve();
      });

      this.socket.on('connect_error', (error) => {
        console.error('❌ Connection failed:', error.message);
        reject(error);
      });

      setTimeout(() => {
        reject(new Error('Connection timeout'));
      }, 10000);
    });
  }

  setupEventHandlers() {
    // Connection quality monitoring
    this.socket.on('connection-quality', (data) => {
      console.log(`📊 Connection Quality: ${data.quality} (${data.latency}ms)`);
      this.testResults.connectionLatency.push(data.latency);
    });

    // Agent status updates
    this.socket.on('agent:status_changed', (data) => {
      console.log('🤖 Agent status update:', data);
      this.testResults.totalUpdates++;
    });

    // Project updates
    this.socket.on('project:updated', (data) => {
      console.log('📋 Project update:', data);
      this.testResults.totalUpdates++;
    });

    // Bulk updates
    this.socket.on('agent-status-bulk', (agents) => {
      console.log(`📦 Bulk agent update: ${agents.length} agents`);
      this.testResults.updateBatches++;
    });

    this.socket.on('project-status-bulk', (projects) => {
      console.log(`📦 Bulk project update: ${projects.length} projects`);
      this.testResults.updateBatches++;
    });

    // Data synchronization
    this.socket.on('data-sync', (data) => {
      console.log('🔄 Full data sync received');
    });

    // Reconnection tracking
    this.socket.on('reconnect', () => {
      console.log('🔄 Reconnected');
      this.testResults.reconnectCount++;
    });

    // Dashboard events
    this.socket.on('dashboard:initial_data', (data) => {
      console.log('📊 Initial dashboard data received');
    });
  }

  async testLatencyMonitoring() {
    console.log('\n🔍 Testing latency monitoring...');
    
    const pingTests = 10;
    const latencies = [];

    for (let i = 0; i < pingTests; i++) {
      const startTime = Date.now();
      
      await new Promise((resolve) => {
        this.socket.emit('ping', startTime, (response) => {
          const latency = Date.now() - startTime;
          latencies.push(latency);
          console.log(`Ping ${i + 1}: ${latency}ms`);
          resolve();
        });
      });

      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    const avgLatency = latencies.reduce((sum, lat) => sum + lat, 0) / latencies.length;
    console.log(`📈 Average latency: ${avgLatency.toFixed(2)}ms`);
    
    return { latencies, avgLatency };
  }

  async testBulkUpdates() {
    console.log('\n📦 Testing bulk update features...');

    // Generate mock agent data
    const mockAgents = Array.from({ length: 20 }, (_, i) => ({
      id: `agent-${i}`,
      name: `Test Agent ${i}`,
      status: ['idle', 'processing', 'completed', 'error'][Math.floor(Math.random() * 4)],
      progress: Math.floor(Math.random() * 100),
      currentTask: `Task ${i}`,
      lastUpdate: Date.now()
    }));

    // Generate mock project data
    const mockProjects = Array.from({ length: 10 }, (_, i) => ({
      id: `project-${i}`,
      name: `Test Project ${i}`,
      progress: Math.floor(Math.random() * 100),
      lastUpdate: Date.now(),
      agentUpdates: []
    }));

    console.log('📤 Sending bulk agent updates...');
    this.socket.emit('bulk-update-agents', mockAgents);

    console.log('📤 Sending bulk project updates...');
    this.socket.emit('bulk-update-projects', mockProjects);

    // Wait for processing
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  async testRealtimeUpdates() {
    console.log('\n⚡ Testing real-time updates...');

    // Join dashboard room
    this.socket.emit('join-dashboard');
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Simulate agent status changes
    for (let i = 0; i < 5; i++) {
      const agentUpdate = {
        agentId: `agent-${i}`,
        updates: {
          status: ['processing', 'completed'][Math.floor(Math.random() * 2)],
          progress: Math.floor(Math.random() * 100)
        },
        action: 'update',
        timestamp: Date.now()
      };

      console.log(`📤 Sending agent update ${i + 1}`);
      this.socket.emit('agent:status_update', agentUpdate);
      
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // Simulate project updates
    for (let i = 0; i < 3; i++) {
      const projectUpdate = {
        projectId: `project-${i}`,
        updates: {
          progress: Math.floor(Math.random() * 100)
        },
        action: 'update',
        timestamp: Date.now()
      };

      console.log(`📤 Sending project update ${i + 1}`);
      this.socket.emit('project:update', projectUpdate);
      
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }

  async testDataSynchronization() {
    console.log('\n🔄 Testing data synchronization...');

    console.log('📤 Requesting data sync...');
    this.socket.emit('request-sync');

    // Wait for sync response
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  async testReconnectionHandling() {
    console.log('\n🔄 Testing reconnection handling...');

    console.log('📤 Simulating disconnect...');
    this.socket.disconnect();

    await new Promise(resolve => setTimeout(resolve, 2000));

    console.log('📤 Reconnecting...');
    this.socket.connect();

    // Wait for reconnection
    await new Promise((resolve) => {
      this.socket.on('connect', resolve);
    });

    console.log('✅ Reconnection test completed');
  }

  generateTestReport() {
    console.log('\n📊 Test Results Summary');
    console.log('========================');
    console.log(`Total Updates Received: ${this.testResults.totalUpdates}`);
    console.log(`Update Batches: ${this.testResults.updateBatches}`);
    console.log(`Reconnections: ${this.testResults.reconnectCount}`);
    
    if (this.testResults.connectionLatency.length > 0) {
      const avgLatency = this.testResults.connectionLatency.reduce((sum, lat) => sum + lat, 0) / this.testResults.connectionLatency.length;
      const minLatency = Math.min(...this.testResults.connectionLatency);
      const maxLatency = Math.max(...this.testResults.connectionLatency);
      
      console.log(`\nLatency Statistics:`);
      console.log(`  Average: ${avgLatency.toFixed(2)}ms`);
      console.log(`  Min: ${minLatency}ms`);
      console.log(`  Max: ${maxLatency}ms`);
    }

    // Connection quality assessment
    const avgLatency = this.testResults.connectionLatency.length > 0 
      ? this.testResults.connectionLatency.reduce((sum, lat) => sum + lat, 0) / this.testResults.connectionLatency.length
      : 0;

    let quality = 'unknown';
    if (avgLatency > 0) {
      if (avgLatency < 100) quality = 'excellent';
      else if (avgLatency < 300) quality = 'good';
      else if (avgLatency < 1000) quality = 'poor';
      else quality = 'critical';
    }

    console.log(`\nConnection Quality: ${quality}`);

    // Performance recommendations
    console.log('\n💡 Recommendations:');
    if (avgLatency > 300) {
      console.log('  - High latency detected. Consider optimizing network connection.');
    }
    if (this.testResults.reconnectCount > 2) {
      console.log('  - Multiple reconnections detected. Check network stability.');
    }
    if (this.testResults.totalUpdates > 100) {
      console.log('  - High update volume. Consider implementing update throttling.');
    }
    if (quality === 'excellent' && this.testResults.reconnectCount === 0) {
      console.log('  - Connection quality is optimal! 🎉');
    }
  }

  async runAllTests() {
    console.log('🚀 Starting Real-time Features Test Suite\n');
    
    try {
      await this.connect();
      
      await this.testLatencyMonitoring();
      await this.testRealtimeUpdates();
      await this.testBulkUpdates();
      await this.testDataSynchronization();
      await this.testReconnectionHandling();
      
      // Wait a bit for final updates
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      this.generateTestReport();
      
    } catch (error) {
      console.error('❌ Test suite failed:', error.message);
    } finally {
      if (this.socket) {
        this.socket.disconnect();
      }
      console.log('\n✅ Test suite completed');
    }
  }
}

// Run tests if this script is executed directly
if (require.main === module) {
  const tester = new RealtimeFeatureTester();
  tester.runAllTests().catch(console.error);
}

module.exports = RealtimeFeatureTester;
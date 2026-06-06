#!/usr/bin/env node

/**
 * Database initialization script for Multi-Agent Development Firm
 * Creates initial collections, indexes, and sample data
 */

const mongoose = require('mongoose');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/multi-agent-dev-firm';

console.log('🔧 Initializing Multi-Agent Development Firm Database...\n');

async function initializeDatabase() {
  try {
    // Connect to MongoDB
    console.log('📡 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB successfully\n');

    // Get database instance
    const db = mongoose.connection.db;

    // Create collections if they don't exist
    const collections = [
      'tenants',
      'agents', 
      'agent_states',
      'projects',
      'tasks',
      'conversations'
    ];

    console.log('📁 Creating collections...');
    for (const collectionName of collections) {
      try {
        await db.createCollection(collectionName);
        console.log(`✅ Created collection: ${collectionName}`);
      } catch (error) {
        if (error.code === 48) {
          console.log(`ℹ️  Collection already exists: ${collectionName}`);
        } else {
          console.log(`❌ Error creating collection ${collectionName}:`, error.message);
        }
      }
    }

    console.log('\n🔍 Creating indexes...');

    // Tenants indexes
    await db.collection('tenants').createIndex({ tenantId: 1 }, { unique: true });
    await db.collection('tenants').createIndex({ plan: 1 });
    await db.collection('tenants').createIndex({ createdAt: -1 });
    console.log('✅ Created indexes for tenants collection');

    // Agents indexes
    await db.collection('agents').createIndex({ agentId: 1 }, { unique: true });
    await db.collection('agents').createIndex({ tenantId: 1, status: 1, 'metadata.lastUpdated': -1 });
    await db.collection('agents').createIndex({ tenantId: 1, type: 1 });
    await db.collection('agents').createIndex({ tenantId: 1, 'metadata.projectId': 1 });
    console.log('✅ Created indexes for agents collection');

    // Agent States indexes
    await db.collection('agent_states').createIndex({ tenantId: 1, agentId: 1, 'currentState.lastHeartbeat': -1 });
    await db.collection('agent_states').createIndex({ tenantId: 1, 'currentState.status': 1 });
    await db.collection('agent_states').createIndex({ agentId: 1, 'currentState.lastHeartbeat': -1 });
    // TTL index for automatic cleanup of old state history (30 days)
    await db.collection('agent_states').createIndex({ 'stateHistory.timestamp': 1 }, { expireAfterSeconds: 2592000 });
    console.log('✅ Created indexes for agent_states collection');

    // Projects indexes
    await db.collection('projects').createIndex({ projectId: 1 }, { unique: true });
    await db.collection('projects').createIndex({ tenantId: 1, status: 1, 'timeline.startDate': -1 });
    await db.collection('projects').createIndex({ tenantId: 1, assignedAgents: 1 });
    console.log('✅ Created indexes for projects collection');

    // Tasks indexes
    await db.collection('tasks').createIndex({ taskId: 1 }, { unique: true });
    await db.collection('tasks').createIndex({ tenantId: 1, projectId: 1, status: 1 });
    await db.collection('tasks').createIndex({ tenantId: 1, assignedAgent: 1, status: 1 });
    await db.collection('tasks').createIndex({ tenantId: 1, priority: 1, dueDate: 1 });
    console.log('✅ Created indexes for tasks collection');

    // Conversations indexes
    await db.collection('conversations').createIndex({ conversationId: 1 }, { unique: true });
    await db.collection('conversations').createIndex({ tenantId: 1, participants: 1, 'metadata.lastActivity': -1 });
    await db.collection('conversations').createIndex({ tenantId: 1, projectId: 1, 'metadata.lastActivity': -1 });
    await db.collection('conversations').createIndex({ tenantId: 1, 'metadata.status': 1 });
    // Text search index for message content
    await db.collection('conversations').createIndex({ 'messages.content': 'text' });
    console.log('✅ Created indexes for conversations collection');

    console.log('\n📊 Database Statistics:');
    const stats = await db.stats();
    console.log(`Database: ${stats.db}`);
    console.log(`Collections: ${stats.collections}`);
    console.log(`Data Size: ${(stats.dataSize / 1024 / 1024).toFixed(2)} MB`);
    console.log(`Index Size: ${(stats.indexSize / 1024 / 1024).toFixed(2)} MB`);

    console.log('\n🎉 Database initialization completed successfully!');
    console.log('\n📋 Next Steps:');
    console.log('1. Start the development server: npm run dev');
    console.log('2. Test the database: npm test -- --testPathPattern=mongodb.test.ts');
    console.log('3. Check database health: curl http://localhost:3000/api/db/health');

  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('\n📡 Disconnected from MongoDB');
  }
}

// Handle uncaught errors
process.on('unhandledRejection', (error) => {
  console.error('❌ Unhandled rejection:', error);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught exception:', error);
  process.exit(1);
});

// Run the initialization
initializeDatabase();
import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { Tenant, Agent, Project, Task, Conversation, AgentState } from '@/lib/models';
import type { ITenant } from '@/lib/models/Tenant';
import mongoose from 'mongoose';

const TenantModel = Tenant as mongoose.Model<ITenant>;

export async function GET() {
  const healthCheck = {
    status: 'OK',
    timestamp: new Date().toISOString(),
    database: {
      status: 'disconnected',
      connection: 'unknown',
      collections: {},
      indexes: {},
      performance: {},
    },
    errors: [] as string[],
  };

  try {
    // Connect to database
    await connectToDatabase();

    // Check connection status
    const connectionState = mongoose.connection.readyState;
    const connectionStates = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };

    healthCheck.database.status = connectionStates[connectionState as keyof typeof connectionStates];
    healthCheck.database.connection = mongoose.connection.name || 'unknown';

    if (connectionState === 1) {
      // Database is connected, perform health checks
      const startTime = Date.now();

      try {
        // Test collection access and get document counts
        const [
          tenantCount,
          agentCount,
          projectCount,
          taskCount,
          conversationCount,
          agentStateCount
        ] = await Promise.all([
          Tenant.estimatedDocumentCount(),
          Agent.estimatedDocumentCount(),
          Project.estimatedDocumentCount(),
          Task.estimatedDocumentCount(),
          Conversation.estimatedDocumentCount(),
          AgentState.estimatedDocumentCount(),
        ]);

        healthCheck.database.collections = {
          tenants: tenantCount,
          agents: agentCount,
          projects: projectCount,
          tasks: taskCount,
          conversations: conversationCount,
          agentStates: agentStateCount,
        };

        // Check indexes
        const collections = [
          { name: 'tenants', model: Tenant },
          { name: 'agents', model: Agent },
          { name: 'projects', model: Project },
          { name: 'tasks', model: Task },
          { name: 'conversations', model: Conversation },
          { name: 'agentStates', model: AgentState },
        ];

        const indexInfo: Record<string, number | string> = {};
        for (const collection of collections) {
          try {
            const indexes = await collection.model.collection.indexes();
            indexInfo[collection.name] = indexes.length;
          } catch (error) {
            healthCheck.errors.push(`Failed to get indexes for ${collection.name}: ${error}`);
            indexInfo[collection.name] = 'error';
          }
        }

        healthCheck.database.indexes = indexInfo;

        // Performance metrics
        const endTime = Date.now();
        healthCheck.database.performance = {
          queryTime: `${endTime - startTime}ms`,
          totalCollections: collections.length,
          totalDocuments: Object.values(healthCheck.database.collections).reduce((a, b) => (a as number) + (b as number), 0),
        };

        // Test a simple write operation (creating and immediately deleting a test tenant)
        try {
          const testTenant = new TenantModel({
            tenantId: `health-check-${Date.now()}`,
            name: 'Health Check Test Tenant',
            plan: 'starter',
          });
          
          const saved = await testTenant.save();
          await TenantModel.findByIdAndDelete(saved._id).exec();
          
          (healthCheck.database.performance as any).writeTest = 'passed';
        } catch (error) {
          healthCheck.errors.push(`Write test failed: ${error}`);
          (healthCheck.database.performance as any).writeTest = 'failed';
        }

      } catch (error) {
        healthCheck.errors.push(`Health check queries failed: ${error}`);
        healthCheck.database.status = 'error';
      }
    } else {
      healthCheck.errors.push(`Database not connected. State: ${healthCheck.database.status}`);
    }

  } catch (error) {
    healthCheck.database.status = 'error';
    healthCheck.errors.push(`Database connection failed: ${error}`);
  }

  // Determine overall status
  if (healthCheck.errors.length > 0) {
    healthCheck.status = healthCheck.database.status === 'connected' ? 'DEGRADED' : 'ERROR';
  }

  const httpStatus = healthCheck.status === 'OK' ? 200 : healthCheck.status === 'DEGRADED' ? 200 : 503;

  return NextResponse.json(healthCheck, { status: httpStatus });
}
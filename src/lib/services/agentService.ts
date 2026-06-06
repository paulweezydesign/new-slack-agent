import connectToDatabase from '@/lib/mongodb';
import { Agent } from '@/lib/models/Agent';

// In-memory storage for demo tasks (in production, use database)
const agentTasks = new Map<string, any[]>();

export async function getAllAgents() {
  try {
    console.log('🔍 getAllAgents: Connecting to database...');
    await connectToDatabase();
    
    console.log('🔍 getAllAgents: Querying agents from database...');
    const agents = await Agent.find({}).sort({ 'metadata.lastUpdated': -1 });
    console.log('📊 getAllAgents: Found', agents.length, 'agents in database');
    
    const firstAgent = agents[0];
    if (firstAgent) {
      console.log('📊 First agent sample:', {
        agentId: firstAgent.agentId,
        name: firstAgent.name,
        type: firstAgent.type,
        status: firstAgent.status
      });
    }
    
    const transformedAgents = agents.map(agent => ({
      id: agent.agentId,
      name: agent.name,
      type: agent.type,
      status: agent.status,
      capabilities: agent.capabilities,
      configuration: agent.configuration,
      metadata: agent.metadata,
      createdAt: agent.metadata.createdAt.toISOString(),
      lastUpdate: agent.metadata.lastUpdated.toISOString(),
      createdBy: 'system',
      priority: 'medium',
      progress: agent.status === 'active' ? 100 : 0,
      currentTask: agent.status === 'active' ? 'Ready for tasks' : 'Idle',
      metrics: {
        tasksCompleted: agent.metadata.performanceMetrics.tasksCompleted,
        tasksInProgress: 0,
        successRate: agent.metadata.performanceMetrics.successRate,
        averageTaskTime: agent.metadata.performanceMetrics.averageExecutionTime
      }
    }));
    
    console.log('✅ getAllAgents: Returning', transformedAgents.length, 'transformed agents');
    return transformedAgents;
  } catch (error) {
    console.error('❌ Error fetching agents:', error);
    return [];
  }
}

export async function getAgent(agentId: string) {
  try {
    await connectToDatabase();
    const agent = await Agent.findOne({ agentId });
    if (!agent) return null;
    
    return {
      id: agent.agentId,
      name: agent.name,
      type: agent.type,
      status: agent.status,
      capabilities: agent.capabilities,
      configuration: agent.configuration,
      metadata: agent.metadata,
      createdAt: agent.metadata.createdAt.toISOString(),
      lastUpdate: agent.metadata.lastUpdated.toISOString(),
      createdBy: 'system',
      priority: 'medium',
      progress: agent.status === 'active' ? 100 : 0,
      currentTask: agent.status === 'active' ? 'Ready for tasks' : 'Idle',
      metrics: {
        tasksCompleted: agent.metadata.performanceMetrics.tasksCompleted,
        tasksInProgress: 0,
        successRate: agent.metadata.performanceMetrics.successRate,
        averageTaskTime: agent.metadata.performanceMetrics.averageExecutionTime
      }
    };
  } catch (error) {
    console.error('Error fetching agent:', error);
    return null;
  }
}

export async function setAgent(agentId: string, agentData: any) {
  try {
    await connectToDatabase();
    
    const agent = await Agent.findOneAndUpdate(
      { agentId },
      {
        agentId,
        tenantId: agentData.tenantId || 'default-tenant',
        name: agentData.name,
        type: agentData.type,
        status: agentData.status,
        capabilities: agentData.capabilities,
        configuration: agentData.configuration || {
          maxConcurrentTasks: 5,
          timeoutMinutes: 30,
          retryPolicy: {
            maxRetries: 3,
            backoffMs: 1000
          }
        },
        metadata: {
          version: agentData.metadata?.version || '1.0.0',
          lastUpdated: new Date(),
          createdAt: agentData.metadata?.createdAt ? new Date(agentData.createdAt) : new Date(),
          performanceMetrics: {
            tasksCompleted: agentData.metrics?.tasksCompleted || 0,
            averageExecutionTime: agentData.metrics?.averageTaskTime || 0,
            successRate: agentData.metrics?.successRate || 1.0
          },
          projectId: agentData.projectId,
          teamRole: agentData.teamRole
        }
      },
      { upsert: true, new: true }
    );
    
    console.log(`✅ Agent ${agentId} saved to database`);
    return agent;
  } catch (error) {
    console.error('Error saving agent:', error);
    throw error;
  }
}

export function getAgentTasks(agentId: string) {
  return agentTasks.get(agentId) || [];
}

export function setAgentTasks(agentId: string, tasks: any[]) {
  agentTasks.set(agentId, tasks);
}

export async function updateAgent(agentId: string, updates: any) {
  try {
    await connectToDatabase();
    
    const agent = await Agent.findOneAndUpdate(
      { agentId },
      {
        $set: {
          ...updates,
          'metadata.lastUpdated': new Date()
        }
      },
      { new: true }
    );
    
    if (agent) {
      console.log(`✅ Agent ${agentId} updated:`, updates);
      return agent;
    } else {
      console.error(`❌ Agent ${agentId} not found for update`);
      return null;
    }
  } catch (error) {
    console.error('Error updating agent:', error);
    return null;
  }
}

export function addAgentTask(agentId: string, task: any) {
  const tasks = agentTasks.get(agentId) || [];
  tasks.push(task);
  agentTasks.set(agentId, tasks);
  console.log(`📋 Task added to agent ${agentId}:`, task.title);
  return task;
}

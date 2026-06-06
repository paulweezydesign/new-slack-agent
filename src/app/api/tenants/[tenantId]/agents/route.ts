import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { createTenantQueryBuilder, validateTenant, checkTenantLimits } from '@/lib/database/tenantUtils';
import { AgentFactory } from '@/lib/agents/AgentFactory';
import type { AgentType } from '@/types/agent';

export async function GET(
  request: NextRequest,
  { params }: { params: { tenantId: string } }
) {
  try {
    await connectToDatabase();

    const { tenantId } = params;
    await validateTenant(tenantId);

    const queryBuilder = createTenantQueryBuilder(tenantId);
    const agents = await queryBuilder.findAgents({});

    return NextResponse.json({
      success: true,
      tenantId,
      agents: agents.map((agent: any) => ({
        _id: agent._id,
        agentId: agent.agentId,
        name: agent.name,
        type: agent.type,
        status: agent.status,
        capabilities: agent.capabilities,
        configuration: agent.configuration,
        metadata: agent.metadata,
        createdAt: agent.createdAt,
        updatedAt: agent.updatedAt,
      })),
      count: agents.length,
    });
  } catch (error) {
    console.error('Agent API Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        message: 'Error retrieving agents',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { tenantId: string } }
) {
  try {
    await connectToDatabase();

    const { tenantId } = params;
    await validateTenant(tenantId);

    // Check tenant limits before creating new agent
    const limitsCheck = await checkTenantLimits(tenantId);
    if (!limitsCheck.withinLimits) {
      return NextResponse.json(
        {
          success: false,
          message: 'Tenant limits exceeded',
          violations: limitsCheck.violations,
          limits: limitsCheck.limits,
          usage: limitsCheck.usage,
        },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { type, projectId, teamRole } = body;

    if (!type || !['project-manager', 'frontend', 'backend', 'designer', 'research', 'social'].includes(type)) {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid agent type',
          availableTypes: ['project-manager', 'frontend', 'backend', 'designer', 'research', 'social'],
        },
        { status: 400 }
      );
    }

    // Create agent using AgentFactory for consistency
    const agentFactory = AgentFactory.getInstance();
    const agent = await agentFactory.createAgent(type as AgentType, {
      tenantId,
      projectId,
      teamRole,
    });
    
    // Convert BaseAgent to UI-compatible format
    const agentConfig = {
      id: agent.id,
      name: agent.name,
      type: agent.type,
      status: agent.status,
      capabilities: agent.capabilities.map(cap => cap.name),
      configuration: {
        maxConcurrentTasks: 5,
        timeoutMinutes: 30,
        retryPolicy: {
          maxRetries: 3,
          backoffMs: 1000
        }
      },
      metadata: {
        version: '1.0.0',
        lastUpdated: new Date(),
        createdAt: new Date(),
        performanceMetrics: {
          tasksCompleted: 0,
          averageExecutionTime: 0,
          successRate: 100
        },
        projectId,
        teamRole
      }
    };

    // Save to database
    const queryBuilder = createTenantQueryBuilder(tenantId);
    const savedAgent = await queryBuilder.createAgent({
      agentId: agentConfig.id,
      name: agentConfig.name,
      type: agentConfig.type,
      status: agentConfig.status,
      capabilities: agentConfig.capabilities,
      configuration: agentConfig.configuration,
      metadata: agentConfig.metadata,
    });

    return NextResponse.json({
      success: true,
      message: `Created ${type} agent for tenant ${tenantId}`,
      agent: {
        _id: savedAgent._id,
        agentId: savedAgent.agentId,
        tenantId: savedAgent.tenantId,
        name: savedAgent.name,
        type: savedAgent.type,
        status: savedAgent.status,
        capabilities: savedAgent.capabilities,
        configuration: savedAgent.configuration,
        metadata: savedAgent.metadata,
        createdAt: savedAgent.createdAt,
      },
    });
  } catch (error) {
    console.error('Agent Creation Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        message: 'Error creating agent',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
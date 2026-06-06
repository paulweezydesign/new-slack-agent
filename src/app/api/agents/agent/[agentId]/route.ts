import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import connectToDatabase from '@/lib/mongodb';
import { createTenantQueryBuilder } from '@/lib/database/tenantUtils';

export async function GET(
  request: NextRequest,
  { params }: { params: { agentId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();
    const { agentId } = params;

    // Find agent in database
    // Note: We'll need to search across tenants or use a different approach
    // For now, we'll use a simple lookup
    const queryBuilder = createTenantQueryBuilder(session.user.tenantId || 'default');
    const agent = await queryBuilder.findAgent({
      $or: [{ agentId }, { _id: agentId }],
    });
    
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      agent: {
        _id: agent._id,
        agentId: agent.agentId,
        tenantId: agent.tenantId,
        name: agent.name,
        type: agent.type,
        status: agent.status,
        capabilities: agent.capabilities,
        configuration: agent.configuration,
        metadata: agent.metadata,
        createdAt: agent.createdAt,
        updatedAt: agent.updatedAt,
      },
    });
  } catch (error) {
    console.error('Get agent error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { agentId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();
    const { agentId } = params;
    const body = await request.json();

    // Update agent in database
    const queryBuilder = createTenantQueryBuilder(session.user.tenantId || 'default');
    const updatedAgent = await queryBuilder.updateAgent(agentId, body);
    
    if (!updatedAgent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      agent: updatedAgent,
      message: `Agent ${agentId} updated successfully`,
    });
  } catch (error) {
    console.error('Update agent error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { agentId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();
    const { agentId } = params;

    // Delete agent from database
    const queryBuilder = createTenantQueryBuilder(session.user.tenantId || 'default');
    const deleted = await queryBuilder.deleteAgent(agentId);
    
    if (!deleted) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: `Agent ${agentId} deleted successfully`,
    });
  } catch (error) {
    console.error('Delete agent error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
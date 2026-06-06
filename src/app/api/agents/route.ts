import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { getAllAgents } from '@/lib/services/agentService';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const agents = await getAllAgents();
    console.log('📊 API /api/agents returning:', agents.length, 'agents');

    return NextResponse.json({
      success: true,
      message: 'Agent system operational',
      agents,
      systemStatus: {
        totalAgents: agents.length,
        timestamp: new Date().toISOString(),
        version: '2.0.0',
      },
    });
  } catch (error) {
    console.error('Get agents error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Error fetching agents',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, type, description, capabilities, priority, tenantId, projectId, teamRole } = body;

    // Validate required fields
    if (!name || !type) {
      return NextResponse.json({ 
        error: 'Name and type are required' 
      }, { status: 400 });
    }

    // Import the handler from create route
    const createHandler = await import('./create/route');
    const createRequest = new Request(request.url, {
      method: 'POST',
      headers: request.headers,
      body: JSON.stringify(body)
    });
    
    return await createHandler.POST(createRequest as NextRequest);
  } catch (error) {
    console.error('Post agents error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Error processing request',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
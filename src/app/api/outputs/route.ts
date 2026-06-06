import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { AgentOutputService } from '@/lib/services/AgentOutputService';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tenantId = session.user.tenantId;
    if (!tenantId) {
      return NextResponse.json({ error: 'Tenant context is required' }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const agentType = searchParams.get('agentType');
    const outputType = searchParams.get('outputType');
    const status = searchParams.get('status');
    const search = searchParams.get('search');
    const projectId = searchParams.get('projectId');
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';
    const bookmarkedOnly = searchParams.get('bookmarked') === 'true';

    const outputService = AgentOutputService.getInstance();

    // Build filter object
    const filters: any = {
      tenantId: session.user.tenantId
    };

    if (agentType && agentType !== 'all') {
      filters.agentType = agentType;
    }

    if (outputType && outputType !== 'all') {
      filters.outputType = outputType;
    }

    if (status && status !== 'all') {
      filters.status = status;
    }

    if (projectId) {
      filters.projectId = projectId;
    }

    if (bookmarkedOnly) {
      filters.isBookmarked = true;
    }

    // Get outputs with filters and pagination
    const result = await outputService.filterOutputs({
      tenantId,
      search: search || undefined,
      limit,
      offset: (page - 1) * limit,
      sortBy: sortBy as any,
      sortOrder: sortOrder as 'asc' | 'desc',
      agentId: agentType && agentType !== 'all' ? agentType : undefined,
      outputType: outputType && outputType !== 'all' ? outputType : undefined,
      status: status && status !== 'all' ? status : undefined
    });

    return NextResponse.json({
      outputs: result.outputs,
      pagination: {
        page,
        limit,
        total: result.total,
        pages: Math.ceil(result.total / limit)
      },
      filters: {
        agentType,
        outputType,
        status,
        search,
        projectId,
        bookmarkedOnly
      }
    });

  } catch (error) {
    console.error('Failed to fetch outputs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch outputs' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tenantId = session.user.tenantId;
    if (!tenantId) {
      return NextResponse.json({ error: 'Tenant context is required' }, { status: 400 });
    }

    const body = await request.json();
    const outputService = AgentOutputService.getInstance();

    // Validate required fields
    const {
      agentId,
      agentName,
      agentType,
      title,
      description,
      outputType,
      content,
      projectId,
      taskId
    } = body;

    if (!agentId || !agentName || !agentType || !title || !outputType) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Create output
    const outputData = {
      tenantId,
      projectId,
      taskId,
      agentId,
      agentName,
      agentType,
      title,
      description,
      outputType,
      content,
      structuredData: body.structuredData,
      tags: body.tags || []
    };

    const output = await outputService.createOutput(outputData);

    return NextResponse.json({
      success: true,
      output
    });

  } catch (error) {
    console.error('Failed to create output:', error);
    return NextResponse.json(
      { error: 'Failed to create output' },
      { status: 500 }
    );
  }
}

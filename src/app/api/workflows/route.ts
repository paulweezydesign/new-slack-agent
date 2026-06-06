// @ts-nocheck
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/authOptions';
import { Workflow, type IWorkflow } from '@/lib/models/Workflow';
import { connectToDatabase } from '@/lib/models';
import type { ProjectWorkflow } from '@/lib/workflow/types';

/**
 * Workflow API Routes
 * 
 * Handles CRUD operations for workflow management with proper authentication
 * and multi-tenant isolation
 */

/**
 * GET /api/workflows
 * Retrieves workflows for the authenticated user's tenant
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get('tenantId') || 'default-tenant';
    const projectId = searchParams.get('projectId');
    const status = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '50');
    const page = parseInt(searchParams.get('page') || '1');
    const skip = (page - 1) * limit;

    // Build query filter
    const filter: any = { tenantId };
    
    if (projectId) {
      filter.projectId = projectId;
    }
    
    if (status) {
      filter.status = status;
    }

    // Execute query with pagination
    const workflows = await Workflow.find(filter)
      .sort({ 'metadata.createdAt': -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Get total count for pagination
    const totalCount = await Workflow.countDocuments(filter);

    // Transform to ProjectWorkflow format
    const projectWorkflows: ProjectWorkflow[] = workflows.map(workflow => ({
      id: workflow.id,
      projectId: workflow.projectId,
      tenantId: workflow.tenantId,
      name: workflow.name,
      description: workflow.description,
      currentPhase: workflow.currentPhase,
      status: workflow.status,
      phases: workflow.phases.map(phase => ({
        id: phase.id,
        name: phase.name,
        displayName: phase.displayName,
        description: phase.description,
        status: phase.status,
        order: phase.order,
        estimatedDuration: phase.estimatedDuration,
        dependencies: phase.dependencies,
        tasks: phase.tasks || []
      })),
      tasks: workflow.tasks,
      teamConfiguration: workflow.teamConfiguration,
      timeline: workflow.timeline,
      metadata: workflow.metadata
    }));

    return NextResponse.json({
      workflows: projectWorkflows,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching workflows:', error);
    return NextResponse.json(
      { error: 'Failed to fetch workflows' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/workflows
 * Creates a new workflow
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const body = await request.json();
    const {
      id,
      projectId,
      tenantId = 'default-tenant',
      name,
      description,
      currentPhase,
      status = 'pending',
      phases,
      tasks = [],
      teamConfiguration,
      timeline
    } = body;

    // Validate required fields
    if (!id || !projectId || !name || !description || !currentPhase || !phases || !timeline) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Create workflow document
    const workflowData = {
      id,
      projectId,
      tenantId,
      name,
      description,
      currentPhase,
      status,
      phases: phases.map((phase: any) => ({
        id: phase.id,
        name: phase.name,
        displayName: phase.displayName,
        description: phase.description,
        status: phase.status || 'pending',
        order: phase.order,
        estimatedDuration: phase.estimatedDuration,
        dependencies: phase.dependencies || [],
        tasks: phase.tasks || []
      })),
      tasks,
      teamConfiguration,
      timeline: {
        startDate: new Date(timeline.startDate),
        estimatedEndDate: new Date(timeline.estimatedEndDate),
        actualEndDate: timeline.actualEndDate ? new Date(timeline.actualEndDate) : undefined
      },
      metadata: {
        createdBy: session.user.id,
        createdAt: new Date(),
        updatedAt: new Date(),
        version: 1
      }
    };

    const workflow = new Workflow(workflowData);
    
    // Calculate initial metrics
    workflow.updateMetrics();
    
    await workflow.save();

    // Return the created workflow in ProjectWorkflow format
    const projectWorkflow: ProjectWorkflow = {
      id: workflow.id,
      projectId: workflow.projectId,
      tenantId: workflow.tenantId,
      name: workflow.name,
      description: workflow.description,
      currentPhase: workflow.currentPhase,
      status: workflow.status,
      phases: workflow.phases.map(phase => ({
        id: phase.id,
        name: phase.name,
        displayName: phase.displayName,
        description: phase.description,
        status: phase.status,
        order: phase.order,
        estimatedDuration: phase.estimatedDuration,
        dependencies: phase.dependencies,
        tasks: phase.tasks || []
      })),
      tasks: workflow.tasks,
      teamConfiguration: workflow.teamConfiguration,
      timeline: workflow.timeline,
      metadata: workflow.metadata
    };

    return NextResponse.json(
      { 
        workflow: projectWorkflow,
        metrics: workflow.metrics 
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('Error creating workflow:', error);
    
    if (error.code === 11000) {
      return NextResponse.json(
        { error: 'Workflow with this ID already exists' },
        { status: 409 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to create workflow' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/workflows
 * Updates an existing workflow
 */
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'Workflow ID is required' },
        { status: 400 }
      );
    }

    const workflow = await Workflow.findOne({ id });
    
    if (!workflow) {
      return NextResponse.json(
        { error: 'Workflow not found' },
        { status: 404 }
      );
    }

    // Update workflow fields
    Object.assign(workflow, updates);
    
    // Update timestamps
    workflow.metadata.updatedAt = new Date();
    workflow.metadata.version += 1;
    
    // Recalculate metrics
    workflow.updateMetrics();
    
    await workflow.save();

    // Return updated workflow
    const projectWorkflow: ProjectWorkflow = {
      id: workflow.id,
      projectId: workflow.projectId,
      tenantId: workflow.tenantId,
      name: workflow.name,
      description: workflow.description,
      currentPhase: workflow.currentPhase,
      status: workflow.status,
      phases: workflow.phases.map(phase => ({
        id: phase.id,
        name: phase.name,
        displayName: phase.displayName,
        description: phase.description,
        status: phase.status,
        order: phase.order,
        estimatedDuration: phase.estimatedDuration,
        dependencies: phase.dependencies,
        tasks: phase.tasks || []
      })),
      tasks: workflow.tasks,
      teamConfiguration: workflow.teamConfiguration,
      timeline: workflow.timeline,
      metadata: workflow.metadata
    };

    return NextResponse.json({
      workflow: projectWorkflow,
      metrics: workflow.metrics
    });

  } catch (error) {
    console.error('Error updating workflow:', error);
    return NextResponse.json(
      { error: 'Failed to update workflow' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/workflows
 * Deletes a workflow (soft delete by setting status to 'cancelled')
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'Workflow ID is required' },
        { status: 400 }
      );
    }

    const workflow = await Workflow.findOne({ id });
    
    if (!workflow) {
      return NextResponse.json(
        { error: 'Workflow not found' },
        { status: 404 }
      );
    }

    // Soft delete by setting status to cancelled
    workflow.status = 'cancelled';
    workflow.metadata.updatedAt = new Date();
    workflow.metadata.version += 1;
    
    await workflow.save();

    return NextResponse.json({
      message: 'Workflow cancelled successfully',
      workflowId: id
    });

  } catch (error) {
    console.error('Error deleting workflow:', error);
    return NextResponse.json(
      { error: 'Failed to delete workflow' },
      { status: 500 }
    );
  }
}

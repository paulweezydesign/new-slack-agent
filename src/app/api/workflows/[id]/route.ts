// @ts-nocheck
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/authOptions';
import { Workflow, type IWorkflow } from '@/lib/models/Workflow';
import { connectToDatabase } from '@/lib/models';
import type { ProjectWorkflow } from '@/lib/workflow/types';

/**
 * Individual Workflow API Routes
 * 
 * Handles operations on specific workflows by ID
 */

interface RouteContext {
  params: {
    id: string;
  };
}

/**
 * GET /api/workflows/[id]
 * Retrieves a specific workflow by ID
 */
export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const workflow = await Workflow.findOne({ id: params.id }).lean();
    
    if (!workflow) {
      return NextResponse.json(
        { error: 'Workflow not found' },
        { status: 404 }
      );
    }

    // Transform to ProjectWorkflow format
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
    console.error('Error fetching workflow:', error);
    return NextResponse.json(
      { error: 'Failed to fetch workflow' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/workflows/[id]
 * Updates a specific workflow
 */
export async function PUT(request: NextRequest, { params }: RouteContext) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const body = await request.json();
    const workflow = await Workflow.findOne({ id: params.id });
    
    if (!workflow) {
      return NextResponse.json(
        { error: 'Workflow not found' },
        { status: 404 }
      );
    }

    // Update workflow fields
    Object.assign(workflow, body);
    
    // Update metadata
    workflow.metadata.updatedAt = new Date();
    workflow.metadata.version += 1;
    
    // Recalculate metrics
    workflow.updateMetrics();
    
    await workflow.save();

    // Transform to ProjectWorkflow format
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
 * DELETE /api/workflows/[id]
 * Deletes a specific workflow (soft delete)
 */
export async function DELETE(request: NextRequest, { params }: RouteContext) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const workflow = await Workflow.findOne({ id: params.id });
    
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
      workflowId: params.id
    });

  } catch (error) {
    console.error('Error deleting workflow:', error);
    return NextResponse.json(
      { error: 'Failed to delete workflow' },
      { status: 500 }
    );
  }
}

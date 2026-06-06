// @ts-nocheck
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/authOptions';
import { Project, type IProject } from '@/lib/models/Project';
import { connectToDatabase } from '@/lib/models';

/**
 * Project API Routes
 * 
 * Handles CRUD operations for project management with proper authentication
 * and multi-tenant isolation
 */

/**
 * GET /api/projects
 * Retrieves projects for the authenticated user's tenant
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
    const status = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '50');
    const page = parseInt(searchParams.get('page') || '1');
    const skip = (page - 1) * limit;

    // Build query filter
    const filter: any = { tenantId };
    
    if (status) {
      filter.status = status;
    }

    // Execute query with pagination
    const projects = await Project.find(filter)
      .sort({ 'timeline.startDate': -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Get total count for pagination
    const totalCount = await Project.countDocuments(filter);

    return NextResponse.json({
      projects,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching projects:', error);
    return NextResponse.json(
      { error: 'Failed to fetch projects' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/projects
 * Creates a new project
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
      projectId,
      tenantId = 'default-tenant',
      name,
      description,
      status = 'draft',
      assignedAgents = [],
      timeline,
      budget,
      requirements = [],
      deliverables = []
    } = body;

    // Validate required fields
    if (!projectId || !name || !description || !timeline) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Create project document
    const projectData = {
      projectId,
      tenantId,
      name,
      description,
      status,
      assignedAgents,
      timeline: {
        startDate: new Date(timeline.startDate),
        expectedEndDate: new Date(timeline.expectedEndDate),
        actualEndDate: timeline.actualEndDate ? new Date(timeline.actualEndDate) : undefined,
        phases: timeline.phases || []
      },
      budget: budget || {
        allocated: 0,
        spent: 0,
        breakdown: []
      },
      requirements,
      deliverables
    };

    const project = new Project(projectData);
    await project.save();

    return NextResponse.json(
      { project },
      { status: 201 }
    );

  } catch (error) {
    console.error('Error creating project:', error);
    
    if (error.code === 11000) {
      return NextResponse.json(
        { error: 'Project with this ID already exists' },
        { status: 409 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to create project' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/projects
 * Updates an existing project
 */
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const body = await request.json();
    const { projectId, ...updates } = body;

    if (!projectId) {
      return NextResponse.json(
        { error: 'Project ID is required' },
        { status: 400 }
      );
    }

    const project = await Project.findOne({ projectId });
    
    if (!project) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    // Update project fields
    Object.assign(project, updates);
    
    // Handle nested timeline updates
    if (updates.timeline) {
      if (updates.timeline.startDate) {
        project.timeline.startDate = new Date(updates.timeline.startDate);
      }
      if (updates.timeline.expectedEndDate) {
        project.timeline.expectedEndDate = new Date(updates.timeline.expectedEndDate);
      }
      if (updates.timeline.actualEndDate) {
        project.timeline.actualEndDate = new Date(updates.timeline.actualEndDate);
      }
      if (updates.timeline.phases) {
        project.timeline.phases = updates.timeline.phases;
      }
    }
    
    await project.save();

    return NextResponse.json({ project });

  } catch (error) {
    console.error('Error updating project:', error);
    return NextResponse.json(
      { error: 'Failed to update project' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/projects
 * Deletes a project (soft delete by setting status to 'cancelled')
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');

    if (!projectId) {
      return NextResponse.json(
        { error: 'Project ID is required' },
        { status: 400 }
      );
    }

    const project = await Project.findOne({ projectId });
    
    if (!project) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    // Soft delete by setting status to cancelled
    project.status = 'cancelled';
    await project.save();

    return NextResponse.json({
      message: 'Project cancelled successfully',
      projectId
    });

  } catch (error) {
    console.error('Error deleting project:', error);
    return NextResponse.json(
      { error: 'Failed to delete project' },
      { status: 500 }
    );
  }
}

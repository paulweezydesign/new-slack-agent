import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { PlanDefinition } from '@/lib/models';
import { withAuth, requireAdmin, AuthenticatedRequest } from '@/lib/auth/middleware';

export const GET = withAuth(async (request: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    
    const searchParams = request.nextUrl.searchParams;
    const publicOnly = searchParams.get('publicOnly') === 'true';
    const category = searchParams.get('category');
    const user = request.user!;

    let query: any = { isActive: true };
    
    // Non-admin users can only see public plans
    if (user.role !== 'admin' || publicOnly) {
      query.isPublic = true;
    }
    
    if (category) {
      query.category = category;
    }

    const plans = await PlanDefinition.find(query).sort({ sortOrder: 1, 'pricing.basePrice': 1 });

    return NextResponse.json({
      success: true,
      plans: plans.map(plan => ({
        id: plan.id,
        name: plan.name,
        description: plan.description,
        category: plan.category,
        pricing: plan.pricing,
        limits: plan.limits,
        features: plan.features,
        isPublic: plan.isPublic,
        sortOrder: plan.sortOrder,
      })),
    });
  } catch (error) {
    console.error('Plans API Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        message: 'Error retrieving plans',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
});

export const POST = requireAdmin()(async (request: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    
    const body = await request.json();
    const { 
      id, 
      name, 
      description, 
      category, 
      pricing, 
      limits, 
      features = [],
      isPublic = true,
      sortOrder = 0 
    } = body;

    if (!id || !name || !description || !category || !pricing || !limits) {
      return NextResponse.json(
        {
          success: false,
          message: 'Missing required fields: id, name, description, category, pricing, limits',
        },
        { status: 400 }
      );
    }

    // Check if plan ID already exists
    const existingPlan = await PlanDefinition.findOne({ id });
    if (existingPlan) {
      return NextResponse.json(
        {
          success: false,
          message: `Plan with ID '${id}' already exists`,
        },
        { status: 409 }
      );
    }

    const plan = await PlanDefinition.create({
      id,
      name,
      description,
      category,
      pricing,
      limits,
      features,
      isPublic,
      sortOrder,
    });

    return NextResponse.json({
      success: true,
      message: 'Plan created successfully',
      plan: plan.toObject(),
    });
  } catch (error) {
    console.error('Plan Creation Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        message: 'Error creating plan',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
});

export const PUT = requireAdmin()(async (request: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    
    const body = await request.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: 'Plan ID is required',
        },
        { status: 400 }
      );
    }

    const plan = await PlanDefinition.findOne({ id });
    if (!plan) {
      return NextResponse.json(
        {
          success: false,
          message: `Plan not found: ${id}`,
        },
        { status: 404 }
      );
    }

    // Update plan fields
    const mutablePlan = plan as unknown as Record<string, unknown>;
    Object.entries(updateData as Record<string, unknown>).forEach(([key, value]) => {
      if (value !== undefined) {
        mutablePlan[key] = value;
      }
    });

    const updatedPlan = await plan.save();

    return NextResponse.json({
      success: true,
      message: 'Plan updated successfully',
      plan: updatedPlan.toObject(),
    });
  } catch (error) {
    console.error('Plan Update Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        message: 'Error updating plan',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
});

export const DELETE = requireAdmin()(async (request: AuthenticatedRequest) => {
  try {
    await connectToDatabase();
    
    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: 'Plan ID is required',
        },
        { status: 400 }
      );
    }

    const plan = await PlanDefinition.findOne({ id });
    if (!plan) {
      return NextResponse.json(
        {
          success: false,
          message: `Plan not found: ${id}`,
        },
        { status: 404 }
      );
    }

    // Soft delete by marking as inactive
    plan.isActive = false;
    await plan.save();

    return NextResponse.json({
      success: true,
      message: 'Plan deactivated successfully',
    });
  } catch (error) {
    console.error('Plan Deletion Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        message: 'Error deactivating plan',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
});

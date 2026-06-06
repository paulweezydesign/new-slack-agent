import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { 
  createTenant, 
  validateTenant, 
  getTenantUsage, 
  getTenants,
  updateTenant,
  getTenant,
  suspendTenant,
  reactivateTenant,
  getTenantAnalytics,
  getTenantHierarchy,
  deleteTenantData
} from '@/lib/database/tenantUtils';
import { Tenant, PlanDefinition } from '@/lib/models';
import { withAuth, requireAdmin, AuthenticatedRequest } from '@/lib/auth/middleware';
import { canAccessTenant } from '@/lib/auth/utils';

export const GET = withAuth(async (request: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const searchParams = request.nextUrl.searchParams;
    const tenantId = searchParams.get('tenantId');
    const includeUsage = searchParams.get('includeUsage') === 'true';
    const includeAnalytics = searchParams.get('includeAnalytics') === 'true';
    const includeHierarchy = searchParams.get('includeHierarchy') === 'true';

    const user = request.user!;

    if (tenantId) {
      // Check if user can access this specific tenant
      if (!canAccessTenant(user.role, user.tenantId, tenantId)) {
        return NextResponse.json(
          { error: 'Access denied to this tenant' },
          { status: 403 }
        );
      }

      // Get specific tenant
      const tenant = await getTenant(tenantId);
      if (!tenant) {
        return NextResponse.json(
          { error: 'Tenant not found' },
          { status: 404 }
        );
      }

      const result: any = {
        tenant: tenant.toObject(),
      };

      // Include additional data if requested
      if (includeUsage) {
        const usage = await getTenantUsage(tenantId);
        result.usage = usage.usage;
      }

      if (includeAnalytics) {
        const analytics = await getTenantAnalytics(tenantId);
        result.analytics = analytics;
      }

      if (includeHierarchy) {
        const hierarchy = await getTenantHierarchy(tenantId);
        result.hierarchy = hierarchy;
      }

      return NextResponse.json({
        success: true,
        ...result,
      });
    } else {
      // Get all tenants with filtering and pagination
      if (user.role !== 'admin') {
        return NextResponse.json(
          { error: 'Admin access required to list all tenants' },
          { status: 403 }
        );
      }

      const status = searchParams.get('status') as any;
      const plan = searchParams.get('plan') as any;
      const parentTenantId = searchParams.get('parentTenantId') || undefined;
      const search = searchParams.get('search') || undefined;
      const page = parseInt(searchParams.get('page') || '1');
      const limit = parseInt(searchParams.get('limit') || '20');
      const sortBy = searchParams.get('sortBy') || 'createdAt';
      const sortOrder = (searchParams.get('sortOrder') || 'desc') as 'asc' | 'desc';

      const skip = (page - 1) * limit;

      const result = await getTenants({
        status,
        plan,
        parentTenantId,
        search,
        limit,
        skip,
        sortBy,
        sortOrder,
      });

      return NextResponse.json({
        success: true,
        ...result,
      });
    }
  } catch (error) {
    console.error('Tenant API Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        message: 'Error retrieving tenant information',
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
      tenantId, 
      name, 
      contactEmail,
      plan = 'starter',
      parentTenantId,
      description,
      website,
      industry,
      companySize,
      billingAddress
    } = body;

    if (!tenantId || !name || !contactEmail) {
      return NextResponse.json(
        {
          success: false,
          message: 'tenantId, name, and contactEmail are required',
        },
        { status: 400 }
      );
    }

    // Validate plan exists
    const planDefinition = await PlanDefinition.findOne({ id: plan, isActive: true });
    if (!planDefinition) {
      return NextResponse.json(
        {
          success: false,
          message: `Invalid plan: ${plan}`,
        },
        { status: 400 }
      );
    }

    // Validate parent tenant if specified
    if (parentTenantId) {
      const parentTenant = await getTenant(parentTenantId);
      if (!parentTenant) {
        return NextResponse.json(
          {
            success: false,
            message: `Parent tenant not found: ${parentTenantId}`,
          },
          { status: 400 }
        );
      }
    }

    const tenant = await createTenant({ 
      tenantId, 
      name, 
      contactEmail,
      plan,
      parentTenantId,
      description,
      website,
      industry,
      companySize,
      billingAddress
    });

    return NextResponse.json({
      success: true,
      message: 'Tenant created successfully',
      tenant: {
        tenantId: tenant.tenantId,
        name: tenant.name,
        slug: tenant.slug,
        plan: tenant.plan,
        status: tenant.status,
        contactEmail: tenant.contactEmail,
        subscription: tenant.subscription,
        limits: tenant.limits,
        createdAt: tenant.createdAt,
      },
    });
  } catch (error) {
    console.error('Tenant Creation Error:', error);
    
    const status = error instanceof Error && error.message.includes('already exists') ? 409 : 500;
    
    return NextResponse.json(
      {
        success: false,
        message: 'Error creating tenant',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status }
    );
  }
});

// PUT method for updating tenants
export const PUT = withAuth(async (request: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await request.json();
    const { tenantId, ...updateData } = body;
    const user = request.user!;

    if (!tenantId) {
      return NextResponse.json(
        {
          success: false,
          message: 'tenantId is required',
        },
        { status: 400 }
      );
    }

    // Check if user can access this tenant
    if (!canAccessTenant(user.role, user.tenantId, tenantId)) {
      return NextResponse.json(
        { error: 'Access denied to this tenant' },
        { status: 403 }
      );
    }

    // If updating plan, validate it exists
    if (updateData.plan) {
      const planDefinition = await PlanDefinition.findOne({ id: updateData.plan, isActive: true });
      if (!planDefinition) {
        return NextResponse.json(
          {
            success: false,
            message: `Invalid plan: ${updateData.plan}`,
          },
          { status: 400 }
        );
      }
    }

    const updatedTenant = await updateTenant(tenantId, updateData, user.id);

    return NextResponse.json({
      success: true,
      message: 'Tenant updated successfully',
      tenant: updatedTenant.toObject(),
    });
  } catch (error) {
    console.error('Tenant Update Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        message: 'Error updating tenant',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
});

// DELETE method for soft-deleting tenants
export const DELETE = requireAdmin()(async (request: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    const body = await request.json();
    const { tenantId, permanent = false } = body;
    const user = request.user!;

    if (!tenantId) {
      return NextResponse.json(
        {
          success: false,
          message: 'tenantId is required',
        },
        { status: 400 }
      );
    }

    if (permanent) {
      // Permanent deletion (use with extreme caution)
      const deletionResult = await deleteTenantData(tenantId);
      await Tenant.deleteOne({ tenantId });
      
      return NextResponse.json({
        success: true,
        message: 'Tenant permanently deleted',
        deletionResult,
      });
    } else {
      // Soft delete (mark as deleted)
      const updatedTenant = await updateTenant(tenantId, { status: 'deleted' }, user.id);
      
      return NextResponse.json({
        success: true,
        message: 'Tenant marked as deleted',
        tenant: updatedTenant.toObject(),
      });
    }
  } catch (error) {
    console.error('Tenant Deletion Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        message: 'Error deleting tenant',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
});
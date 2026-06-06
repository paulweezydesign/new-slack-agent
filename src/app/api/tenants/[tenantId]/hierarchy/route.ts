import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { getTenantHierarchy, transferTenant } from '@/lib/database/tenantUtils';
import { withAuth, requireAdmin, AuthenticatedRequest } from '@/lib/auth/middleware';
import { canAccessTenant } from '@/lib/auth/utils';

export const GET = withAuth(async (request: AuthenticatedRequest, { params }: { params: { tenantId: string } }) => {
  try {
    await connectToDatabase();
    
    const { tenantId } = params;
    const user = request.user!;

    // Check if user can access this tenant
    if (!canAccessTenant(user.role, user.tenantId, tenantId)) {
      return NextResponse.json(
        { error: 'Access denied to this tenant' },
        { status: 403 }
      );
    }

    const hierarchy = await getTenantHierarchy(tenantId);

    return NextResponse.json({
      success: true,
      hierarchy,
    });
  } catch (error) {
    console.error('Tenant Hierarchy Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        message: 'Error retrieving tenant hierarchy',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
});

export const PUT = requireAdmin()(async (request: AuthenticatedRequest, { params }: { params: { tenantId: string } }) => {
  try {
    await connectToDatabase();
    
    const { tenantId } = params;
    const { newParentTenantId } = await request.json();
    const user = request.user!;

    if (!newParentTenantId) {
      return NextResponse.json(
        {
          success: false,
          message: 'newParentTenantId is required',
        },
        { status: 400 }
      );
    }

    const updatedTenant = await transferTenant(tenantId, newParentTenantId, user.id);

    return NextResponse.json({
      success: true,
      message: 'Tenant transferred successfully',
      tenant: updatedTenant.toObject(),
    });
  } catch (error) {
    console.error('Tenant Transfer Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        message: 'Error transferring tenant',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
});
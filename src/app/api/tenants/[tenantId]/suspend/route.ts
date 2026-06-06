import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { suspendTenant, reactivateTenant } from '@/lib/database/tenantUtils';
import { requireAdmin, AuthenticatedRequest } from '@/lib/auth/middleware';

export const POST = requireAdmin()(async (request: AuthenticatedRequest, { params }: { params: { tenantId: string } }) => {
  try {
    await connectToDatabase();
    
    const { tenantId } = params;
    const { reason } = await request.json();
    const user = request.user!;

    if (!reason) {
      return NextResponse.json(
        {
          success: false,
          message: 'Suspension reason is required',
        },
        { status: 400 }
      );
    }

    const updatedTenant = await suspendTenant(tenantId, reason, user.id);

    return NextResponse.json({
      success: true,
      message: 'Tenant suspended successfully',
      tenant: updatedTenant.toObject(),
    });
  } catch (error) {
    console.error('Tenant Suspension Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        message: 'Error suspending tenant',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
});

export const DELETE = requireAdmin()(async (request: AuthenticatedRequest, { params }: { params: { tenantId: string } }) => {
  try {
    await connectToDatabase();
    
    const { tenantId } = params;
    const user = request.user!;

    const updatedTenant = await reactivateTenant(tenantId, user.id);

    return NextResponse.json({
      success: true,
      message: 'Tenant reactivated successfully',
      tenant: updatedTenant.toObject(),
    });
  } catch (error) {
    console.error('Tenant Reactivation Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        message: 'Error reactivating tenant',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
});
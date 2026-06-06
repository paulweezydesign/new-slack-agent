import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import { getTenantAnalytics } from '@/lib/database/tenantUtils';
import { withAuth, AuthenticatedRequest } from '@/lib/auth/middleware';
import { canAccessTenant } from '@/lib/auth/utils';

export const GET = withAuth(async (request: AuthenticatedRequest, { params }: { params: { tenantId: string } }) => {
  try {
    await connectToDatabase();
    
    const { tenantId } = params;
    const user = request.user!;
    const searchParams = request.nextUrl.searchParams;
    const days = parseInt(searchParams.get('days') || '30');

    // Check if user can access this tenant
    if (!canAccessTenant(user.role, user.tenantId, tenantId)) {
      return NextResponse.json(
        { error: 'Access denied to this tenant' },
        { status: 403 }
      );
    }

    const analytics = await getTenantAnalytics(tenantId, days);

    return NextResponse.json({
      success: true,
      analytics,
    });
  } catch (error) {
    console.error('Tenant Analytics Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        message: 'Error retrieving tenant analytics',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
});
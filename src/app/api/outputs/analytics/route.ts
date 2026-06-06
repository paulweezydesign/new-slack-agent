import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { AgentOutputService } from '@/lib/services/AgentOutputService';

const outputService = AgentOutputService.getInstance();

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.tenantId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');

    const analytics = await outputService.getOutputAnalytics(
      session.user.tenantId,
      projectId || undefined
    );

    return NextResponse.json(analytics);
  } catch (error) {
    console.error('Error fetching output analytics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch output analytics' },
      { status: 500 }
    );
  }
}
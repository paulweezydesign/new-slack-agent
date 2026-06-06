import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { AgentOutputService } from '@/lib/services/AgentOutputService';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tenantId = session.user.tenantId;
    if (!tenantId) {
      return NextResponse.json({ error: 'Tenant context is required' }, { status: 400 });
    }

    const outputId = params.id;
    const outputService = AgentOutputService.getInstance();

    // Get current output
    const output = await outputService.getOutput(outputId, tenantId);
    if (!output) {
      return NextResponse.json({ error: 'Output not found' }, { status: 404 });
    }

    // Toggle bookmark status
    const updatedOutput = await outputService.updateOutput({
      outputId,
      tenantId,
      updates: {
        isBookmarked: !output.isBookmarked,
      }
    });

    return NextResponse.json({
      success: true,
      output: updatedOutput,
      bookmarked: updatedOutput?.isBookmarked ?? output.isBookmarked
    });

  } catch (error) {
    console.error('Failed to toggle bookmark:', error);
    return NextResponse.json(
      { error: 'Failed to toggle bookmark' },
      { status: 500 }
    );
  }
}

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
    const body = await request.json();
    const { action, comment } = body;

    if (!action || !['approve', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be "approve" or "reject"' },
        { status: 400 }
      );
    }

    const outputService = AgentOutputService.getInstance();

    // Get current output
    const output = await outputService.getOutput(outputId, tenantId);
    if (!output) {
      return NextResponse.json({ error: 'Output not found' }, { status: 404 });
    }

    // Update status based on action
    const newStatus = action === 'approve' ? 'approved' : 'rejected';
    
    // Add feedback if comment provided
    const feedback = comment ? [
      ...output.feedback,
      {
        id: `feedback_${Date.now()}`,
        rating: (action === 'approve' ? 5 : 1) as 1 | 5,
        comment,
        userId: session.user.id,
        timestamp: new Date()
      }
    ] : output.feedback;

    const updatedOutput = await outputService.updateOutput({
      outputId,
      tenantId,
      updates: {
        status: newStatus,
        feedback,
      }
    });

    // Log approval action
    console.log(`Output ${outputId} ${action}d by user ${session.user.id}${comment ? ` with comment: ${comment}` : ''}`);

    return NextResponse.json({
      success: true,
      output: updatedOutput,
      action,
      message: `Output ${action}d successfully`
    });

  } catch (error) {
    console.error('Failed to process approval:', error);
    return NextResponse.json(
      { error: 'Failed to process approval' },
      { status: 500 }
    );
  }
}

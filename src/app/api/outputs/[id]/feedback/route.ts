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
    const { rating, comment } = body;

    if (!rating || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Rating must be between 1 and 5' },
        { status: 400 }
      );
    }

    const outputService = AgentOutputService.getInstance();

    // Get current output
    const output = await outputService.getOutput(outputId, tenantId);
    if (!output) {
      return NextResponse.json({ error: 'Output not found' }, { status: 404 });
    }

    // Add new feedback
    const newFeedback = {
      id: `feedback_${Date.now()}`,
      rating,
      comment: comment || '',
      userId: session.user.id,
      timestamp: new Date()
    };

    const updatedFeedback = [...output.feedback, newFeedback];

    // Recalculate quality metrics based on feedback
    const avgRating = updatedFeedback.reduce((sum, fb) => sum + fb.rating, 0) / updatedFeedback.length;
    const qualityAdjustment = (avgRating - 3) * 0.1; // Adjust by ±10% based on average rating

    const updatedQualityMetrics = {
      ...output.qualityMetrics,
      overallScore: Math.max(0, Math.min(100, output.qualityMetrics.overallScore + qualityAdjustment * 100))
    };

    const updatedOutput = await outputService.updateOutput({
      outputId,
      tenantId,
      updates: {
        feedback: updatedFeedback,
        qualityMetrics: updatedQualityMetrics,
      }
    });

    return NextResponse.json({
      success: true,
      output: updatedOutput,
      feedback: newFeedback,
      message: 'Feedback added successfully'
    });

  } catch (error) {
    console.error('Failed to add feedback:', error);
    return NextResponse.json(
      { error: 'Failed to add feedback' },
      { status: 500 }
    );
  }
}

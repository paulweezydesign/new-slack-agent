import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';

// Mock task storage (in production, use a database)
const tasks = new Map<string, any>();

export async function GET(
  request: NextRequest,
  { params }: { params: { taskId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { taskId } = params;
    const task = tasks.get(taskId);

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    return NextResponse.json({
      taskId: task.id,
      status: task.status,
      result: task.result,
      error: task.error,
      progress: task.status === 'completed' ? 100 : task.status === 'processing' ? 50 : 0,
      submittedAt: task.submittedAt,
      completedAt: task.completedAt
    });

  } catch (error) {
    console.error('QA Agent task status error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
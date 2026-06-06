import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string; outputId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: folderId, outputId } = params;

    // In a real implementation, remove outputId from folder's outputIds array
    console.log(`Removed output ${outputId} from folder ${folderId}`);

    return NextResponse.json({
      success: true,
      message: 'Output removed from folder'
    });

  } catch (error) {
    console.error('Failed to remove output from folder:', error);
    return NextResponse.json(
      { error: 'Failed to remove output from folder' },
      { status: 500 }
    );
  }
}
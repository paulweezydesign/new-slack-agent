import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { withAuth, AuthenticatedRequest } from '@/lib/auth/middleware';
import { Conversation } from '@/lib/models/Conversation';
import type { IConversation } from '@/lib/models/Conversation';
import connectToDatabase from '@/lib/mongodb';

const ConversationModel = Conversation as mongoose.Model<IConversation>;

export const GET = withAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    if (!req.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const tenantId = req.user.tenantId;
    const projectId = searchParams.get('projectId');
    const status = searchParams.get('status') || 'active';
    const limit = parseInt(searchParams.get('limit') || '20');
    const page = parseInt(searchParams.get('page') || '1');
    
    const query: any = { 
      tenantId,
      'metadata.status': status
    };
    
    if (projectId) {
      query.projectId = projectId;
    }
    
    // Find conversations where the user is a participant
    query['participants.id'] = { $in: [req.user.id, 'system'] };
    
    const conversations = await ConversationModel.find(query)
      .sort({ 'metadata.lastActivity': -1 })
      .limit(limit)
      .skip((page - 1) * limit)
      .populate('participants.id', 'name email')
      .lean();
    
    const total = await ConversationModel.countDocuments(query);
    
    return NextResponse.json({
      success: true,
      conversations,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching conversations:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to fetch conversations',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
});

export const POST = withAuth(async (req: AuthenticatedRequest) => {
  try {
    await connectToDatabase();

    if (!req.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { participants, topic, priority = 'medium', projectId, taskId } = body;
    
    if (!participants || !Array.isArray(participants) || participants.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: 'Participants array is required'
        },
        { status: 400 }
      );
    }
    
    // Create conversation
    const conversationId = `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const conversation = await ConversationModel.create({
      conversationId,
      tenantId: req.user.tenantId,
      projectId,
      taskId,
      participants: [
        {
          id: req.user.id,
          type: 'user',
          name: req.user.name,
          role: req.user.role
        },
        ...participants.map((p: any) => ({
          id: p.id,
          type: p.type || 'user',
          name: p.name,
          role: p.role
        }))
      ],
      messages: [],
      metadata: {
        topic,
        priority,
        status: 'active',
        lastActivity: new Date(),
        totalMessages: 0
      }
    });
    
    return NextResponse.json({
      success: true,
      conversation: {
        id: conversation._id,
        conversationId: conversation.conversationId,
        participants: conversation.participants,
        metadata: conversation.metadata,
        createdAt:
          (conversation as mongoose.Document & { createdAt?: Date }).createdAt ??
          new Date(),
      }
    });
  } catch (error) {
    console.error('Error creating conversation:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to create conversation',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
});
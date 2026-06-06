import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { withAuth, AuthenticatedRequest } from '@/lib/auth/middleware';
import { Conversation } from '@/lib/models/Conversation';
import type { IConversation } from '@/lib/models/Conversation';
import connectToDatabase from '@/lib/mongodb';

const ConversationModel = Conversation as mongoose.Model<IConversation>;

type RouteParams = { params: { conversationId: string } };

export async function GET(request: NextRequest, segmentContext: RouteParams) {
  const { conversationId } = segmentContext.params;
  const authed = withAuth(async (req: AuthenticatedRequest) => {
    try {
      await connectToDatabase();

      const { searchParams } = new URL(req.url);
      const limit = parseInt(searchParams.get('limit') || '50', 10);
      const before = searchParams.get('before');

      const conversation = await ConversationModel.findOne({
        conversationId,
        tenantId: req.user?.tenantId,
        'participants.id': req.user?.id,
      }).exec();

      if (!conversation) {
        return NextResponse.json(
          {
            success: false,
            message: 'Conversation not found or access denied',
          },
          { status: 404 }
        );
      }

      let messages = conversation.messages;

      if (before) {
        const beforeIndex = messages.findIndex(msg => msg.id === before);
        if (beforeIndex > 0) {
          messages = messages.slice(Math.max(0, beforeIndex - limit), beforeIndex);
        }
      } else {
        messages = messages.slice(-limit);
      }

      return NextResponse.json({
        success: true,
        messages,
        conversation: {
          id: conversation._id,
          conversationId: conversation.conversationId,
          participants: conversation.participants,
          metadata: conversation.metadata,
        },
      });
    } catch (error) {
      console.error('Error fetching messages:', error);
      return NextResponse.json(
        {
          success: false,
          message: 'Failed to fetch messages',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        { status: 500 }
      );
    }
  });
  return authed(request);
}

export async function POST(request: NextRequest, segmentContext: RouteParams) {
  const { conversationId } = segmentContext.params;
  const authed = withAuth(async (req: AuthenticatedRequest) => {
    try {
      await connectToDatabase();

      const body = await req.json();
      const { content, messageType = 'text', metadata = {}, attachments = [] } = body;

      if (!content || content.trim().length === 0) {
        return NextResponse.json(
          {
            success: false,
            message: 'Message content is required',
          },
          { status: 400 }
        );
      }

      const conversation = await ConversationModel.findOne({
        conversationId,
        tenantId: req.user?.tenantId,
        'participants.id': req.user?.id,
      }).exec();

      if (!conversation) {
        return NextResponse.json(
          {
            success: false,
            message: 'Conversation not found or access denied',
          },
          { status: 404 }
        );
      }

      const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const message = {
        id: messageId,
        senderId: req.user!.id,
        senderType: 'user' as const,
        content: content.trim(),
        timestamp: new Date(),
        messageType,
        metadata,
        attachments,
      };

      conversation.messages.push(message);
      conversation.metadata.lastActivity = new Date();
      conversation.metadata.totalMessages = conversation.messages.length;

      await conversation.save();

      const socketIo = (globalThis as unknown as { io?: { to: (room: string) => { emit: (e: string, d: unknown) => void } } }).io;
      if (socketIo) {
        const messageData = {
          ...message,
          conversationId,
          tenantId: req.user?.tenantId,
        };

        conversation.participants.forEach((participant: { id: string }) => {
          if (participant.id !== req.user?.id) {
            socketIo.to(`user:${participant.id}`).emit('chat:message_received', messageData);
          }
        });
      }

      return NextResponse.json({
        success: true,
        message: {
          id: message.id,
          senderId: message.senderId,
          senderType: message.senderType,
          content: message.content,
          timestamp: message.timestamp,
          messageType: message.messageType,
          metadata: message.metadata,
          attachments: message.attachments,
        },
      });
    } catch (error) {
      console.error('Error sending message:', error);
      return NextResponse.json(
        {
          success: false,
          message: 'Failed to send message',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
        { status: 500 }
      );
    }
  });
  return authed(request);
}

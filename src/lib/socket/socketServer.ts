import { Server, Socket } from 'socket.io';
import { getToken } from 'next-auth/jwt';
import { IncomingMessage } from 'http';

export interface AuthenticatedSocket {
  userId: string;
  userEmail: string;
  tenantId: string;
  role: string;
}

export interface SocketWithAuth extends Socket {
  auth: AuthenticatedSocket;
}

let io: Server | null = null;
type TokenRequest = IncomingMessage & { cookies: Partial<Record<string, string>> };

export const initializeSocketServer = (httpServer: any) => {
  if (io) {
    return io;
  }

  io = new Server(httpServer, {
    path: '/api/socket',
    addTrailingSlash: false,
    cors: {
      origin: process.env.NEXTAUTH_URL || "http://localhost:3000",
      methods: ["GET", "POST"],
      credentials: true
    }
  });

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = await getToken({
        req: socket.request as TokenRequest,
        secret: process.env.NEXTAUTH_SECRET,
      });

      if (!token?.sub) {
        return next(new Error('Authentication required'));
      }

      if (!token.tenantId) {
        return next(new Error('Tenant context required'));
      }

      (socket as any).auth = {
        userId: token.sub,
        userEmail: token.email ?? '',
        tenantId: String(token.tenantId),
        role: String(token.role || 'user')
      };

      next();
    } catch (error) {
      console.error('Socket authentication error:', error);
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    const authSocket = socket as SocketWithAuth;
    console.log(`User ${authSocket.auth.userEmail} connected to tenant ${authSocket.auth.tenantId}`);

    // Join tenant-specific room
    socket.join(`tenant:${authSocket.auth.tenantId}`);
    
    // Join user-specific room
    socket.join(`user:${authSocket.auth.userId}`);

    // Handle chat message events
    socket.on('chat:send_message', async (data) => {
      try {
        const messageData = {
          id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          conversationId: data.conversationId,
          senderId: authSocket.auth.userId,
          senderType: 'user' as const,
          content: data.content,
          timestamp: new Date(),
          messageType: data.messageType || 'text' as const,
          metadata: data.metadata || {},
          tenantId: authSocket.auth.tenantId
        };

        // Broadcast to conversation participants
        if (data.participants) {
          data.participants.forEach((participantId: string) => {
            socket.to(`user:${participantId}`).emit('chat:message_received', messageData);
          });
        } else {
          // Broadcast to tenant room if no specific participants
          socket.to(`tenant:${authSocket.auth.tenantId}`).emit('chat:message_received', messageData);
        }

        // Send confirmation back to sender
        socket.emit('chat:message_sent', { messageId: messageData.id, status: 'sent' });

        // TODO: Save message to database
        console.log('Message sent:', messageData);
      } catch (error) {
        console.error('Error handling chat message:', error);
        socket.emit('chat:error', { error: 'Failed to send message' });
      }
    });

    // Handle typing indicators
    socket.on('chat:typing_start', (data) => {
      socket.to(`conversation:${data.conversationId}`).emit('chat:user_typing', {
        userId: authSocket.auth.userId,
        userEmail: authSocket.auth.userEmail,
        conversationId: data.conversationId
      });
    });

    socket.on('chat:typing_stop', (data) => {
      socket.to(`conversation:${data.conversationId}`).emit('chat:user_stopped_typing', {
        userId: authSocket.auth.userId,
        conversationId: data.conversationId
      });
    });

    // Handle joining/leaving conversations
    socket.on('chat:join_conversation', (data) => {
      socket.join(`conversation:${data.conversationId}`);
      console.log(`User ${authSocket.auth.userEmail} joined conversation ${data.conversationId}`);
    });

    socket.on('chat:leave_conversation', (data) => {
      socket.leave(`conversation:${data.conversationId}`);
      console.log(`User ${authSocket.auth.userEmail} left conversation ${data.conversationId}`);
    });

    // Handle dashboard real-time updates
    socket.on('dashboard:subscribe_updates', () => {
      socket.join(`dashboard:${authSocket.auth.tenantId}`);
    });

    socket.on('dashboard:unsubscribe_updates', () => {
      socket.leave(`dashboard:${authSocket.auth.tenantId}`);
    });

    // Handle project updates
    socket.on('project:update', (data) => {
      socket.to(`tenant:${authSocket.auth.tenantId}`).emit('project:updated', {
        ...data,
        updatedBy: authSocket.auth.userId,
        timestamp: new Date()
      });
    });

    // Handle task updates
    socket.on('task:update', (data) => {
      socket.to(`tenant:${authSocket.auth.tenantId}`).emit('task:updated', {
        ...data,
        updatedBy: authSocket.auth.userId,
        timestamp: new Date()
      });
    });

    // Handle agent status updates
    socket.on('agent:status_update', (data) => {
      socket.to(`tenant:${authSocket.auth.tenantId}`).emit('agent:status_changed', {
        ...data,
        timestamp: new Date()
      });
    });

    // Handle notifications
    socket.on('notification:mark_read', (data) => {
      // Mark notification as read in database
      socket.emit('notification:marked_read', { notificationId: data.notificationId });
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      console.log(`User ${authSocket.auth.userEmail} disconnected: ${reason}`);
    });

    // Send initial connection success
    socket.emit('connection:established', {
      userId: authSocket.auth.userId,
      tenantId: authSocket.auth.tenantId,
      timestamp: new Date()
    });
  });

  return io;
};

export const getSocketServer = () => {
  if (!io) {
    throw new Error('Socket.IO server not initialized');
  }
  return io;
};

// Helper functions for emitting events
export const emitToTenant = (tenantId: string, event: string, data: any) => {
  if (io) {
    io.to(`tenant:${tenantId}`).emit(event, data);
  }
};

export const emitToUser = (userId: string, event: string, data: any) => {
  if (io) {
    io.to(`user:${userId}`).emit(event, data);
  }
};

export const emitToConversation = (conversationId: string, event: string, data: any) => {
  if (io) {
    io.to(`conversation:${conversationId}`).emit(event, data);
  }
};

export const emitToDashboard = (tenantId: string, event: string, data: any) => {
  if (io) {
    io.to(`dashboard:${tenantId}`).emit(event, data);
  }
};

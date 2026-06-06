const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');
const { getToken } = require('next-auth/jwt');

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = process.env.PORT || 3000;

const app = next({ dev, hostname, port });
const handler = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handler(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  });

  // Initialize Socket.IO
  const io = new Server(httpServer, {
    path: '/api/socket',
    addTrailingSlash: false,
    cors: {
      origin: process.env.NEXTAUTH_URL || `http://localhost:${port}`,
      methods: ["GET", "POST"],
      credentials: true
    }
  });

  // Socket.IO middleware for authentication
  io.use(async (socket, next) => {
    try {
      const token = await getToken({
        req: socket.request,
        secret: process.env.NEXTAUTH_SECRET,
      });

      if (!token?.sub) {
        return next(new Error('Authentication required'));
      }

      if (!token.tenantId) {
        return next(new Error('Tenant context required'));
      }

      socket.auth = {
        userId: token.sub,
        userEmail: token.email,
        tenantId: token.tenantId,
        role: token.role || 'user'
      };

      next();
    } catch (error) {
      console.error('Socket authentication error:', error);
      next(new Error('Authentication failed'));
    }
  });

  // Socket.IO connection handling
  io.on('connection', (socket) => {
    console.log(`User ${socket.auth.userEmail} connected to tenant ${socket.auth.tenantId}`);

    // Join tenant-specific room
    socket.join(`tenant:${socket.auth.tenantId}`);
    // Join user-specific room
    socket.join(`user:${socket.auth.userId}`);

    // Enhanced connection tracking
    socket.connectionStart = Date.now();
    socket.pingCount = 0;

    // Chat events
    socket.on('chat:send_message', async (data) => {
      try {
        const messageData = {
          id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          conversationId: data.conversationId,
          senderId: socket.auth.userId,
          senderType: 'user',
          content: data.content,
          timestamp: new Date(),
          messageType: data.messageType || 'text',
          metadata: data.metadata || {},
          tenantId: socket.auth.tenantId
        };

        // Broadcast to conversation participants
        if (data.participants) {
          data.participants.forEach((participantId) => {
            socket.to(`user:${participantId}`).emit('chat:message_received', messageData);
          });
        } else {
          socket.to(`tenant:${socket.auth.tenantId}`).emit('chat:message_received', messageData);
        }

        // Send confirmation back to sender
        socket.emit('chat:message_sent', { messageId: messageData.id, status: 'sent' });
        
        console.log('Message sent:', messageData);
      } catch (error) {
        console.error('Error handling chat message:', error);
        socket.emit('chat:error', { error: 'Failed to send message' });
      }
    });

    // Typing indicators
    socket.on('chat:typing_start', (data) => {
      socket.to(`conversation:${data.conversationId}`).emit('chat:user_typing', {
        userId: socket.auth.userId,
        userEmail: socket.auth.userEmail,
        conversationId: data.conversationId
      });
    });

    socket.on('chat:typing_stop', (data) => {
      socket.to(`conversation:${data.conversationId}`).emit('chat:user_stopped_typing', {
        userId: socket.auth.userId,
        conversationId: data.conversationId
      });
    });

    // Conversation management
    socket.on('chat:join_conversation', (data) => {
      socket.join(`conversation:${data.conversationId}`);
      console.log(`User ${socket.auth.userEmail} joined conversation ${data.conversationId}`);
    });

    socket.on('chat:leave_conversation', (data) => {
      socket.leave(`conversation:${data.conversationId}`);
      console.log(`User ${socket.auth.userEmail} left conversation ${data.conversationId}`);
    });

    // Dashboard updates
    socket.on('dashboard:subscribe_updates', () => {
      socket.join(`dashboard:${socket.auth.tenantId}`);
    });

    socket.on('dashboard:unsubscribe_updates', () => {
      socket.leave(`dashboard:${socket.auth.tenantId}`);
    });

    // Project updates
    socket.on('project:update', (data) => {
      socket.to(`tenant:${socket.auth.tenantId}`).emit('project:updated', {
        ...data,
        updatedBy: socket.auth.userId,
        timestamp: new Date()
      });
    });

    // Task updates
    socket.on('task:update', (data) => {
      socket.to(`tenant:${socket.auth.tenantId}`).emit('task:updated', {
        ...data,
        updatedBy: socket.auth.userId,
        timestamp: new Date()
      });
    });

    // Agent status updates
    socket.on('agent:status_update', (data) => {
      socket.to(`tenant:${socket.auth.tenantId}`).emit('agent:status_changed', {
        ...data,
        timestamp: new Date()
      });
    });

    // Notification events
    socket.on('notification:mark_read', (data) => {
      socket.emit('notification:marked_read', { notificationId: data.notificationId });
    });

    // Enhanced ping/pong for latency monitoring
    socket.on('ping', (timestamp, callback) => {
      socket.pingCount++;
      const latency = Date.now() - timestamp;
      
      // Send connection quality assessment
      socket.emit('connection-quality', {
        latency,
        quality: latency < 100 ? 'excellent' : latency < 300 ? 'good' : latency < 1000 ? 'poor' : 'critical'
      });
      
      if (callback) callback(Date.now());
    });

    // Dashboard room management
    socket.on('join-dashboard', () => {
      socket.join('dashboard');
      console.log(`User ${socket.auth.userEmail} joined dashboard room`);
      
      // Send initial dashboard data
      socket.emit('dashboard:initial_data', {
        agents: [],  // Would fetch from database
        projects: [], // Would fetch from database
        timestamp: Date.now()
      });
    });

    // Data synchronization requests
    socket.on('request-sync', () => {
      console.log(`Sync requested by ${socket.auth.userEmail}`);
      
      // Send full data sync
      socket.emit('data-sync', {
        agents: [], // Would fetch latest from database
        projects: [], // Would fetch latest from database
        timestamp: Date.now()
      });
    });

    // Bulk update endpoints for efficiency
    socket.on('bulk-update-agents', (agents) => {
      socket.to(`tenant:${socket.auth.tenantId}`).emit('agent-status-bulk', agents);
    });

    socket.on('bulk-update-projects', (projects) => {
      socket.to(`tenant:${socket.auth.tenantId}`).emit('project-status-bulk', projects);
    });

    // Handle disconnection with connection metrics
    socket.on('disconnect', (reason) => {
      const connectionDuration = Date.now() - socket.connectionStart;
      console.log(`User ${socket.auth.userEmail} disconnected: ${reason} (connected for ${connectionDuration}ms, ${socket.pingCount} pings)`);
    });

    // Send initial connection success with enhanced data
    socket.emit('connection:established', {
      userId: socket.auth.userId,
      tenantId: socket.auth.tenantId,
      timestamp: new Date(),
      serverTime: Date.now(),
      features: ['real-time-updates', 'bulk-operations', 'connection-monitoring']
    });
  });

  // Store io instance for use in API routes
  global.io = io;

  httpServer
    .once('error', (err) => {
      console.error(err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log(`> Ready on http://${hostname}:${port}`);
      console.log(`> Socket.IO server initialized on path: /api/socket`);
    });
});

import { Server, Socket } from 'socket.io';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { cookies } from 'next/headers';

// Define the custom socket interface
interface CustomSocket extends Socket {
  userId?: string;
}

export interface WebSocketMessage {
  type: string;
  data: any;
  timestamp: number;
  userId?: string;
  roomId?: string;
}

export interface AgentStatus {
  id: string;
  name: string;
  status: 'idle' | 'processing' | 'completed' | 'error';
  progress: number;
  currentTask: string;
  lastUpdate: number;
}

export interface ProjectUpdate {
  id: string;
  name: string;
  status: string;
  progress: number;
  lastUpdate: number;
  agentUpdates: AgentStatus[];
}

class WebSocketServer {
  private io: Server | null = null;
  private agentStatuses = new Map<string, AgentStatus>();
  private projectUpdates = new Map<string, ProjectUpdate>();
  private userSessions = new Map<string, string>();

  initialize(server: any) {
    this.io = new Server(server, {
      cors: {
        origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
        methods: ['GET', 'POST'],
        credentials: true
      }
    });

    this.io.on('connection', async (socket: CustomSocket) => {
      console.log('WebSocket connection established:', socket.id);

      // Authentication middleware
      socket.use(async (_packet, next) => {
        try {
          const session = await this.validateSession(socket.request);
          if (session?.user?.id) {
            socket.userId = session.user.id;
            this.userSessions.set(socket.id, session.user.id);
            next();
          } else {
            next(new Error('Unauthorized'));
          }
        } catch (error) {
          next(new Error('Authentication failed'));
        }
      });

      // Join user-specific room
      socket.on('join-room', (roomId: string) => {
        socket.join(roomId);
        console.log(`User ${socket.userId || 'unknown'} joined room ${roomId}`);
      });

      // Handle agent status updates
      socket.on('agent-status-update', (update: AgentStatus) => {
        this.handleAgentStatusUpdate(update);
      });

      // Handle project updates
      socket.on('project-update', (update: ProjectUpdate) => {
        this.handleProjectUpdate(update);
      });

      // Handle task updates
      socket.on('task-update', (taskData: any) => {
        this.handleTaskUpdate(taskData);
      });

      // Handle disconnection
      socket.on('disconnect', () => {
        console.log('WebSocket disconnected:', socket.id);
        this.userSessions.delete(socket.id);
      });

      // Send initial state to new connection
      this.sendInitialState(socket);
    });

    // Start heartbeat
    this.startHeartbeat();
  }

  private async validateSession(request: any): Promise<any> {
    try {
      // For App Router, getServerSession only needs authOptions
      // We need to extract session info from cookies in the socket request

      // Extract session token from request headers
      const cookieHeader = request.headers?.cookie || '';
      const sessionTokenMatch = cookieHeader.match(/next-auth\.session-token=([^;]+)/);

      if (!sessionTokenMatch && process.env.NODE_ENV === 'development') {
        // Return mock user for development
        return { user: { id: 'mock-user-id' } };
      }

      // App Router version - using only authOptions
      const session = await getServerSession(authOptions);
      return session;
    } catch (error) {
      console.error('NextAuth session validation error:', error);
      // Fallback to mock session in development
      if (process.env.NODE_ENV === 'development') {
        return { user: { id: 'mock-user-id' } };
      }
      return null;
    }
  }

  private handleAgentStatusUpdate(update: AgentStatus) {
    update.lastUpdate = Date.now();
    this.agentStatuses.set(update.id, update);

    // Broadcast to all connected clients
    this.io?.emit('agent-status-updated', update);

    // Also broadcast to specific rooms if needed
    this.io?.to('dashboard').emit('agent-status-updated', update);
  }

  private handleProjectUpdate(update: ProjectUpdate) {
    update.lastUpdate = Date.now();
    this.projectUpdates.set(update.id, update);

    // Broadcast project update
    this.io?.emit('project-updated', update);
    this.io?.to('dashboard').emit('project-updated', update);
  }

  private handleTaskUpdate(taskData: any) {
    const message: WebSocketMessage = {
      type: 'task-update',
      data: taskData,
      timestamp: Date.now()
    };

    // Broadcast task update
    this.io?.emit('task-updated', message);
    this.io?.to('dashboard').emit('task-updated', message);
  }

  private sendInitialState(socket: CustomSocket) {
    // Send current agent statuses
    const agentStatusArray = Array.from(this.agentStatuses.values());
    socket.emit('initial-agent-status', agentStatusArray);

    // Send current project updates
    const projectUpdateArray = Array.from(this.projectUpdates.values());
    socket.emit('initial-project-status', projectUpdateArray);
  }

  private startHeartbeat() {
    setInterval(() => {
      if (this.io) {
        this.io.emit('heartbeat', { timestamp: Date.now() });
      }
    }, 30000); // Every 30 seconds
  }

  // Public methods for external usage
  broadcastAgentUpdate(update: AgentStatus) {
    this.handleAgentStatusUpdate(update);
  }

  broadcastProjectUpdate(update: ProjectUpdate) {
    this.handleProjectUpdate(update);
  }

  broadcastTaskUpdate(taskData: any) {
    this.handleTaskUpdate(taskData);
  }

  getConnectedUsers(): string[] {
    return Array.from(this.userSessions.values());
  }

  getAgentStatuses(): AgentStatus[] {
    return Array.from(this.agentStatuses.values());
  }

  getProjectUpdates(): ProjectUpdate[] {
    return Array.from(this.projectUpdates.values());
  }
}

export const webSocketServer = new WebSocketServer();
export default webSocketServer;
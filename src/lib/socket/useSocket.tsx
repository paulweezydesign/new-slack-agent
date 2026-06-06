'use client';

import { useEffect, useRef, useState, useCallback, createContext, useContext } from 'react';
import { io, Socket } from 'socket.io-client';
import { useSession } from 'next-auth/react';

export interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
  lastConnectedAt: Date | null;
  reconnectAttempts: number;
  connectionQuality: 'excellent' | 'good' | 'poor' | 'offline';
  latency: number;
  connect: () => void;
  disconnect: () => void;
  emit: (event: string, data?: any) => void;
  on: (event: string, callback: (data: any) => void) => () => void;
  off: (event: string, callback?: (data: any) => void) => void;
}

const SocketContext = createContext<SocketContextType | null>(null);

export interface SocketProviderOptions {
  autoConnect?: boolean;
  reconnection?: boolean;
  reconnectionAttempts?: number;
  reconnectionDelay?: number;
  reconnectionDelayMax?: number;
  timeout?: number;
}

interface SocketProviderProps {
  children: React.ReactNode;
  options?: SocketProviderOptions;
}

export function SocketProvider({ children, options = {} }: SocketProviderProps) {
  const { data: session } = useSession();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastConnectedAt, setLastConnectedAt] = useState<Date | null>(null);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const [connectionQuality, setConnectionQuality] = useState<'excellent' | 'good' | 'poor' | 'offline'>('offline');
  const [latency, setLatency] = useState<number>(0);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const maxReconnectAttempts = options.reconnectionAttempts || 5;
  const reconnectDelay = options.reconnectionDelay || 1000;
  const isManualDisconnect = useRef(false);
  const heartbeatInterval = useRef<NodeJS.Timeout | null>(null);

  const startHeartbeat = useCallback((socketInstance: Socket) => {
    // Clear existing heartbeat
    if (heartbeatInterval.current) {
      clearInterval(heartbeatInterval.current);
    }

    heartbeatInterval.current = setInterval(() => {
      if (socketInstance.connected) {
        const pingStart = Date.now();

        socketInstance.emit('ping', pingStart, (response: number) => {
          const pingEnd = Date.now();
          const currentLatency = pingEnd - pingStart;
          setLatency(currentLatency);

          // Update connection quality based on latency
          if (currentLatency < 100) {
            setConnectionQuality('excellent');
          } else if (currentLatency < 300) {
            setConnectionQuality('good');
          } else if (currentLatency < 1000) {
            setConnectionQuality('poor');
          } else {
            setConnectionQuality('offline');
          }
        });
      }
    }, 5000); // Ping every 5 seconds
  }, []);

  const stopHeartbeat = useCallback(() => {
    if (heartbeatInterval.current) {
      clearInterval(heartbeatInterval.current);
      heartbeatInterval.current = null;
    }
  }, []);

  const connect = useCallback(() => {
    if (!session?.user || isConnecting || socket?.connected) {
      return;
    }

    setIsConnecting(true);
    setError(null);

    const socketUrl = process.env.NEXT_PUBLIC_WS_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const socketOptions = {
      path: '/api/socket',
      withCredentials: true,
      reconnection: options.reconnection !== false,
      reconnectionAttempts: maxReconnectAttempts,
      reconnectionDelay: reconnectDelay,
      reconnectionDelayMax: options.reconnectionDelayMax || 5000,
      timeout: options.timeout || 20000,
      transports: ['websocket', 'polling']
    };

    const newSocket = io(socketUrl, socketOptions);

    newSocket.on('connect', () => {
      console.log('Socket connected successfully');
      setIsConnected(true);
      setIsConnecting(false);
      setError(null);
      setLastConnectedAt(new Date());
      setReconnectAttempts(0);
      setConnectionQuality('excellent');
      isManualDisconnect.current = false;

      // Start heartbeat monitoring
      startHeartbeat(newSocket);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      setIsConnected(false);
      setIsConnecting(false);
      setConnectionQuality('offline');
      stopHeartbeat();

      if (!isManualDisconnect.current && reason === 'io server disconnect') {
        setError('Disconnected by server');
      } else if (!isManualDisconnect.current && reason === 'transport close') {
        setError('Connection lost');
      } else if (!isManualDisconnect.current && reason === 'ping timeout') {
        setError('Connection timeout - attempting to reconnect');
      }
    });

    newSocket.on('connect_error', (err) => {
      console.error('Socket connection error:', err);
      setIsConnecting(false);
      setError(err.message || 'Connection failed');

      if (!isManualDisconnect.current && reconnectAttempts < maxReconnectAttempts) {
        const delay = Math.min(reconnectDelay * Math.pow(2, reconnectAttempts), 10000);
        setReconnectAttempts(prev => prev + 1);

        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
        }

        reconnectTimeoutRef.current = setTimeout(() => {
          console.log(`Attempting reconnection (${reconnectAttempts + 1}/${maxReconnectAttempts})`);
          connect();
        }, delay);
      }
    });

    newSocket.on('reconnect', (attemptNumber) => {
      console.log(`Socket reconnected after ${attemptNumber} attempts`);
      setReconnectAttempts(0);
      setError(null);
    });

    newSocket.on('reconnect_error', (err) => {
      console.error('Socket reconnection error:', err);
      setError('Reconnection failed');
    });

    newSocket.on('reconnect_failed', () => {
      console.error('Socket reconnection failed after maximum attempts');
      setError('Unable to reconnect after multiple attempts');
      setIsConnecting(false);
    });

    // Handle authentication errors
    newSocket.on('connect_error', (err) => {
      if (err.message.includes('Authentication')) {
        setError('Authentication failed. Please refresh the page.');
      }
    });

    setSocket(newSocket);
  }, [session, isConnecting, socket, options, maxReconnectAttempts, reconnectDelay, reconnectAttempts]);

  const disconnect = useCallback(() => {
    if (socket) {
      isManualDisconnect.current = true;
      socket.disconnect();
      setSocket(null);
      setIsConnected(false);
      setIsConnecting(false);
      setError(null);
      setReconnectAttempts(0);
      setConnectionQuality('offline');
      setLatency(0);

      stopHeartbeat();

      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }

      if (pingTimeoutRef.current) {
        clearTimeout(pingTimeoutRef.current);
        pingTimeoutRef.current = null;
      }
    }
  }, [socket, stopHeartbeat]);

  const emit = useCallback((event: string, data?: any) => {
    if (socket?.connected) {
      socket.emit(event, data);
    } else {
      console.warn(`Cannot emit event "${event}": socket not connected`);
    }
  }, [socket]);

  const on = useCallback((event: string, callback: (data: any) => void): (() => void) => {
    if (socket) {
      socket.on(event, callback);
      return () => socket.off(event, callback);
    }
    return () => { };
  }, [socket]);

  const off = useCallback((event: string, callback?: (data: any) => void) => {
    if (socket) {
      if (callback) {
        socket.off(event, callback);
      } else {
        socket.off(event);
      }
    }
  }, [socket]);

  // Auto-connect when session is available
  useEffect(() => {
    if (session?.user && options.autoConnect !== false && !socket && !isConnecting) {
      connect();
    }

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [session, options.autoConnect, socket, isConnecting, connect]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (socket) {
        socket.disconnect();
      }
      stopHeartbeat();
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (pingTimeoutRef.current) {
        clearTimeout(pingTimeoutRef.current);
      }
    };
  }, [socket, stopHeartbeat]);

  const contextValue: SocketContextType = {
    socket,
    isConnected,
    isConnecting,
    error,
    lastConnectedAt,
    reconnectAttempts,
    connectionQuality,
    latency,
    connect,
    disconnect,
    emit,
    on,
    off
  };

  return (
    <SocketContext.Provider value={contextValue}>
      {children}
    </SocketContext.Provider>
  );
}

// Safe default when no SocketProvider is present (e.g. unauthenticated pages)
const SOCKET_OFFLINE_DEFAULT: SocketContextType = {
  socket: null,
  isConnected: false,
  isConnecting: false,
  error: null,
  lastConnectedAt: null,
  reconnectAttempts: 0,
  connectionQuality: 'offline',
  latency: 0,
  connect: () => {},
  disconnect: () => {},
  emit: () => {},
  on: () => () => {},
  off: () => {},
};

export function useSocket(): SocketContextType {
  const context = useContext(SocketContext);
  // Return safe default instead of throwing — allows components to render
  // outside SocketProvider (e.g. when user is not authenticated)
  return context ?? SOCKET_OFFLINE_DEFAULT;
}

// Specialized hooks for common use cases
export function useSocketEvent(event: string, callback: (data: any) => void, dependencies: any[] = []) {
  const { on } = useSocket();

  useEffect(() => {
    const unsubscribe = on(event, callback);
    return unsubscribe;
  }, [event, on, ...dependencies]);
}

export function useSocketEmit() {
  const { emit, isConnected } = useSocket();

  return useCallback((event: string, data?: any) => {
    if (isConnected) {
      emit(event, data);
    } else {
      console.warn(`Cannot emit "${event}": socket not connected`);
    }
  }, [emit, isConnected]);
}

// Chat-specific hooks
export function useChatSocket() {
  const { emit, on, isConnected } = useSocket();

  const sendMessage = useCallback((data: {
    conversationId: string;
    content: string;
    messageType?: 'text' | 'image' | 'file';
    metadata?: Record<string, any>;
    participants?: string[];
  }) => {
    if (isConnected) {
      emit('chat:send_message', data);
    }
  }, [emit, isConnected]);

  const joinConversation = useCallback((conversationId: string) => {
    if (isConnected) {
      emit('chat:join_conversation', { conversationId });
    }
  }, [emit, isConnected]);

  const leaveConversation = useCallback((conversationId: string) => {
    if (isConnected) {
      emit('chat:leave_conversation', { conversationId });
    }
  }, [emit, isConnected]);

  const startTyping = useCallback((conversationId: string) => {
    if (isConnected) {
      emit('chat:typing_start', { conversationId });
    }
  }, [emit, isConnected]);

  const stopTyping = useCallback((conversationId: string) => {
    if (isConnected) {
      emit('chat:typing_stop', { conversationId });
    }
  }, [emit, isConnected]);

  return {
    sendMessage,
    joinConversation,
    leaveConversation,
    startTyping,
    stopTyping,
    isConnected
  };
}

// Dashboard-specific hooks
export function useDashboardSocket() {
  const { emit, isConnected } = useSocket();

  const subscribeToUpdates = useCallback(() => {
    if (isConnected) {
      emit('dashboard:subscribe_updates');
    }
  }, [emit, isConnected]);

  const unsubscribeFromUpdates = useCallback(() => {
    if (isConnected) {
      emit('dashboard:unsubscribe_updates');
    }
  }, [emit, isConnected]);

  const updateProject = useCallback((projectData: any) => {
    if (isConnected) {
      emit('project:update', projectData);
    }
  }, [emit, isConnected]);

  const updateTask = useCallback((taskData: any) => {
    if (isConnected) {
      emit('task:update', taskData);
    }
  }, [emit, isConnected]);

  const updateAgentStatus = useCallback((agentData: any) => {
    if (isConnected) {
      emit('agent:status_update', agentData);
    }
  }, [emit, isConnected]);

  return {
    subscribeToUpdates,
    unsubscribeFromUpdates,
    updateProject,
    updateTask,
    updateAgentStatus,
    isConnected
  };
}

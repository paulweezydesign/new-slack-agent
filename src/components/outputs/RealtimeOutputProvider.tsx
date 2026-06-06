'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useSession } from 'next-auth/react';
import { io, Socket } from 'socket.io-client';
import { AgentOutput } from './OutputGallery';

interface RealtimeOutputContextType {
  outputs: AgentOutput[];
  newOutputCount: number;
  isConnected: boolean;
  markAsRead: () => void;
  refreshOutputs: () => void;
}

const RealtimeOutputContext = createContext<RealtimeOutputContextType | null>(null);

export const useRealtimeOutputs = () => {
  const context = useContext(RealtimeOutputContext);
  if (!context) {
    throw new Error('useRealtimeOutputs must be used within a RealtimeOutputProvider');
  }
  return context;
};

interface RealtimeOutputProviderProps {
  children: ReactNode;
}

export const RealtimeOutputProvider = ({ children }: RealtimeOutputProviderProps) => {
  const { data: session } = useSession();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [outputs, setOutputs] = useState<AgentOutput[]>([]);
  const [newOutputCount, setNewOutputCount] = useState(0);
  const [isConnected, setIsConnected] = useState(false);
  const [lastReadTime, setLastReadTime] = useState<Date>(new Date());

  useEffect(() => {
    if (!session?.user) return;

    // Initialize socket connection
    const socketInstance = io(process.env.NEXT_PUBLIC_SOCKET_URL || '', {
      auth: {
        userId: session.user.id,
        tenantId: session.user.tenantId
      }
    });

    socketInstance.on('connect', () => {
      console.log('Connected to realtime output updates');
      setIsConnected(true);
      
      // Join tenant-specific room for output updates
      socketInstance.emit('join-tenant-room', session.user.tenantId);
    });

    socketInstance.on('disconnect', () => {
      console.log('Disconnected from realtime output updates');
      setIsConnected(false);
    });

    // Listen for new output events
    socketInstance.on('output-created', (output: AgentOutput) => {
      console.log('New output received:', output);
      setOutputs(prev => [output, ...prev]);
      
      // Increment new output count if created after last read time
      if (new Date(output.createdAt) > lastReadTime) {
        setNewOutputCount(prev => prev + 1);
      }
      
      // Show notification
      showOutputNotification(output, 'created');
    });

    // Listen for output updates
    socketInstance.on('output-updated', (updatedOutput: AgentOutput) => {
      console.log('Output updated:', updatedOutput);
      setOutputs(prev => prev.map(output => 
        output.outputId === updatedOutput.outputId ? updatedOutput : output
      ));
      
      // Show notification for status changes
      showOutputNotification(updatedOutput, 'updated');
    });

    // Listen for output deletions
    socketInstance.on('output-deleted', (deletedOutputId: string) => {
      console.log('Output deleted:', deletedOutputId);
      setOutputs(prev => prev.filter(output => output.outputId !== deletedOutputId));
    });

    // Listen for agent commission completions
    socketInstance.on('commission-completed', (data: { commissionId: string, output: AgentOutput }) => {
      console.log('Commission completed:', data);
      setOutputs(prev => [data.output, ...prev]);
      
      // Increment new output count
      setNewOutputCount(prev => prev + 1);
      
      // Show completion notification
      showCommissionNotification(data.output, data.commissionId);
    });

    setSocket(socketInstance);

    // Initial load of outputs
    refreshOutputs();

    return () => {
      socketInstance.disconnect();
    };
  }, [session]);

  const refreshOutputs = async () => {
    try {
      const response = await fetch('/api/outputs');
      if (response.ok) {
        const data = await response.json();
        setOutputs(data.outputs || []);
      }
    } catch (error) {
      console.error('Failed to refresh outputs:', error);
    }
  };

  const markAsRead = () => {
    setNewOutputCount(0);
    setLastReadTime(new Date());
  };

  const showOutputNotification = (output: AgentOutput, action: 'created' | 'updated') => {
    if ('Notification' in window && Notification.permission === 'granted') {
      const title = action === 'created' 
        ? `New Output: ${output.title}`
        : `Output Updated: ${output.title}`;
      
      const body = `${output.agentName} has ${action === 'created' ? 'created' : 'updated'} "${output.title}"`;
      
      new Notification(title, {
        body,
        icon: '/icons/agent-icon.png',
        tag: `output-${output.outputId}`,
        requireInteraction: false
      });
    }
  };

  const showCommissionNotification = (output: AgentOutput, commissionId: string) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Commission Completed!', {
        body: `Your commissioned work "${output.title}" has been completed by ${output.agentName}`,
        icon: '/icons/commission-complete.png',
        tag: `commission-${commissionId}`,
        requireInteraction: true
      });
    }
  };

  // Request notification permission on mount
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  return (
    <RealtimeOutputContext.Provider value={{
      outputs,
      newOutputCount,
      isConnected,
      markAsRead,
      refreshOutputs
    }}>
      {children}
    </RealtimeOutputContext.Provider>
  );
};
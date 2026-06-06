'use client';

import { SocketProvider } from '@/lib/socket/useSocket';
import { useSession } from 'next-auth/react';

interface RealtimeProviderProps {
  children: React.ReactNode;
}

export function RealtimeProvider({ children }: RealtimeProviderProps) {
  const { data: session } = useSession();

  // Only provide Socket.IO when user is authenticated
  if (!session) {
    return <>{children}</>;
  }

  return (
    <SocketProvider options={{ autoConnect: true }}>
      {children}
    </SocketProvider>
  );
}
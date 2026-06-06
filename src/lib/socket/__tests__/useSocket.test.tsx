import React from 'react';
import { render, waitFor, cleanup, act } from '@testing-library/react';
import { io } from 'socket.io-client';
import { useSession } from 'next-auth/react';
import { SocketProvider, useSocket } from '@/lib/socket/useSocket';

jest.mock('socket.io-client', () => ({
  io: jest.fn(),
}));

jest.mock('next-auth/react', () => ({
  useSession: jest.fn(),
}));

type MockSocket = {
  connected: boolean;
  on: jest.Mock;
  off: jest.Mock;
  emit: jest.Mock;
  disconnect: jest.Mock;
};

function SocketProbe() {
  const { isConnected, isConnecting, error } = useSocket();

  return (
    <div>
      <span data-testid="connected">{String(isConnected)}</span>
      <span data-testid="connecting">{String(isConnecting)}</span>
      <span data-testid="error">{error ?? ''}</span>
    </div>
  );
}

describe('SocketProvider', () => {
  const mockedIo = io as jest.MockedFunction<typeof io>;
  const mockedUseSession = useSession as jest.Mock;
  let socket: MockSocket;
  let handlers: Record<string, (...args: any[]) => void>;

  beforeEach(() => {
    handlers = {};
    socket = {
      connected: false,
      on: jest.fn((event: string, callback: (...args: any[]) => void) => {
        handlers[event] = callback;
        return socket;
      }),
      off: jest.fn(),
      emit: jest.fn(),
      disconnect: jest.fn(),
    };

    mockedIo.mockReturnValue(socket as any);
    mockedUseSession.mockReturnValue({
      data: {
        user: {
          id: 'user_123',
          email: 'test@example.com',
          role: 'admin',
          tenantId: 'tenant_123',
          isEmailVerified: true,
        },
      },
      status: 'authenticated',
    });
  });

  afterEach(() => {
    cleanup();
    jest.clearAllMocks();
  });

  test('connects with session cookies instead of a custom auth token', async () => {
    render(
      <SocketProvider>
        <SocketProbe />
      </SocketProvider>
    );

    await waitFor(() => expect(mockedIo).toHaveBeenCalledTimes(1));

    expect(mockedIo).toHaveBeenCalledWith(
      'http://localhost:3000',
      expect.objectContaining({
        path: '/api/socket',
        withCredentials: true,
      })
    );

    const options = mockedIo.mock.calls[0]?.[1];
    expect(options).toBeDefined();
    expect(options).not.toHaveProperty('auth');
  });

  test('does not connect when there is no authenticated session', async () => {
    mockedUseSession.mockReturnValue({
      data: null,
      status: 'unauthenticated',
    });

    render(
      <SocketProvider>
        <SocketProbe />
      </SocketProvider>
    );

    await waitFor(() => {
      expect(mockedIo).not.toHaveBeenCalled();
    });
  });

  test('updates connection state when the socket connects', async () => {
    const { getByTestId } = render(
      <SocketProvider>
        <SocketProbe />
      </SocketProvider>
    );

    await waitFor(() => expect(mockedIo).toHaveBeenCalledTimes(1));

    socket.connected = true;

    await act(async () => {
      handlers.connect?.();
    });

    await waitFor(() => {
      expect(getByTestId('connected')).toHaveTextContent('true');
      expect(getByTestId('connecting')).toHaveTextContent('false');
    });
  });
});

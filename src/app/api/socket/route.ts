import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const socketServer = (globalThis as typeof globalThis & {
      io?: { engine?: { clientsCount?: number } };
    }).io;

    return NextResponse.json({
      message: 'Socket.IO is hosted by the custom Next.js server in server.js',
      path: '/api/socket',
      running: Boolean(socketServer),
      connectedClients: socketServer?.engine?.clientsCount ?? 0,
      method: request.method
    });
  } catch (error) {
    console.error('WebSocket API error:', error);
    return NextResponse.json({ error: 'Failed to get WebSocket status' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  void request;

  return NextResponse.json(
    {
      error: 'Broadcasting through this route is no longer supported',
      message: 'Use the authenticated Socket.IO connection managed by server.js instead.'
    },
    { status: 410 }
  );
}

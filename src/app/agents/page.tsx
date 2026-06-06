'use client';

import dynamic from 'next/dynamic';

const AgentsClient = dynamic(() => import('./client'), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen items-center justify-center bg-[#191919]">
      <p className="text-zinc-400 animate-pulse">Loading agents…</p>
    </div>
  ),
});

export default function AgentsPage() {
  return <AgentsClient />;
}

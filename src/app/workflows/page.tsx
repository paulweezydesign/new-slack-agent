'use client';

import dynamic from 'next/dynamic';

const WorkflowsClient = dynamic(() => import('./client'), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen items-center justify-center bg-[#191919]">
      <p className="text-zinc-400 animate-pulse">Loading workflows…</p>
    </div>
  ),
});

export default function WorkflowsPage() {
  return <WorkflowsClient />;
}

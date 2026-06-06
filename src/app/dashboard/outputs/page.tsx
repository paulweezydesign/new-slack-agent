'use client';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { OutputGallery } from '@/components/outputs/OutputGallery';

export default function OutputsPage() {
  return (
    <ProtectedRoute>
      <section className="space-y-6">
        <div className="rounded-3xl border border-white/10 bg-zinc-900/80 p-6 shadow-2xl shadow-black/20">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-zinc-100">Agent Outputs</h1>
            <p className="mt-2 text-sm text-zinc-400">
              Browse and manage all agent-generated content from a single workspace.
            </p>
          </div>
          <OutputGallery />
        </div>
      </section>
    </ProtectedRoute>
  );
}

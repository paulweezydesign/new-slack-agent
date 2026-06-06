'use client';

import { ClientPortal } from '@/components/client/ClientPortal';
import { ClientRoute } from '@/components/auth/ProtectedRoute';

export default function ClientPage() {
  return (
    <ClientRoute>
      <div className="min-h-screen bg-[#191919]">
        <ClientPortal />
      </div>
    </ClientRoute>
  );
}

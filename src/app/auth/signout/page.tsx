'use client';

import { useEffect } from 'react';
import { signOut } from 'next-auth/react';
import { Loader2 } from 'lucide-react';

/**
 * Signout route — immediately triggers signOut and redirects.
 */
export default function SignOutRoute() {
  useEffect(() => {
    signOut({ callbackUrl: '/auth/signin' });
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0D0D0D]">
      <div className="flex flex-col items-center gap-4">
        <Loader2 size={32} className="animate-spin text-[#FF1493]" />
        <p className="text-sm text-zinc-500">Signing out…</p>
      </div>
    </div>
  );
}

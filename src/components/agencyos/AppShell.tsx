'use client';

import Sidebar from '@/components/agencyos/Sidebar';

/**
 * AppShell — AgencyOS layout wrapper
 * Provides the sidebar + main content area shell for all app pages.
 * Import this in any page that needs the standard AgencyOS layout.
 * 
 * TODO: Migrate to a Next.js route group layout (app/(agencyos)/layout.tsx)
 * once old dashboard/ and client/ directories are cleaned up.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-background overflow-hidden selection:bg-primary selection:text-white">
      <Sidebar />
      <main className="flex-1 h-full overflow-hidden bg-background relative">
        {/* Subtle grid texture — matches original AgencyOS design */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.02]"
          style={{
            backgroundImage:
              'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        <div className="relative h-full z-10 overflow-y-auto">{children}</div>
      </main>
    </div>
  );
}

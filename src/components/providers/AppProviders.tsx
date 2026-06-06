'use client';

import { RealtimeProvider } from '@/components/providers/RealtimeProvider';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { AuthProvider } from '@/lib/auth/AuthProvider';
import { AuthContextProvider } from '@/lib/auth/AuthContext';

/**
 * AppProviders — Root provider stack
 *
 * Wraps next-auth SessionProvider with the enhanced AuthContext
 * that adds RBAC permission checks to every component.
 */
export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AuthContextProvider>
          <RealtimeProvider>{children}</RealtimeProvider>
        </AuthContextProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

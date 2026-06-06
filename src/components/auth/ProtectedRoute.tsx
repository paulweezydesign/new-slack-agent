'use client';

/**
 * ProtectedRoute — Enhanced route protection with RBAC
 *
 * Drop-in replacement for the original ProtectedRoute that now
 * uses the full AgencyRole system (11 roles) and permission checks
 * powered by @paulweezydesign/add-auth concepts.
 */

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/AuthContext';
import type { AgencyRole } from '@/lib/auth/roles';
import type { Permission } from '@/lib/auth/permissions';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: ReactNode;
  /** Allowed roles (backwards-compatible with old 3-role system) */
  requiredRoles?: AgencyRole[];
  /** Permission-based check (preferred over role check) */
  requiredPermissions?: Permission[];
  requireEmailVerification?: boolean;
  redirectTo?: string;
}

export function ProtectedRoute({
  children,
  requiredRoles = [],
  requiredPermissions = [],
  requireEmailVerification = false,
  redirectTo = '/auth/signin',
}: ProtectedRouteProps) {
  const { user, isLoading, isAuthenticated, hasRole, hasPermission } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      router.push(redirectTo);
      return;
    }

    if (requiredRoles.length > 0 && !hasRole(requiredRoles)) {
      router.push('/dashboard');
      return;
    }

    if (requiredPermissions.length > 0 && !hasPermission(requiredPermissions)) {
      router.push('/dashboard');
      return;
    }

    if (requireEmailVerification && user && !user.isEmailVerified) {
      router.push('/auth/verify-email');
    }
  }, [isLoading, isAuthenticated, user, requiredRoles, requiredPermissions, requireEmailVerification, hasRole, hasPermission, redirectTo, router]);

  if (isLoading) {
    return (
      <div
        className="flex min-h-screen items-center justify-center bg-background"
        role="status"
        aria-live="polite"
      >
        <div className="flex flex-col items-center gap-4">
          <Loader2
            size={32}
            className="animate-spin text-[#FF1493] motion-reduce:animate-none"
            aria-hidden="true"
          />
          <p className="text-sm text-zinc-500">Loading…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;
  if (requiredRoles.length > 0 && !hasRole(requiredRoles)) return null;
  if (requiredPermissions.length > 0 && !hasPermission(requiredPermissions)) return null;
  if (requireEmailVerification && user && !user.isEmailVerified) return null;

  return <>{children}</>;
}

// ── Convenience wrappers ────────────────────────────────────

export function AdminRoute({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute requiredRoles={['admin', 'owner']}>
      {children}
    </ProtectedRoute>
  );
}

export function ManagerRoute({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute requiredRoles={['owner', 'admin', 'manager']}>
      {children}
    </ProtectedRoute>
  );
}

export function ClientRoute({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute requiredRoles={['client']}>
      {children}
    </ProtectedRoute>
  );
}

export function AgentRoute({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute requiredRoles={['agent']}>
      {children}
    </ProtectedRoute>
  );
}

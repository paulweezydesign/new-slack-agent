'use client';

/**
 * RoleGuard — Declarative route/component protection
 *
 * Wraps any subtree and hides it (or redirects) when the user
 * doesn't meet the required role / permission / level.
 *
 * Usage:
 *   <RoleGuard permissions={[PERMISSIONS.DASHBOARD_VIEW]}>
 *     <Dashboard />
 *   </RoleGuard>
 *
 *   <RoleGuard roles={['owner', 'admin']} redirectTo="/dashboard">
 *     <AdminPanel />
 *   </RoleGuard>
 */

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/AuthContext';
import type { AgencyRole } from '@/lib/auth/roles';
import type { Permission } from '@/lib/auth/permissions';
import { Loader2, ShieldAlert } from 'lucide-react';

interface RoleGuardProps {
  children: ReactNode;
  /** Allowed roles (any match) */
  roles?: AgencyRole[];
  /** Required permissions (any match, unless requireAll is true) */
  permissions?: Permission[];
  /** If true, user must have ALL listed permissions */
  requireAll?: boolean;
  /** Minimum role level */
  minLevel?: number;
  /** Redirect when denied (if not set, shows inline message) */
  redirectTo?: string;
  /** Custom fallback component */
  fallback?: ReactNode;
  /** Whether to require email verification */
  requireVerified?: boolean;
}

export default function RoleGuard({
  children,
  roles,
  permissions,
  requireAll = false,
  minLevel,
  redirectTo,
  fallback,
  requireVerified = false,
}: RoleGuardProps) {
  const { user, isLoading, isAuthenticated, hasRole, hasPermission, hasAllPermissions, meetsRoleLevel } = useAuth();
  const router = useRouter();

  // Determine access
  const accessGranted = (() => {
    if (!isAuthenticated || !user) return false;
    if (requireVerified && !user.isEmailVerified) return false;
    if (roles && !hasRole(roles)) return false;
    if (permissions) {
      if (requireAll && !hasAllPermissions(permissions)) return false;
      if (!requireAll && !hasPermission(permissions)) return false;
    }
    if (minLevel !== undefined && !meetsRoleLevel(minLevel)) return false;
    return true;
  })();

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.push('/auth/signin');
      return;
    }
    if (!accessGranted && redirectTo) {
      router.push(redirectTo);
    }
  }, [isLoading, isAuthenticated, accessGranted, redirectTo, router]);

  // Loading state
  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 size={32} className="animate-spin text-zinc-500" />
      </div>
    );
  }

  // Not authenticated — will redirect
  if (!isAuthenticated) return null;

  // Access denied
  if (!accessGranted) {
    if (redirectTo) return null; // will redirect via useEffect
    if (fallback) return <>{fallback}</>;

    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500/10">
          <ShieldAlert size={32} className="text-red-400" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-white">Access Denied</h3>
          <p className="mt-1 text-sm text-zinc-400">
            Your role ({user?.roleLabel}) doesn&apos;t have permission to view this page.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

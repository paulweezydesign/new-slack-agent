'use client';

/**
 * AuthContext — Enhanced authentication context
 *
 * Bridges next-auth session data with the add-auth RBAC permission
 * model. Provides role/permission checks to any component via
 * the useAuth() hook.
 */

import {
  createContext,
  useContext,
  useMemo,
  useCallback,
  type ReactNode,
} from 'react';
import { useSession, signOut } from 'next-auth/react';
import { ROLES, type AgencyRole, mapLegacyRole } from './roles';
import type { Permission } from './permissions';

// ── Context value shape ─────────────────────────────────────
export interface AuthContextValue {
  /** Current user (null when not authenticated) */
  user: AuthUser | null;
  /** Auth status: loading / authenticated / unauthenticated */
  status: 'loading' | 'authenticated' | 'unauthenticated';
  /** True while session is still loading */
  isLoading: boolean;
  /** True when a valid session exists */
  isAuthenticated: boolean;
  /** Check if user has a specific role */
  hasRole: (role: AgencyRole | AgencyRole[]) => boolean;
  /** Check if user has a specific permission */
  hasPermission: (permission: Permission | Permission[]) => boolean;
  /** Check if user has ALL specified permissions */
  hasAllPermissions: (permissions: Permission[]) => boolean;
  /** Check if user's role level meets the minimum */
  meetsRoleLevel: (minLevel: number) => boolean;
  /** Sign the user out */
  logout: () => Promise<void>;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: AgencyRole;
  roleLabel: string;
  roleLevel: number;
  permissions: Permission[];
  tenantId?: string;
  isEmailVerified: boolean;
  image?: string | null;
}

// ── Context + Provider ──────────────────────────────────────
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthContextProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();

  // Derive the enhanced user object from the session
  const user: AuthUser | null = useMemo(() => {
    if (!session?.user) return null;

    const sessionUser = session.user as Record<string, unknown>;
    const legacyRole = (sessionUser.role as string) ?? 'viewer';
    const role: AgencyRole = Object.keys(ROLES).includes(legacyRole)
      ? (legacyRole as AgencyRole)
      : mapLegacyRole(legacyRole as 'admin' | 'client' | 'agent');

    const roleDef = ROLES[role];

    return {
      id: (sessionUser.id as string) ?? (sessionUser.sub as string) ?? '',
      email: (sessionUser.email as string) ?? '',
      name: (sessionUser.name as string) ?? (sessionUser.email as string) ?? '',
      role,
      roleLabel: roleDef.label,
      roleLevel: roleDef.level,
      permissions: roleDef.permissions as Permission[],
      tenantId: sessionUser.tenantId as string | undefined,
      isEmailVerified: Boolean(sessionUser.isEmailVerified),
      image: sessionUser.image as string | null | undefined,
    };
  }, [session]);

  // ── Permission / role helpers ─────────────────────────────
  const hasRole = useCallback(
    (role: AgencyRole | AgencyRole[]) => {
      if (!user) return false;
      const roles = Array.isArray(role) ? role : [role];
      return roles.includes(user.role);
    },
    [user],
  );

  const hasPermission = useCallback(
    (permission: Permission | Permission[]) => {
      if (!user) return false;
      const perms = Array.isArray(permission) ? permission : [permission];
      return perms.some((p) => user.permissions.includes(p));
    },
    [user],
  );

  const hasAllPermissions = useCallback(
    (permissions: Permission[]) => {
      if (!user) return false;
      return permissions.every((p) => user.permissions.includes(p));
    },
    [user],
  );

  const meetsRoleLevel = useCallback(
    (minLevel: number) => {
      if (!user) return false;
      return user.roleLevel >= minLevel;
    },
    [user],
  );

  const logout = useCallback(async () => {
    await signOut({ callbackUrl: '/auth/signin' });
  }, []);

  const value: AuthContextValue = useMemo(
    () => ({
      user,
      status,
      isLoading: status === 'loading',
      isAuthenticated: status === 'authenticated' && !!user,
      hasRole,
      hasPermission,
      hasAllPermissions,
      meetsRoleLevel,
      logout,
    }),
    [user, status, hasRole, hasPermission, hasAllPermissions, meetsRoleLevel, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ── Hook ────────────────────────────────────────────────────
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthContextProvider');
  }
  return ctx;
}

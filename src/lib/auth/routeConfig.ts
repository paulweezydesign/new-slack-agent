/**
 * Route Protection Configuration
 *
 * Centralised map of every route and its access requirements.
 * Used by middleware.ts (server-side redirect) and by the
 * <RouteGuard> component (client-side).
 */

import { PERMISSIONS, type Permission } from './permissions';
import type { AgencyRole } from './roles';

export interface RouteRule {
  /** Glob-style path match (supports trailing *) */
  path: string;
  /** If true, user must be authenticated */
  requireAuth: boolean;
  /** Whitelist of roles (empty = any authenticated role) */
  roles?: AgencyRole[];
  /** Required permissions (any match grants access) */
  permissions?: Permission[];
  /** Minimum role level (0-100) */
  minLevel?: number;
  /** Redirect target when access is denied */
  redirectTo?: string;
}

// ── Public routes (no auth required) ────────────────────────
export const PUBLIC_ROUTES: string[] = [
  '/',
  '/auth/signin',
  '/auth/signup',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/signout',
  '/api/auth/*',
  '/api/health',
];

// ── Protected route rules ───────────────────────────────────
export const ROUTE_RULES: RouteRule[] = [
  // Dashboard — any authenticated user
  {
    path: '/dashboard',
    requireAuth: true,
    permissions: [PERMISSIONS.DASHBOARD_VIEW],
  },

  // Projects
  {
    path: '/projects',
    requireAuth: true,
    permissions: [PERMISSIONS.PROJECT_READ],
  },

  // Clients — managers+ or client-facing roles
  {
    path: '/clients',
    requireAuth: true,
    permissions: [PERMISSIONS.CLIENT_READ],
  },

  // Reports
  {
    path: '/reports',
    requireAuth: true,
    permissions: [PERMISSIONS.REPORT_VIEW],
  },

  // Settings
  {
    path: '/settings',
    requireAuth: true,
    permissions: [PERMISSIONS.SETTINGS_VIEW],
  },

  // Admin area
  {
    path: '/admin/*',
    requireAuth: true,
    roles: ['owner', 'admin'],
    minLevel: 90,
  },

  // API routes (handled by API middleware, not route guard)
  {
    path: '/api/admin/*',
    requireAuth: true,
    roles: ['owner', 'admin'],
  },
  {
    path: '/api/agents/*',
    requireAuth: true,
    permissions: [PERMISSIONS.AGENT_VIEW],
  },
  {
    path: '/api/projects/*',
    requireAuth: true,
    permissions: [PERMISSIONS.PROJECT_READ],
  },
];

// ── Helpers ─────────────────────────────────────────────────

/** Check if a pathname matches a route pattern */
export function matchRoute(pathname: string, pattern: string): boolean {
  if (pattern.endsWith('/*')) {
    return pathname.startsWith(pattern.slice(0, -2));
  }
  return pathname === pattern;
}

/** Check if a path is public */
export function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some((pattern) => matchRoute(pathname, pattern));
}

/** Find the most specific rule for a given path */
export function findRouteRule(pathname: string): RouteRule | undefined {
  // Try exact match first, then prefix matches (longer prefix wins)
  return ROUTE_RULES
    .filter((rule) => matchRoute(pathname, rule.path))
    .sort((a, b) => b.path.length - a.path.length)[0];
}

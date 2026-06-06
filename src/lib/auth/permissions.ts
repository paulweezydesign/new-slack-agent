/**
 * Permission Constants — Ported from @paulweezydesign/add-auth
 * 
 * Granular permissions that map to RBAC roles.
 * Each role is assigned a set of permissions; middleware/guards
 * check these at the route and component level.
 */

// ── Core permission tokens ──────────────────────────────────
export const PERMISSIONS = {
  // Dashboard
  DASHBOARD_VIEW: 'dashboard:view',
  DASHBOARD_ANALYTICS: 'dashboard:analytics',

  // Projects
  PROJECT_CREATE: 'project:create',
  PROJECT_READ: 'project:read',
  PROJECT_UPDATE: 'project:update',
  PROJECT_DELETE: 'project:delete',
  PROJECT_ASSIGN: 'project:assign',
  PROJECT_ARCHIVE: 'project:archive',

  // Clients
  CLIENT_CREATE: 'client:create',
  CLIENT_READ: 'client:read',
  CLIENT_UPDATE: 'client:update',
  CLIENT_DELETE: 'client:delete',
  CLIENT_BILLING: 'client:billing',

  // Agents (AI)
  AGENT_VIEW: 'agent:view',
  AGENT_CONFIGURE: 'agent:configure',
  AGENT_DEPLOY: 'agent:deploy',
  AGENT_MANAGE: 'agent:manage',

  // Reports
  REPORT_VIEW: 'report:view',
  REPORT_CREATE: 'report:create',
  REPORT_EXPORT: 'report:export',

  // Settings
  SETTINGS_VIEW: 'settings:view',
  SETTINGS_GENERAL: 'settings:general',
  SETTINGS_SECURITY: 'settings:security',
  SETTINGS_BILLING: 'settings:billing',
  SETTINGS_TEAM: 'settings:team',
  SETTINGS_INTEGRATIONS: 'settings:integrations',

  // User management
  USER_READ: 'user:read',
  USER_WRITE: 'user:write',
  USER_DELETE: 'user:delete',
  USER_INVITE: 'user:invite',

  // Role management
  ROLE_READ: 'role:read',
  ROLE_WRITE: 'role:write',
  ROLE_ASSIGN: 'role:assign',

  // Audit
  AUDIT_VIEW: 'audit:view',

  // System
  SYSTEM_ADMIN: 'system:admin',
  SYSTEM_MAINTENANCE: 'system:maintenance',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

// ── Permission groups ───────────────────────────────────────
export const PERMISSION_GROUPS = {
  PROJECT_FULL: [
    PERMISSIONS.PROJECT_CREATE,
    PERMISSIONS.PROJECT_READ,
    PERMISSIONS.PROJECT_UPDATE,
    PERMISSIONS.PROJECT_DELETE,
    PERMISSIONS.PROJECT_ASSIGN,
    PERMISSIONS.PROJECT_ARCHIVE,
  ],
  CLIENT_FULL: [
    PERMISSIONS.CLIENT_CREATE,
    PERMISSIONS.CLIENT_READ,
    PERMISSIONS.CLIENT_UPDATE,
    PERMISSIONS.CLIENT_DELETE,
    PERMISSIONS.CLIENT_BILLING,
  ],
  AGENT_FULL: [
    PERMISSIONS.AGENT_VIEW,
    PERMISSIONS.AGENT_CONFIGURE,
    PERMISSIONS.AGENT_DEPLOY,
    PERMISSIONS.AGENT_MANAGE,
  ],
  SETTINGS_FULL: [
    PERMISSIONS.SETTINGS_VIEW,
    PERMISSIONS.SETTINGS_GENERAL,
    PERMISSIONS.SETTINGS_SECURITY,
    PERMISSIONS.SETTINGS_BILLING,
    PERMISSIONS.SETTINGS_TEAM,
    PERMISSIONS.SETTINGS_INTEGRATIONS,
  ],
  REPORTS_FULL: [
    PERMISSIONS.REPORT_VIEW,
    PERMISSIONS.REPORT_CREATE,
    PERMISSIONS.REPORT_EXPORT,
  ],
} as const;

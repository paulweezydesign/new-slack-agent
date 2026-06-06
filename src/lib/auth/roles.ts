/**
 * RBAC Role Definitions — 11 Agency Roles
 *
 * Maps every role to its allowed permissions.
 * Integrates the add-auth permission model with the agency's
 * business-layer role hierarchy.
 */

import { PERMISSIONS, PERMISSION_GROUPS, type Permission } from './permissions';

// ── Role type ───────────────────────────────────────────────
export type AgencyRole =
  | 'owner'
  | 'admin'
  | 'manager'
  | 'developer'
  | 'designer'
  | 'analyst'
  | 'client'
  | 'agent'
  | 'reviewer'
  | 'billing'
  | 'viewer';

// ── Role metadata ───────────────────────────────────────────
export interface RoleDefinition {
  name: AgencyRole;
  label: string;
  description: string;
  permissions: Permission[];
  level: number; // Higher = more access (used for hierarchy checks)
}

// ── All permissions shorthand ───────────────────────────────
const ALL_PERMISSIONS = Object.values(PERMISSIONS);

// ── Role definitions ────────────────────────────────────────
export const ROLES: Record<AgencyRole, RoleDefinition> = {
  owner: {
    name: 'owner',
    label: 'Owner',
    description: 'Agency owner — full unrestricted access to everything',
    level: 100,
    permissions: ALL_PERMISSIONS,
  },

  admin: {
    name: 'admin',
    label: 'Administrator',
    description: 'Full platform administration (users, settings, billing)',
    level: 90,
    permissions: [
      ...PERMISSION_GROUPS.PROJECT_FULL,
      ...PERMISSION_GROUPS.CLIENT_FULL,
      ...PERMISSION_GROUPS.AGENT_FULL,
      ...PERMISSION_GROUPS.SETTINGS_FULL,
      ...PERMISSION_GROUPS.REPORTS_FULL,
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.DASHBOARD_ANALYTICS,
      PERMISSIONS.USER_READ,
      PERMISSIONS.USER_WRITE,
      PERMISSIONS.USER_DELETE,
      PERMISSIONS.USER_INVITE,
      PERMISSIONS.ROLE_READ,
      PERMISSIONS.ROLE_WRITE,
      PERMISSIONS.ROLE_ASSIGN,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.SYSTEM_ADMIN,
    ],
  },

  manager: {
    name: 'manager',
    label: 'Project Manager',
    description: 'Manages projects, assigns tasks, coordinates team',
    level: 70,
    permissions: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.DASHBOARD_ANALYTICS,
      ...PERMISSION_GROUPS.PROJECT_FULL,
      PERMISSIONS.CLIENT_READ,
      PERMISSIONS.CLIENT_UPDATE,
      PERMISSIONS.AGENT_VIEW,
      PERMISSIONS.AGENT_CONFIGURE,
      ...PERMISSION_GROUPS.REPORTS_FULL,
      PERMISSIONS.SETTINGS_VIEW,
      PERMISSIONS.SETTINGS_TEAM,
      PERMISSIONS.USER_READ,
      PERMISSIONS.USER_INVITE,
    ],
  },

  developer: {
    name: 'developer',
    label: 'Developer',
    description: 'Frontend/backend engineer — project work + agent access',
    level: 60,
    permissions: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.PROJECT_UPDATE,
      PERMISSIONS.AGENT_VIEW,
      PERMISSIONS.AGENT_CONFIGURE,
      PERMISSIONS.AGENT_DEPLOY,
      PERMISSIONS.REPORT_VIEW,
      PERMISSIONS.SETTINGS_VIEW,
    ],
  },

  designer: {
    name: 'designer',
    label: 'Designer',
    description: 'Design team member — project access + design reviews',
    level: 60,
    permissions: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.PROJECT_UPDATE,
      PERMISSIONS.CLIENT_READ,
      PERMISSIONS.AGENT_VIEW,
      PERMISSIONS.REPORT_VIEW,
      PERMISSIONS.SETTINGS_VIEW,
    ],
  },

  analyst: {
    name: 'analyst',
    label: 'Analyst',
    description: 'Business/data analyst — reports, analytics, read-only data',
    level: 50,
    permissions: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.DASHBOARD_ANALYTICS,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.CLIENT_READ,
      ...PERMISSION_GROUPS.REPORTS_FULL,
      PERMISSIONS.SETTINGS_VIEW,
    ],
  },

  client: {
    name: 'client',
    label: 'Client',
    description: 'External client — sees own projects + deliverables',
    level: 30,
    permissions: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.REPORT_VIEW,
      PERMISSIONS.SETTINGS_VIEW,
      PERMISSIONS.SETTINGS_GENERAL,
    ],
  },

  agent: {
    name: 'agent',
    label: 'AI Agent',
    description: 'Autonomous AI agent — executes tasks within projects',
    level: 40,
    permissions: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.PROJECT_UPDATE,
      PERMISSIONS.AGENT_VIEW,
      PERMISSIONS.REPORT_VIEW,
    ],
  },

  reviewer: {
    name: 'reviewer',
    label: 'Reviewer',
    description: 'Code/design reviewer — read + approve access',
    level: 45,
    permissions: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.CLIENT_READ,
      PERMISSIONS.AGENT_VIEW,
      PERMISSIONS.REPORT_VIEW,
    ],
  },

  billing: {
    name: 'billing',
    label: 'Billing',
    description: 'Finance/billing — invoices, subscriptions, payments',
    level: 50,
    permissions: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.CLIENT_READ,
      PERMISSIONS.CLIENT_BILLING,
      PERMISSIONS.REPORT_VIEW,
      PERMISSIONS.REPORT_EXPORT,
      PERMISSIONS.SETTINGS_VIEW,
      PERMISSIONS.SETTINGS_BILLING,
    ],
  },

  viewer: {
    name: 'viewer',
    label: 'Viewer',
    description: 'Read-only observer — can view dashboards and reports',
    level: 10,
    permissions: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.REPORT_VIEW,
    ],
  },
};

// ── Helpers ─────────────────────────────────────────────────

/** Get all roles sorted by level (highest first) */
export function getRolesByLevel(): RoleDefinition[] {
  return Object.values(ROLES).sort((a, b) => b.level - a.level);
}

/** Check whether a role has a specific permission */
export function roleHasPermission(role: AgencyRole, permission: Permission): boolean {
  return ROLES[role]?.permissions.includes(permission) ?? false;
}

/** Get the selectable roles for signup (excludes system roles) */
export function getSignupRoles(): RoleDefinition[] {
  const excluded: AgencyRole[] = ['owner', 'agent'];
  return Object.values(ROLES)
    .filter((r) => !excluded.includes(r.name))
    .sort((a, b) => b.level - a.level);
}

/** Map legacy 3-role system to agency roles */
export function mapLegacyRole(legacy: 'admin' | 'client' | 'agent'): AgencyRole {
  return legacy; // Direct mapping — the new system is a superset
}

'use client';

/**
 * Sidebar — Role-aware navigation
 *
 * Navigation items are filtered based on the current user's
 * permissions. Shows user info + role badge at the bottom.
 * Integrates with the add-auth RBAC system.
 *
 * Falls back to showing core navigation when permissions
 * haven't loaded yet (prevents empty sidebar).
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  FolderKanban,
  Users,
  BarChart3,
  Settings,
  HelpCircle,
  LogOut,
  Plus,
  Bot,
  Shield,
  Workflow,
  FileOutput,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '@/lib/auth/AuthContext';
import { PERMISSIONS, type Permission } from '@/lib/auth/permissions';

interface MenuItem {
  id: string;
  label: string;
  icon: LucideIcon;
  href: string;
  /** Required permission to see this item */
  permission?: Permission;
  /** Always show this item regardless of permissions */
  alwaysShow?: boolean;
}

const menuItems: MenuItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard', permission: PERMISSIONS.DASHBOARD_VIEW, alwaysShow: true },
  { id: 'projects', label: 'Projects', icon: FolderKanban, href: '/projects', permission: PERMISSIONS.PROJECT_READ, alwaysShow: true },
  { id: 'clients', label: 'Clients', icon: Users, href: '/clients', permission: PERMISSIONS.CLIENT_READ },
  { id: 'agents', label: 'Agents', icon: Bot, href: '/agents', permission: PERMISSIONS.AGENT_VIEW, alwaysShow: true },
  { id: 'workflows', label: 'Workflows', icon: Workflow, href: '/workflows', permission: PERMISSIONS.AGENT_VIEW },
  { id: 'reports', label: 'Reports', icon: BarChart3, href: '/reports', permission: PERMISSIONS.REPORT_VIEW, alwaysShow: true },
  { id: 'settings', label: 'Settings', icon: Settings, href: '/settings', permission: PERMISSIONS.SETTINGS_VIEW, alwaysShow: true },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, isAuthenticated, isLoading, hasPermission, logout } = useAuth();

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  // Filter menu items by permission
  // Fallback: if user hasn't loaded yet or has no permissions, show alwaysShow items
  const hasLoadedPermissions = isAuthenticated && user && user.permissions && user.permissions.length > 0;

  const visibleItems = hasLoadedPermissions
    ? menuItems.filter((item) => !item.permission || hasPermission(item.permission))
    : menuItems.filter((item) => item.alwaysShow);

  return (
    <aside className="w-64 bg-background border-r border-border flex flex-col h-full shrink-0">
      {/* Logo */}
      <div className="p-6 border-b border-border flex items-center gap-3">
        <div className="w-8 h-8 bg-[#FF1493] rounded-none flex items-center justify-center font-bold text-white text-sm">
          AO
        </div>
        <span className="font-bold text-lg tracking-wide text-white">AGENCYOS</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {visibleItems.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                active
                  ? 'text-white bg-surfaceHighlight'
                  : 'text-textMuted hover:text-white hover:bg-surfaceHighlight/50'
              }`}
            >
              <item.icon
                size={18}
                aria-hidden="true"
                className={active ? 'text-primary' : 'text-textMuted'}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-border space-y-4">
        {/* New item button — only for roles that can create */}
        {hasPermission(PERMISSIONS.PROJECT_CREATE) && (
          <button className="w-full bg-[#FF1493] hover:bg-[#FF1493]/90 text-white py-2.5 px-4 text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors">
            <Plus size={16} />
            Add New
          </button>
        )}

        {/* User info */}
        {isAuthenticated && user && (
          <div className="rounded-lg border border-border bg-surface/50 p-3">
            <div className="flex items-center gap-3">
              {/* Avatar */}
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FF1493]/20 text-[#FF1493] text-xs font-bold uppercase">
                {user.name?.charAt(0) || user.email?.charAt(0) || '?'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">
                  {user.name || user.email}
                </p>
                <div className="flex items-center gap-1.5">
                  <Shield size={10} className="text-[#FF1493]" />
                  <span className="text-[11px] text-zinc-500">{user.roleLabel}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-1">
          <button className="w-full flex items-center gap-3 px-4 py-2 text-sm font-medium text-textMuted hover:text-white transition-colors">
            <HelpCircle size={18} />
            Help Center
          </button>
          <button
            onClick={() => logout()}
            className="w-full flex items-center gap-3 px-4 py-2 text-sm font-medium text-textMuted hover:text-red-400 transition-colors"
          >
            <LogOut size={18} />
            Log out
          </button>
        </div>
      </div>
    </aside>
  );
}

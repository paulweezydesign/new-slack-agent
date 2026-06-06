'use client';

/**
 * UserProfile — Displays current user info with RBAC details
 *
 * Can be embedded in the Settings page or anywhere else.
 * Shows role, permissions summary, and session info.
 */

import { useAuth } from '@/lib/auth/AuthContext';
import { ROLES } from '@/lib/auth/roles';
import { Shield, Mail, Clock, Key } from 'lucide-react';

export default function UserProfile() {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || !user) {
    return null;
  }

  const roleDef = ROLES[user.role];
  const permCount = user.permissions.length;

  return (
    <div className="rounded-xl border border-border bg-surface p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FF1493]/20 text-[#FF1493] text-xl font-bold uppercase">
          {user.name?.charAt(0) || user.email?.charAt(0) || '?'}
        </div>
        <div>
          <h3 className="text-lg font-semibold text-white">{user.name}</h3>
          <p className="text-sm text-zinc-400">{user.email}</p>
        </div>
      </div>

      {/* Role badge */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 rounded-full border border-[#FF1493]/30 bg-[#FF1493]/10 px-3 py-1.5">
          <Shield size={14} className="text-[#FF1493]" />
          <span className="text-sm font-medium text-[#FF1493]">{roleDef.label}</span>
        </div>
        <span className="text-xs text-zinc-500">Level {roleDef.level}</span>
      </div>

      {/* Role description */}
      <p className="text-sm text-zinc-400">{roleDef.description}</p>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-lg border border-border bg-background p-4">
          <div className="flex items-center gap-2 mb-1">
            <Key size={14} className="text-zinc-500" />
            <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Permissions</span>
          </div>
          <p className="text-2xl font-bold text-white">{permCount}</p>
        </div>
        <div className="rounded-lg border border-border bg-background p-4">
          <div className="flex items-center gap-2 mb-1">
            <Mail size={14} className="text-zinc-500" />
            <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Email</span>
          </div>
          <p className="text-sm font-medium text-white truncate">
            {user.isEmailVerified ? '✓ Verified' : '⚠ Unverified'}
          </p>
        </div>
      </div>

      {/* Permissions list (collapsed) */}
      <details className="group">
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-medium text-zinc-400 hover:text-white transition-colors">
          <span>View all permissions</span>
          <span className="text-xs text-zinc-600 group-open:hidden">▸</span>
          <span className="text-xs text-zinc-600 hidden group-open:inline">▾</span>
        </summary>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {user.permissions.map((perm) => (
            <span
              key={perm}
              className="rounded-md bg-zinc-900 px-2 py-0.5 text-[11px] font-mono text-zinc-400 border border-zinc-800"
            >
              {perm}
            </span>
          ))}
        </div>
      </details>
    </div>
  );
}

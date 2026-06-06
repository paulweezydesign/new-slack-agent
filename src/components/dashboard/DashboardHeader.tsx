'use client';

import { useState, useEffect } from 'react';
import { useDashboardStore, useDashboardUI, useSystemData } from '@/stores/dashboardStore';
import UserProfile from '@/components/auth/UserProfile';
import { NotificationCenter } from './NotificationCenter';
import { RealtimeStatusFull } from './RealtimeStatus';

interface DashboardHeaderProps {
  onMenuClick: () => void;
  sidebarOpen: boolean;
}

export function DashboardHeader({ onMenuClick, sidebarOpen }: DashboardHeaderProps) {
  const { selectedTenant, setSelectedTenant } = useDashboardUI();
  const { lastRefresh } = useSystemData();
  const refreshData = useDashboardStore((state) => state.refreshData);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleRefresh = () => {
    refreshData();
  };

  return (
    <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-3 sm:px-6 py-3 sm:py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2 sm:space-x-4 min-w-0 flex-1">
          {/* Mobile menu button */}
          <button
            type="button"
            className="lg:hidden p-2 -ml-2 text-gray-400 hover:text-gray-500 hover:bg-gray-100 dark:text-gray-500 dark:hover:text-gray-400 dark:hover:bg-gray-700 rounded-md flex-shrink-0"
            onClick={onMenuClick}
          >
            <span className="sr-only">Open sidebar</span>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          
          <h1 className="text-base sm:text-lg lg:text-xl font-bold text-gray-900 dark:text-gray-100 truncate">
            Multi-Agent Dev Firm
          </h1>
          <div className="hidden md:flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
            <span>•</span>
            <span>Dashboard</span>
          </div>
        </div>

        <div className="flex items-center space-x-1 sm:space-x-2 lg:space-x-4 flex-shrink-0">
          {/* Tenant Selector - hidden on smaller screens */}
          <div className="hidden xl:flex items-center space-x-2">
            <label htmlFor="tenant-select" className="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
              Tenant:
            </label>
            <select
              id="tenant-select"
              value={selectedTenant || ''}
              onChange={(e) => setSelectedTenant(e.target.value || null)}
              className="border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 rounded-md px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Tenants</option>
              <option value="tech-startup-inc">Tech Startup Inc</option>
              <option value="enterprise-corp">Enterprise Corp</option>
              <option value="design-agency">Creative Design Agency</option>
            </select>
          </div>

          {/* Refresh Controls */}
          <div className="hidden sm:flex items-center space-x-2">
            <button
              onClick={handleRefresh}
              className="flex items-center space-x-1 px-2 lg:px-3 py-1 text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span className="hidden lg:inline">Refresh</span>
            </button>
            <div className="hidden lg:block text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
              Last: {mounted ? lastRefresh.toLocaleTimeString() : '--:--:--'}
            </div>
          </div>

          {/* Real-time Status */}
          <div className="hidden sm:block">
            <RealtimeStatusFull />
          </div>

          {/* Notifications */}
          <NotificationCenter />

          {/* User Profile */}
          <UserProfile />
        </div>
      </div>
    </header>
  );
}

'use client';

import { AgentManager } from '@/components/dashboard/AgentManager';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

export default function AgentsPage() {
  return (
    <ProtectedRoute requiredRoles={['admin', 'agent']}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Agent Management</h1>
            <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
              Monitor and manage AI agents across your development teams
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <div className="text-sm text-gray-500 dark:text-gray-400">
              Last updated: {new Date().toLocaleTimeString()}
            </div>
            <button className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-800">
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              New Agent
            </button>
          </div>
        </div>

        <AgentManager />
      </div>
    </ProtectedRoute>
  );
}

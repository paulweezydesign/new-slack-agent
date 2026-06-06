'use client';

import { useState, useEffect } from 'react';

interface RateLimitStats {
  name: string;
  activeClients: number;
  totalRequests: number;
  blockedRequests: number;
  windowMs: number;
  maxRequests: number;
  clients: Array<{
    clientId: string;
    requestCount: number;
    resetTime: string;
    remaining: number;
    blocked: boolean;
  }>;
  error?: string;
}

interface RateLimitData {
  apiLimiter: RateLimitStats;
  authLimiter: RateLimitStats;
  strictLimiter: RateLimitStats;
  uploadLimiter: RateLimitStats;
  summary: {
    totalActiveClients: number;
    totalRequests: number;
    totalBlocked: number;
    timestamp: string;
  };
}

export function RateLimitMonitor() {
  const [data, setData] = useState<RateLimitData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchStats = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/admin/rate-limit/stats');
      if (response.ok) {
        const stats = await response.json();
        setData(stats);
      } else {
        throw new Error('Failed to fetch rate limit stats');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const resetAllLimiters = async () => {
    try {
      const response = await fetch('/api/admin/rate-limit/stats', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'reset-all' })
      });
      
      if (response.ok) {
        await fetchStats();
      } else {
        throw new Error('Failed to reset rate limiters');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed');
    }
  };

  const blockClient = async (clientId: string) => {
    try {
      const response = await fetch('/api/admin/rate-limit/stats', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'block-client', clientId })
      });
      
      if (response.ok) {
        await fetchStats();
      } else {
        throw new Error('Failed to block client');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Block failed');
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    
    const interval = setInterval(fetchStats, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, [autoRefresh]);

  const renderLimiterCard = (limiter: RateLimitStats) => {
    const blockedRate = limiter.totalRequests > 0 ? 
      (limiter.blockedRequests / limiter.totalRequests) * 100 : 0;
    
    return (
      <div key={limiter.name} className="bg-white border rounded-lg shadow-sm">
        <div className="p-6 border-b">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">{limiter.name}</h3>
            <span className={`px-2 py-1 text-xs rounded-full ${limiter.blockedRequests > 0 ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'}`}>
              {limiter.activeClients} clients
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            {limiter.maxRequests} requests per {Math.round(limiter.windowMs / 1000)}s window
          </p>
        </div>
        <div className="p-6 space-y-4">
          {limiter.error && (
            <div className="p-3 border border-red-200 bg-red-50 rounded-lg">
              <div className="flex items-center space-x-2 text-red-800">
                <span>⚠️</span>
                <span>{limiter.error}</span>
              </div>
            </div>
          )}
          
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <div className="font-medium text-gray-600">Total Requests</div>
              <div className="text-2xl font-bold">{limiter.totalRequests}</div>
            </div>
            <div>
              <div className="font-medium text-gray-600">Blocked</div>
              <div className="text-2xl font-bold text-red-600">{limiter.blockedRequests}</div>
            </div>
            <div>
              <div className="font-medium text-gray-600">Block Rate</div>
              <div className="text-2xl font-bold">{blockedRate.toFixed(1)}%</div>
            </div>
          </div>

          {limiter.clients.length > 0 && (
            <div>
              <div className="font-medium mb-2">Active Clients</div>
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {limiter.clients.map((client, index) => (
                  <div key={index} className="flex items-center justify-between p-2 border rounded">
                    <div className="flex-1">
                      <div className="text-sm font-medium">{client.clientId}</div>
                      <div className="text-xs text-gray-500">
                        {client.requestCount}/{limiter.maxRequests} requests
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-16">
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full" 
                            style={{ width: `${(client.requestCount / limiter.maxRequests) * 100}%` }}
                          />
                        </div>
                      </div>
                      {client.blocked && (
                        <span className="px-2 py-1 text-xs bg-red-100 text-red-800 rounded-full">
                          Blocked
                        </span>
                      )}
                      <button
                        onClick={() => blockClient(client.clientId)}
                        className="px-2 py-1 text-xs border rounded hover:bg-gray-50"
                      >
                        🚫
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Rate Limiting Monitor</h2>
          <p className="text-gray-500">
            Monitor and manage API rate limiting across all endpoints
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`px-3 py-2 text-sm border rounded ${autoRefresh ? 'bg-green-50 text-green-700 border-green-200' : 'bg-gray-50 text-gray-700 border-gray-200'}`}
          >
            {autoRefresh ? '🟢' : '⚪'} Auto Refresh
          </button>
          <button
            onClick={fetchStats}
            disabled={loading}
            className="px-3 py-2 text-sm border rounded bg-white hover:bg-gray-50 disabled:opacity-50"
          >
            {loading ? '⏳' : '🔄'} Refresh
          </button>
          <button
            onClick={resetAllLimiters}
            className="px-3 py-2 text-sm border rounded bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
          >
            Reset All
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 border border-red-200 bg-red-50 rounded-lg">
          <div className="flex items-center space-x-2 text-red-800">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {data && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-6 border rounded-lg shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Clients</p>
                  <p className="text-2xl font-bold">{data.summary.totalActiveClients}</p>
                </div>
                <div className="text-gray-400">👥</div>
              </div>
              <p className="text-xs text-gray-500 mt-1">Currently making requests</p>
            </div>

            <div className="bg-white p-6 border rounded-lg shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Requests</p>
                  <p className="text-2xl font-bold">{data.summary.totalRequests}</p>
                </div>
                <div className="text-gray-400">📊</div>
              </div>
              <p className="text-xs text-gray-500 mt-1">In current windows</p>
            </div>

            <div className="bg-white p-6 border rounded-lg shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Blocked Requests</p>
                  <p className="text-2xl font-bold text-red-600">{data.summary.totalBlocked}</p>
                </div>
                <div className="text-gray-400">🛡️</div>
              </div>
              <p className="text-xs text-gray-500 mt-1">Rate limit violations</p>
            </div>

            <div className="bg-white p-6 border rounded-lg shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Block Rate</p>
                  <p className="text-2xl font-bold">
                    {data.summary.totalRequests > 0 ? 
                      ((data.summary.totalBlocked / data.summary.totalRequests) * 100).toFixed(1) : 0}%
                  </p>
                </div>
                <div className="text-gray-400">⚠️</div>
              </div>
              <p className="text-xs text-gray-500 mt-1">Of total requests</p>
            </div>
          </div>

          {/* Rate Limiter Details */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {renderLimiterCard(data.apiLimiter)}
            {renderLimiterCard(data.authLimiter)}
            {renderLimiterCard(data.strictLimiter)}
            {renderLimiterCard(data.uploadLimiter)}
          </div>

          <div className="text-sm text-gray-500">
            Last updated: {new Date(data.summary.timestamp).toLocaleString()}
          </div>
        </>
      )}
    </div>
  );
}

export default RateLimitMonitor;
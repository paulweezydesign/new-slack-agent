'use client';

import { useState, useEffect } from 'react';

interface EncryptionStatus {
  timestamp: string;
  compliance: {
    score: number;
    grade: string;
    status: string;
  };
  encryption: {
    atRest: {
      enabled: boolean;
      algorithm: string;
      keyLength: number;
      keyRotation: {
        enabled: boolean;
        lastRotation: string;
        nextRotation: string;
      };
    };
    inTransit: {
      enabled: boolean;
      minTlsVersion: string;
      maxTlsVersion: string;
      cipherSuites: number;
      hsts: boolean;
    };
  };
  database: {
    collections: Array<{
      collection: string;
      totalDocuments: number;
      encryptedDocuments: number;
      encryptionRate: number;
      algorithm: string;
    }>;
    summary: {
      totalCollections: number;
      encryptedCollections: number;
      averageEncryptionRate: number;
      totalDocuments: number;
      encryptedDocuments: number;
    };
  };
  securityHeaders: {
    configured: number;
    headers: Record<string, string>;
  };
  issues: string[];
  recommendations: string[];
}

export function EncryptionMonitor() {
  const [status, setStatus] = useState<EncryptionStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  const fetchStatus = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/admin/encryption/status');
      if (response.ok) {
        const data = await response.json();
        setStatus(data);
        setLastUpdate(new Date());
      } else {
        throw new Error('Failed to fetch encryption status');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const performAction = async (action: string) => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/encryption/status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action })
      });
      
      if (response.ok) {
        await fetchStatus(); // Refresh status after action
      } else {
        throw new Error('Action failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const getComplianceColor = (grade: string) => {
    switch (grade) {
      case 'A+':
      case 'A': return 'text-green-800 bg-green-100';
      case 'B': return 'text-blue-800 bg-blue-100';
      case 'C': return 'text-yellow-800 bg-yellow-100';
      case 'D': return 'text-orange-800 bg-orange-100';
      default: return 'text-red-800 bg-red-100';
    }
  };

  const getEncryptionRateColor = (rate: number) => {
    if (rate >= 95) return 'bg-green-600';
    if (rate >= 80) return 'bg-blue-600';
    if (rate >= 60) return 'bg-yellow-600';
    return 'bg-red-600';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Encryption & TLS Monitor</h2>
          <p className="text-gray-500">
            Monitor encryption at rest, in transit, and compliance status
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={fetchStatus}
            disabled={loading}
            className="px-3 py-2 text-sm border rounded bg-white hover:bg-gray-50 disabled:opacity-50"
          >
            {loading ? '⏳' : '🔄'} Refresh
          </button>
          <button
            onClick={() => performAction('test-encryption')}
            disabled={loading}
            className="px-3 py-2 text-sm border rounded bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
          >
            🧪 Test Encryption
          </button>
          <button
            onClick={() => performAction('rotate-keys')}
            disabled={loading}
            className="px-3 py-2 text-sm border rounded bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
          >
            🔄 Rotate Keys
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

      {status && (
        <>
          {/* Compliance Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-6 border rounded-lg shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Compliance Score</p>
                  <p className="text-2xl font-bold">{status.compliance.score}/100</p>
                </div>
                <div className={`px-3 py-1 rounded-full text-sm font-bold ${getComplianceColor(status.compliance.grade)}`}>
                  {status.compliance.grade}
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-1">{status.compliance.status}</p>
            </div>

            <div className="bg-white p-6 border rounded-lg shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Encryption at Rest</p>
                  <p className="text-2xl font-bold">{status.encryption.atRest.enabled ? '✅' : '❌'}</p>
                </div>
                <div className="text-gray-400">🔒</div>
              </div>
              <p className="text-xs text-gray-500 mt-1">{status.encryption.atRest.algorithm.toUpperCase()}</p>
            </div>

            <div className="bg-white p-6 border rounded-lg shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">TLS in Transit</p>
                  <p className="text-2xl font-bold">{status.encryption.inTransit.enabled ? '✅' : '❌'}</p>
                </div>
                <div className="text-gray-400">🌐</div>
              </div>
              <p className="text-xs text-gray-500 mt-1">{status.encryption.inTransit.minTlsVersion}</p>
            </div>

            <div className="bg-white p-6 border rounded-lg shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Database Encryption</p>
                  <p className="text-2xl font-bold">{Math.round(status.database.summary.averageEncryptionRate)}%</p>
                </div>
                <div className="text-gray-400">🗄️</div>
              </div>
              <p className="text-xs text-gray-500 mt-1">{status.database.summary.encryptedCollections}/{status.database.summary.totalCollections} collections</p>
            </div>
          </div>

          {/* Detailed Status */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Encryption Details */}
            <div className="bg-white border rounded-lg shadow-sm">
              <div className="p-6 border-b">
                <h3 className="text-lg font-semibold">Encryption Configuration</h3>
                <p className="text-sm text-gray-500">Detailed encryption settings and status</p>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <h4 className="font-medium mb-2">At Rest Encryption</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Algorithm:</span>
                      <span className="font-mono">{status.encryption.atRest.algorithm}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Key Length:</span>
                      <span>{status.encryption.atRest.keyLength} bits</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Key Rotation:</span>
                      <span>{status.encryption.atRest.keyRotation.enabled ? '✅ Enabled' : '❌ Disabled'}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-2">In Transit Encryption</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>TLS Version:</span>
                      <span>{status.encryption.inTransit.minTlsVersion} - {status.encryption.inTransit.maxTlsVersion}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Cipher Suites:</span>
                      <span>{status.encryption.inTransit.cipherSuites} configured</span>
                    </div>
                    <div className="flex justify-between">
                      <span>HSTS:</span>
                      <span>{status.encryption.inTransit.hsts ? '✅ Enabled' : '❌ Disabled'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Database Encryption */}
            <div className="bg-white border rounded-lg shadow-sm">
              <div className="p-6 border-b">
                <h3 className="text-lg font-semibold">Database Encryption Status</h3>
                <p className="text-sm text-gray-500">Per-collection encryption rates</p>
              </div>
              <div className="p-6">
                <div className="space-y-3">
                  {status.database.collections.map((collection, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm font-medium">{collection.collection}</span>
                          <span className="text-xs text-gray-500">
                            {collection.encryptedDocuments}/{collection.totalDocuments}
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full ${getEncryptionRateColor(collection.encryptionRate)}`}
                            style={{ width: `${collection.encryptionRate}%` }}
                          />
                        </div>
                      </div>
                      <span className="ml-3 text-sm font-medium">
                        {Math.round(collection.encryptionRate)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Issues and Recommendations */}
          {(status.issues.length > 0 || status.recommendations.length > 0) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {status.issues.length > 0 && (
                <div className="bg-white border rounded-lg shadow-sm">
                  <div className="p-6 border-b">
                    <h3 className="text-lg font-semibold text-red-700">Security Issues</h3>
                    <p className="text-sm text-gray-500">Items requiring immediate attention</p>
                  </div>
                  <div className="p-6">
                    <ul className="space-y-2">
                      {status.issues.map((issue, index) => (
                        <li key={index} className="flex items-start space-x-2 text-sm">
                          <span className="text-red-500 mt-0.5">⚠️</span>
                          <span>{issue}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {status.recommendations.length > 0 && (
                <div className="bg-white border rounded-lg shadow-sm">
                  <div className="p-6 border-b">
                    <h3 className="text-lg font-semibold text-blue-700">Recommendations</h3>
                    <p className="text-sm text-gray-500">Suggested improvements</p>
                  </div>
                  <div className="p-6">
                    <ul className="space-y-2">
                      {status.recommendations.map((rec, index) => (
                        <li key={index} className="flex items-start space-x-2 text-sm">
                          <span className="text-blue-500 mt-0.5">💡</span>
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="text-sm text-gray-500">
            Last updated: {lastUpdate?.toLocaleString()}
          </div>
        </>
      )}
    </div>
  );
}

export default EncryptionMonitor;
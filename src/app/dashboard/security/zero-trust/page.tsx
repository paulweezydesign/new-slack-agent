'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';

interface TrustScore {
  score: number;
  factors: {
    deviceTrust: number;
    locationTrust: number;
    behaviorTrust: number;
    timeTrust: number;
  };
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
}

interface ZeroTrustPolicy {
  minTrustScore: number;
  requireMFA: boolean;
  allowedCountries: string[];
  blockedIPs: string[];
  maxSessionAge: number;
  deviceFingerprinting: boolean;
  anomalyDetection: boolean;
}

interface ThreatSimulation {
  description: string;
  riskLevel: string;
  recommendedActions: string[];
}

export default function ZeroTrustPage() {
  const { data: session, status } = useSession();
  const [currentTrustScore, setCurrentTrustScore] = useState<TrustScore | null>(null);
  const [policies, setPolicies] = useState<any>(null);
  const [selectedPolicy, setSelectedPolicy] = useState<string>('standard');
  const [customPolicy, setCustomPolicy] = useState<ZeroTrustPolicy | null>(null);
  const [blockedIPs, setBlockedIPs] = useState<string[]>([]);
  const [newIPToBlock, setNewIPToBlock] = useState('');
  const [blockReason, setBlockReason] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [simulationResult, setSimulationResult] = useState<ThreatSimulation | null>(null);

  useEffect(() => {
    if (status === 'authenticated') {
      loadZeroTrustData();
    }
  }, [status]);

  const loadZeroTrustData = async () => {
    setIsLoading(true);
    try {
      // Load current trust score
      const trustResponse = await fetch('/api/security/zero-trust?action=trust-score');
      if (trustResponse.ok) {
        const trustData = await trustResponse.json();
        setCurrentTrustScore(trustData.trustScore);
      }

      // Load policies
      const policiesResponse = await fetch('/api/security/zero-trust?action=policies');
      if (policiesResponse.ok) {
        const policiesData = await policiesResponse.json();
        setPolicies(policiesData);
        setCustomPolicy(policiesData.defaultPolicy);
      }

    } catch (error) {
      console.error('Failed to load zero trust data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const updatePolicy = async () => {
    if (!customPolicy) return;

    try {
      const response = await fetch('/api/security/zero-trust', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'update-policy',
          tenantId: session?.user?.tenantId,
          policy: customPolicy,
        }),
      });

      if (response.ok) {
        alert('Policy updated successfully');
        await loadZeroTrustData();
      } else {
        const error = await response.json();
        alert(`Failed to update policy: ${error.error}`);
      }
    } catch (error) {
      alert('Failed to update policy');
    }
  };

  const blockIP = async () => {
    if (!newIPToBlock.trim()) return;

    try {
      const response = await fetch('/api/security/zero-trust', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'block-ip',
          ipAddress: newIPToBlock.trim(),
          reason: blockReason.trim() || 'Manual block',
        }),
      });

      if (response.ok) {
        setBlockedIPs([...blockedIPs, newIPToBlock.trim()]);
        setNewIPToBlock('');
        setBlockReason('');
        alert('IP address blocked successfully');
      } else {
        const error = await response.json();
        alert(`Failed to block IP: ${error.error}`);
      }
    } catch (error) {
      alert('Failed to block IP address');
    }
  };

  const unblockIP = async (ip: string) => {
    try {
      const response = await fetch('/api/security/zero-trust', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'unblock-ip',
          ipToUnblock: ip,
        }),
      });

      if (response.ok) {
        setBlockedIPs(blockedIPs.filter(blockedIP => blockedIP !== ip));
        alert('IP address unblocked successfully');
      } else {
        const error = await response.json();
        alert(`Failed to unblock IP: ${error.error}`);
      }
    } catch (error) {
      alert('Failed to unblock IP address');
    }
  };

  const simulateThreat = async (threatType: string) => {
    try {
      const response = await fetch('/api/security/zero-trust', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'simulate-threat',
          threatType,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setSimulationResult(data.simulation);
      } else {
        alert('Failed to run threat simulation');
      }
    } catch (error) {
      alert('Failed to run threat simulation');
    }
  };

  const applyPolicyTemplate = (templateKey: string) => {
    if (policies?.policyTemplates?.[templateKey]) {
      setCustomPolicy(policies.policyTemplates[templateKey].policy);
    }
  };

  const getTrustScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    if (score >= 40) return 'text-orange-600';
    return 'text-red-600';
  };

  const getRiskLevelColor = (level: string) => {
    switch (level) {
      case 'low': return 'bg-green-100 text-green-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'critical': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (status === 'loading' || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (status === 'unauthenticated' || session?.user?.role !== 'admin') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Access Denied
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Admin privileges required to access Zero Trust configuration.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Zero Trust Security
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Continuous verification and adaptive security policies
          </p>
        </div>

        {/* Current Trust Score */}
        {currentTrustScore && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-8">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Current Trust Score
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="text-center">
                <div className={`text-3xl font-bold ${getTrustScoreColor(currentTrustScore.score)}`}>
                  {currentTrustScore.score}%
                </div>
                <div className="text-sm text-gray-500">Overall Score</div>
                <div className={`mt-2 px-2 py-1 rounded-full text-xs font-medium ${getRiskLevelColor(currentTrustScore.riskLevel)}`}>
                  {currentTrustScore.riskLevel.toUpperCase()}
                </div>
              </div>
              <div className="text-center">
                <div className={`text-2xl font-bold ${getTrustScoreColor(currentTrustScore.factors.deviceTrust)}`}>
                  {currentTrustScore.factors.deviceTrust}%
                </div>
                <div className="text-sm text-gray-500">Device Trust</div>
              </div>
              <div className="text-center">
                <div className={`text-2xl font-bold ${getTrustScoreColor(currentTrustScore.factors.locationTrust)}`}>
                  {currentTrustScore.factors.locationTrust}%
                </div>
                <div className="text-sm text-gray-500">Location Trust</div>
              </div>
              <div className="text-center">
                <div className={`text-2xl font-bold ${getTrustScoreColor(currentTrustScore.factors.behaviorTrust)}`}>
                  {currentTrustScore.factors.behaviorTrust}%
                </div>
                <div className="text-sm text-gray-500">Behavior Trust</div>
              </div>
              <div className="text-center">
                <div className={`text-2xl font-bold ${getTrustScoreColor(currentTrustScore.factors.timeTrust)}`}>
                  {currentTrustScore.factors.timeTrust}%
                </div>
                <div className="text-sm text-gray-500">Time Trust</div>
              </div>
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Policy Configuration */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Zero Trust Policies
              </h2>
            </div>
            
            <div className="p-6">
              {/* Policy Templates */}
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
                  Quick Templates
                </h3>
                <div className="grid gap-2">
                  {policies?.policyTemplates && Object.entries(policies.policyTemplates).map(([key, template]: [string, any]) => (
                    <button
                      key={key}
                      onClick={() => applyPolicyTemplate(key)}
                      className="text-left p-3 border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-50 dark:hover:bg-gray-700"
                    >
                      <div className="font-medium text-gray-900 dark:text-white">{template.name}</div>
                      <div className="text-sm text-gray-600 dark:text-gray-300">{template.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Policy */}
              {customPolicy && (
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                    Custom Policy Configuration
                  </h3>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Minimum Trust Score
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={customPolicy.minTrustScore}
                      onChange={(e) => setCustomPolicy({
                        ...customPolicy,
                        minTrustScore: parseInt(e.target.value)
                      })}
                      className="w-full"
                    />
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {customPolicy.minTrustScore}%
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Max Session Age (minutes)
                    </label>
                    <input
                      type="number"
                      value={customPolicy.maxSessionAge}
                      onChange={(e) => setCustomPolicy({
                        ...customPolicy,
                        maxSessionAge: parseInt(e.target.value)
                      })}
                      className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded dark:bg-gray-700"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={customPolicy.requireMFA}
                        onChange={(e) => setCustomPolicy({
                          ...customPolicy,
                          requireMFA: e.target.checked
                        })}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">Require MFA</span>
                    </label>
                    
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={customPolicy.deviceFingerprinting}
                        onChange={(e) => setCustomPolicy({
                          ...customPolicy,
                          deviceFingerprinting: e.target.checked
                        })}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">Device Fingerprinting</span>
                    </label>
                    
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={customPolicy.anomalyDetection}
                        onChange={(e) => setCustomPolicy({
                          ...customPolicy,
                          anomalyDetection: e.target.checked
                        })}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">Anomaly Detection</span>
                    </label>
                  </div>

                  <button
                    onClick={updatePolicy}
                    className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700"
                  >
                    Update Policy
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* IP Management */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                IP Address Management
              </h2>
            </div>
            
            <div className="p-6">
              {/* Block New IP */}
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
                  Block IP Address
                </h3>
                <div className="space-y-3">
                  <input
                    type="text"
                    placeholder="IP Address (e.g., 192.168.1.1)"
                    value={newIPToBlock}
                    onChange={(e) => setNewIPToBlock(e.target.value)}
                    className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded dark:bg-gray-700"
                  />
                  <input
                    type="text"
                    placeholder="Reason (optional)"
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded dark:bg-gray-700"
                  />
                  <button
                    onClick={blockIP}
                    disabled={!newIPToBlock.trim()}
                    className="w-full bg-red-600 text-white py-2 px-4 rounded hover:bg-red-700 disabled:bg-gray-400"
                  >
                    Block IP Address
                  </button>
                </div>
              </div>

              {/* Blocked IPs List */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
                  Blocked IP Addresses
                </h3>
                {blockedIPs.length > 0 ? (
                  <div className="space-y-2">
                    {blockedIPs.map((ip, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-gray-100 dark:bg-gray-700 rounded">
                        <span className="font-mono text-sm">{ip}</span>
                        <button
                          onClick={() => unblockIP(ip)}
                          className="text-blue-600 hover:text-blue-800 text-sm"
                        >
                          Unblock
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 dark:text-gray-400 text-sm">
                    No IP addresses are currently blocked.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Threat Simulation */}
        <div className="mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-md">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Threat Simulation & Testing
            </h2>
          </div>
          
          <div className="p-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
                  Run Threat Simulations
                </h3>
                <div className="space-y-2">
                  {[
                    { key: 'brute-force', label: 'Brute Force Attack' },
                    { key: 'suspicious-location', label: 'Suspicious Location' },
                    { key: 'device-anomaly', label: 'Device Anomaly' },
                    { key: 'time-anomaly', label: 'Time-based Anomaly' }
                  ].map(threat => (
                    <button
                      key={threat.key}
                      onClick={() => simulateThreat(threat.key)}
                      className="w-full text-left p-3 border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-50 dark:hover:bg-gray-700"
                    >
                      {threat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
                  Simulation Results
                </h3>
                {simulationResult ? (
                  <div className="p-4 bg-gray-100 dark:bg-gray-700 rounded">
                    <div className="mb-2">
                      <span className="font-medium">Scenario:</span> {simulationResult.description}
                    </div>
                    <div className={`mb-3 px-2 py-1 rounded text-xs font-medium inline-block ${getRiskLevelColor(simulationResult.riskLevel)}`}>
                      Risk Level: {simulationResult.riskLevel.toUpperCase()}
                    </div>
                    <div>
                      <span className="font-medium">Recommended Actions:</span>
                      <ul className="list-disc list-inside mt-1 text-sm">
                        {simulationResult.recommendedActions.map((action, index) => (
                          <li key={index}>{action}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-500 dark:text-gray-400">
                    Select a threat scenario to run simulation
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
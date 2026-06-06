'use client';

import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';

interface MFASetupProps {
  onSetupComplete?: () => void;
  onCancel?: () => void;
}

interface MFAStatus {
  enabled: boolean;
  methods: string[];
  primaryMethod?: string;
  setupCompleted: boolean;
  backupCodesRemaining: number;
}

interface SetupData {
  secret: string;
  qrCodeUrl: string;
  backupCodes: string[];
}

export default function MFASetup({ onSetupComplete, onCancel }: MFASetupProps) {
  const [step, setStep] = useState<'loading' | 'setup' | 'verify' | 'complete'>('loading');
  const [setupData, setSetupData] = useState<SetupData | null>(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [mfaStatus, setMfaStatus] = useState<MFAStatus | null>(null);
  const [showBackupCodes, setShowBackupCodes] = useState(false);

  useEffect(() => {
    checkMFAStatus();
  }, []);

  const checkMFAStatus = async () => {
    try {
      const response = await fetch('/api/auth/mfa');
      if (response.ok) {
        const status = await response.json();
        setMfaStatus(status);
        
        if (status.enabled && status.setupCompleted) {
          setStep('complete');
        } else {
          setStep('setup');
        }
      }
    } catch (error) {
      console.error('Failed to check MFA status:', error);
      setStep('setup');
    }
  };

  const startSetup = async () => {
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/mfa', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'setup-totp' }),
      });

      if (!response.ok) {
        throw new Error('Failed to setup MFA');
      }

      const data = await response.json();
      setSetupData(data);
      setStep('verify');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Setup failed');
    } finally {
      setIsLoading(false);
    }
  };

  const verifySetup = async () => {
    if (!verificationCode.trim()) {
      setError('Please enter the verification code');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/mfa', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'verify-totp-setup',
          token: verificationCode.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Verification failed');
      }

      if (data.success) {
        setStep('complete');
        setShowBackupCodes(true);
        onSetupComplete?.();
      } else {
        setError('Invalid verification code. Please try again.');
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Verification failed');
    } finally {
      setIsLoading(false);
    }
  };

  const disableMFA = async () => {
    if (!confirm('Are you sure you want to disable MFA? This will make your account less secure.')) {
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/mfa', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'disable-mfa' }),
      });

      if (!response.ok) {
        throw new Error('Failed to disable MFA');
      }

      await checkMFAStatus();
      setStep('setup');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to disable MFA');
    } finally {
      setIsLoading(false);
    }
  };

  const regenerateBackupCodes = async () => {
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/mfa', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'regenerate-backup-codes' }),
      });

      if (!response.ok) {
        throw new Error('Failed to regenerate backup codes');
      }

      const data = await response.json();
      setSetupData(prev => prev ? { ...prev, backupCodes: data.backupCodes } : null);
      setShowBackupCodes(true);
      await checkMFAStatus();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to regenerate codes');
    } finally {
      setIsLoading(false);
    }
  };

  const downloadBackupCodes = () => {
    if (!setupData?.backupCodes) return;

    const content = `DevAgency MFA Backup Codes\nGenerated: ${new Date().toISOString()}\n\n${setupData.backupCodes.join('\n')}\n\nIMPORTANT: Store these codes securely. Each code can only be used once.`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mfa-backup-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (step === 'loading') {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">
        Multi-Factor Authentication
      </h2>

      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      {step === 'setup' && (
        <div>
          {mfaStatus?.enabled ? (
            <div>
              <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
                ✅ MFA is enabled for your account
              </div>
              <div className="space-y-3">
                <p><strong>Primary Method:</strong> {mfaStatus.primaryMethod?.toUpperCase()}</p>
                <p><strong>Backup Codes Remaining:</strong> {mfaStatus.backupCodesRemaining}</p>
              </div>
              <div className="mt-6 space-y-3">
                <button
                  onClick={regenerateBackupCodes}
                  disabled={isLoading}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 disabled:bg-gray-400"
                >
                  {isLoading ? 'Generating...' : 'Regenerate Backup Codes'}
                </button>
                <button
                  onClick={disableMFA}
                  disabled={isLoading}
                  className="w-full bg-red-600 text-white py-2 px-4 rounded hover:bg-red-700 disabled:bg-gray-400"
                >
                  {isLoading ? 'Disabling...' : 'Disable MFA'}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <p className="mb-4 text-gray-600 dark:text-gray-300">
                Enhance your account security by enabling two-factor authentication using an authenticator app.
              </p>
              <div className="mb-6">
                <h3 className="font-semibold mb-2">Supported Apps:</h3>
                <ul className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
                  <li>• Google Authenticator</li>
                  <li>• Microsoft Authenticator</li>
                  <li>• Authy</li>
                  <li>• 1Password</li>
                </ul>
              </div>
              <button
                onClick={startSetup}
                disabled={isLoading}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 disabled:bg-gray-400"
              >
                {isLoading ? 'Setting up...' : 'Setup MFA'}
              </button>
            </div>
          )}
        </div>
      )}

      {step === 'verify' && setupData && (
        <div>
          <div className="mb-6">
            <h3 className="font-semibold mb-3">Scan QR Code</h3>
            <div className="flex justify-center mb-4">
              <QRCodeSVG value={setupData.qrCodeUrl} size={200} />
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">
              Or enter this code manually:
            </p>
            <code className="block p-2 bg-gray-100 dark:bg-gray-700 rounded text-sm break-all">
              {setupData.secret}
            </code>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">
              Verification Code
            </label>
            <input
              type="text"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="Enter 6-digit code"
              className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"
              maxLength={6}
            />
          </div>

          <div className="space-y-3">
            <button
              onClick={verifySetup}
              disabled={isLoading || verificationCode.length !== 6}
              className="w-full bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700 disabled:bg-gray-400"
            >
              {isLoading ? 'Verifying...' : 'Verify & Enable MFA'}
            </button>
            <button
              onClick={() => setStep('setup')}
              disabled={isLoading}
              className="w-full bg-gray-500 text-white py-2 px-4 rounded hover:bg-gray-600"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {step === 'complete' && (
        <div>
          <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
            ✅ MFA has been successfully enabled!
          </div>

          {showBackupCodes && setupData?.backupCodes && (
            <div className="mb-6">
              <h3 className="font-semibold mb-3 text-red-600">⚠️ Save Your Backup Codes</h3>
              <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                These codes can be used to access your account if you lose access to your authenticator app. 
                Each code can only be used once.
              </p>
              <div className="bg-gray-100 dark:bg-gray-700 p-3 rounded mb-3">
                <div className="grid grid-cols-2 gap-1 text-sm font-mono">
                  {setupData.backupCodes.map((code, index) => (
                    <div key={index} className="p-1">
                      {code}
                    </div>
                  ))}
                </div>
              </div>
              <button
                onClick={downloadBackupCodes}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 mb-3"
              >
                Download Backup Codes
              </button>
              <button
                onClick={() => setShowBackupCodes(false)}
                className="w-full bg-gray-500 text-white py-2 px-4 rounded hover:bg-gray-600"
              >
                I've Saved These Codes
              </button>
            </div>
          )}

          {!showBackupCodes && (
            <div className="space-y-3">
              <button
                onClick={regenerateBackupCodes}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700"
              >
                View/Generate Backup Codes
              </button>
              {onSetupComplete && (
                <button
                  onClick={onSetupComplete}
                  className="w-full bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700"
                >
                  Continue
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {onCancel && (
        <div className="mt-4 pt-4 border-t">
          <button
            onClick={onCancel}
            className="text-gray-500 hover:text-gray-700 text-sm"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
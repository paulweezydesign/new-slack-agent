'use client';

import { useState, useEffect } from 'react';
import { useSocket } from '@/lib/socket/useSocket';

interface RealtimeStatusProps {
  className?: string;
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function RealtimeStatus({ className = '', showText = true, size = 'md' }: RealtimeStatusProps) {
  const { isConnected, error, connectionQuality, latency } = useSocket();

  const getStatusConfig = () => {
    switch (connectionQuality) {
      case 'excellent':
        return {
          color: 'bg-green-500',
          text: 'Live',
          pulse: true,
          textColor: 'text-green-600 dark:text-green-400'
        };
      case 'good':
        return {
          color: 'bg-yellow-500',
          text: 'Connected',
          pulse: false,
          textColor: 'text-yellow-600 dark:text-yellow-400'
        };
      case 'poor':
        return {
          color: 'bg-orange-500',
          text: 'Unstable',
          pulse: false,
          textColor: 'text-orange-600 dark:text-orange-400'
        };
      case 'offline':
      default:
        return {
          color: 'bg-red-500',
          text: error?.includes('Reconnecting') ? 'Reconnecting...' : 'Offline',
          pulse: error?.includes('Reconnecting'),
          textColor: 'text-red-600 dark:text-red-400'
        };
    }
  };

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return 'w-2 h-2';
      case 'lg':
        return 'w-4 h-4';
      case 'md':
      default:
        return 'w-3 h-3';
    }
  };

  const getTextSize = () => {
    switch (size) {
      case 'sm':
        return 'text-xs';
      case 'lg':
        return 'text-sm';
      case 'md':
      default:
        return 'text-xs';
    }
  };

  const status = getStatusConfig();

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <div 
        className={`
          ${getSizeClasses()} 
          ${status.color} 
          rounded-full 
          ${status.pulse ? 'animate-pulse' : ''}
        `} 
      />
      {showText && (
        <span className={`${getTextSize()} font-medium ${status.textColor}`}>
          {status.text}
          {size === 'lg' && latency > 0 && (
            <span className="text-xs text-gray-500 dark:text-gray-400 ml-1">
              ({latency}ms)
            </span>
          )}
        </span>
      )}
      {error && size === 'lg' && (
        <div className="text-xs text-gray-500 dark:text-gray-400 max-w-xs truncate" title={error}>
          {error}
        </div>
      )}
    </div>
  );
}

// Compact version for minimal space usage
export function RealtimeStatusIndicator({ className = '' }: { className?: string }) {
  return <RealtimeStatus className={className} showText={false} size="sm" />;
}

// Full status with details for dashboard headers
export function RealtimeStatusFull({ className = '' }: { className?: string }) {
  return <RealtimeStatus className={className} showText={true} size="lg" />;
}
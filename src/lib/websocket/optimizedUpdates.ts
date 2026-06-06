// @ts-nocheck
'use client';

import { useCallback, useRef, useEffect } from 'react';

// Debounce utility for batching rapid updates
export function useDebounce<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T {
  const timeoutRef = useRef<NodeJS.Timeout>();

  const debouncedCallback = useCallback(
    (...args: any[]) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        callback(...args);
      }, delay);
    },
    [callback, delay]
  ) as T;

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return debouncedCallback;
}

// Throttle utility for limiting update frequency
export function useThrottle<T extends (...args: any[]) => any>(
  callback: T,
  limit: number
): T {
  const inThrottle = useRef(false);

  const throttledCallback = useCallback(
    (...args: any[]) => {
      if (!inThrottle.current) {
        callback(...args);
        inThrottle.current = true;
        setTimeout(() => (inThrottle.current = false), limit);
      }
    },
    [callback, limit]
  ) as T;

  return throttledCallback;
}

// Batch update manager for combining multiple updates
export class BatchUpdateManager<T> {
  private updates: Map<string, T> = new Map();
  private timeoutId: NodeJS.Timeout | null = null;
  private batchDelay: number;
  private onBatchUpdate: (updates: Map<string, T>) => void;

  constructor(batchDelay: number, onBatchUpdate: (updates: Map<string, T>) => void) {
    this.batchDelay = batchDelay;
    this.onBatchUpdate = onBatchUpdate;
  }

  addUpdate(id: string, update: T) {
    this.updates.set(id, update);
    this.scheduleBatch();
  }

  private scheduleBatch() {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
    }

    this.timeoutId = setTimeout(() => {
      if (this.updates.size > 0) {
        this.onBatchUpdate(new Map(this.updates));
        this.updates.clear();
      }
      this.timeoutId = null;
    }, this.batchDelay);
  }

  flush() {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }

    if (this.updates.size > 0) {
      this.onBatchUpdate(new Map(this.updates));
      this.updates.clear();
    }
  }

  destroy() {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
    }
    this.updates.clear();
  }
}

// Smart update hook that batches and deduplicates updates
export function useSmartUpdates<T>(
  onUpdate: (items: T[]) => void,
  options: {
    batchDelay?: number;
    dedupeKey?: (item: T) => string;
    maxBatchSize?: number;
  } = {}
) {
  const {
    batchDelay = 100,
    dedupeKey = (item: T) => JSON.stringify(item),
    maxBatchSize = 50
  } = options;

  const pendingUpdates = useRef<Map<string, T>>(new Map());
  const timeoutRef = useRef<NodeJS.Timeout>();

  const scheduleUpdate = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      const updates = Array.from(pendingUpdates.current.values());
      if (updates.length > 0) {
        onUpdate(updates);
        pendingUpdates.current.clear();
      }
    }, batchDelay);
  }, [onUpdate, batchDelay]);

  const addUpdate = useCallback((item: T) => {
    const key = dedupeKey(item);
    pendingUpdates.current.set(key, item);

    // Force flush if we hit max batch size
    if (pendingUpdates.current.size >= maxBatchSize) {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      const updates = Array.from(pendingUpdates.current.values());
      onUpdate(updates);
      pendingUpdates.current.clear();
    } else {
      scheduleUpdate();
    }
  }, [dedupeKey, maxBatchSize, onUpdate, scheduleUpdate]);

  const flush = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    const updates = Array.from(pendingUpdates.current.values());
    if (updates.length > 0) {
      onUpdate(updates);
      pendingUpdates.current.clear();
    }
  }, [onUpdate]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return { addUpdate, flush };
}

// Performance monitoring for real-time updates
export class RealtimePerformanceMonitor {
  private updateCounts: Map<string, number> = new Map();
  private lastReset: number = Date.now();
  private resetInterval: number = 60000; // 1 minute

  trackUpdate(eventType: string = "default-event") {
    const current = this.updateCounts.get(eventType) || 0;
    this.updateCounts.set(eventType, current + 1);

    // Auto-reset counters periodically
    if (Date.now() - this.lastReset > this.resetInterval) {
      this.reset();
    }
  }


  getMetrics() {
    const now = Date.now();
    const timeElapsed = now - this.lastReset;
    const metrics: Record<string, { count: number; rate: number }> = {};

    for (const [eventType, count] of this.updateCounts) {
      metrics[eventType] = {
        count,
        rate: (count / timeElapsed) * 1000 // Updates per second
      };
    }

    return {
      metrics,
      timeElapsed,
      totalUpdates: Array.from(this.updateCounts.values()).reduce((sum, count) => sum + count, 0)
    };
  }

  reset() {
    this.updateCounts.clear();
    this.lastReset = Date.now();
  }

  getUpdateRate(eventType: string = "default-event"): number {
    const count = this.updateCounts.get(eventType) || 0;
    const timeElapsed = Date.now() - this.lastReset;
    return (count / timeElapsed) * 1000; // Updates per second
  }
}

// Hook for using performance monitoring
export function useRealtimePerformance() {
  const monitor = useRef(new RealtimePerformanceMonitor());

  // Using optional parameters instead of default values
  const trackUpdate = useCallback((eventType?: string) => {
    monitor.current.trackUpdate(eventType || "default-event");
  }, []);

  const getMetrics = useCallback(() => {
    return monitor.current.getMetrics();
  }, []);

  const getUpdateRate = useCallback((eventType?: string) => {
    return monitor.current.getUpdateRate(eventType || "default-event");
  }, []);

  const reset = useCallback(() => {
    monitor.current.reset();
  }, []);

  return { trackUpdate, getMetrics, getUpdateRate, reset };
}

// Connection quality analyzer
export interface ConnectionQualityMetrics {
  latency: number;
  reconnectCount: number;
  updateRate: number;
  quality: 'excellent' | 'good' | 'poor' | 'critical';
  recommendations: string[];
}

export function analyzeConnectionQuality(
  latency: number,
  reconnectCount: number,
  updateRate: number,
  timeWindow: number = 60000
): ConnectionQualityMetrics {
  const recommendations: string[] = [];
  let quality: ConnectionQualityMetrics['quality'] = 'excellent';

  // Analyze latency
  if (latency > 1000) {
    quality = 'critical';
    recommendations.push('Very high latency detected. Check network connection.');
  } else if (latency > 500) {
    quality = 'poor';
    recommendations.push('High latency detected. Consider using a wired connection.');
  } else if (latency > 200) {
    quality = 'good';
    recommendations.push('Moderate latency. Connection is acceptable.');
  }

  // Analyze reconnection frequency
  const reconnectRate = (reconnectCount / timeWindow) * 1000;
  if (reconnectRate > 0.1) { // More than 1 reconnect per 10 seconds
    quality = 'critical';
    recommendations.push('Frequent disconnections detected. Check network stability.');
  } else if (reconnectRate > 0.05) { // More than 1 reconnect per 20 seconds
    if (quality === 'excellent') quality = 'poor';
    recommendations.push('Occasional disconnections. Network may be unstable.');
  }

  // Analyze update rate
  if (updateRate > 100) {
    recommendations.push('High update rate. Consider implementing throttling.');
  } else if (updateRate < 1 && updateRate > 0) {
    recommendations.push('Low update rate detected. This is normal for quiet periods.');
  }

  if (recommendations.length === 0) {
    recommendations.push('Connection quality is optimal.');
  }

  return {
    latency,
    reconnectCount,
    updateRate,
    quality,
    recommendations
  };
}

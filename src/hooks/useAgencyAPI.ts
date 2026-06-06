'use client';

/**
 * React hooks for AgencyOS data layer.
 *
 * Each hook polls the engine API at a configurable interval and
 * gracefully falls back to empty arrays when the backend is unreachable
 * (e.g. during local frontend-only dev).
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  fetchAgents,
  fetchProjects,
  fetchTasks,
  fetchHealth,
  type FetchProjectsParams,
} from '@/lib/api/agencyos';
import type { Agent, Project, Task } from '@/types/agencyos';

// ─── Generic polling hook ─────────────────────────────────────────────────────

interface UsePollingResult<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
  refetch: () => void;
}

function usePolling<T>(
  fetcher: () => Promise<{ data: T | null; error: string | null }>,
  intervalMs: number = 0, // 0 = no polling, just fetch once
): UsePollingResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const doFetch = useCallback(async () => {
    const result = await fetcherRef.current();
    if (!mountedRef.current) return;
    if (result.error) {
      setError(result.error);
      // Keep stale data visible
    } else {
      setData(result.data);
      setError(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    doFetch();

    if (intervalMs > 0) {
      const id = setInterval(doFetch, intervalMs);
      return () => {
        mountedRef.current = false;
        clearInterval(id);
      };
    }
    return () => {
      mountedRef.current = false;
    };
  }, [doFetch, intervalMs]);

  return { data, error, loading, refetch: doFetch };
}

// ─── Agents ───────────────────────────────────────────────────────────────────

// Default poll interval is 30s — agents rarely change in normal operation.
// Callers that need faster updates can pass a lower number explicitly.
// Note: simultaneous calls from multiple components are deduped at the
// fetchAgents layer (see src/lib/api/agencyos.ts), so multiple useAgents()
// instances mounting on the same page only generate ONE network request.
export function useAgents(pollMs: number = 30_000) {
  const result = usePolling(
    async () => {
      const r = await fetchAgents();
      if (r.data) return { data: r.data.agents, error: null };
      return { data: null, error: r.error };
    },
    pollMs,
  );

  return {
    agents: result.data ?? ([] as Agent[]),
    error: result.error,
    loading: result.loading,
    refetch: result.refetch,
  };
}

// ─── Projects ─────────────────────────────────────────────────────────────────

export function useProjects(params: FetchProjectsParams = {}, pollMs: number = 30_000) {
  const result = usePolling(
    async () => {
      const r = await fetchProjects(params);
      if (r.data) return { data: r.data, error: null };
      return { data: null, error: r.error };
    },
    pollMs,
  );

  return {
    projects: result.data?.projects ?? ([] as Project[]),
    pagination: result.data?.pagination ?? null,
    error: result.error,
    loading: result.loading,
    refetch: result.refetch,
  };
}

// ─── Tasks ────────────────────────────────────────────────────────────────────

export function useTasks(projectId?: string, pollMs: number = 10_000) {
  const result = usePolling(
    async () => {
      const r = await fetchTasks(projectId);
      if (r.data) return { data: r.data.tasks, error: null };
      return { data: null, error: r.error };
    },
    pollMs,
  );

  return {
    tasks: result.data ?? ([] as Task[]),
    error: result.error,
    loading: result.loading,
    refetch: result.refetch,
  };
}

// ─── Health check (used by Dashboard) ─────────────────────────────────────────

export function useHealthCheck() {
  const result = usePolling(fetchHealth, 30_000);
  return {
    online: result.data !== null && result.error === null,
    loading: result.loading,
  };
}

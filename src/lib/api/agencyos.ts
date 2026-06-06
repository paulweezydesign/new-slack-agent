/**
 * AgencyOS API client
 *
 * Typed fetch wrappers for every engine API route the UI consumes.
 * All calls return `{ data, error }` tuples — never throw.
 */

import type {
  AgentsResponse,
  Agent,
  ProjectsResponse,
  Project,
  Task,
  NotificationsResponse,
} from '@/types/agencyos';

// ─── Helpers ──────────────────────────────────────────────────────────────────

type Result<T> = { data: T; error: null } | { data: null; error: string };

/**
 * Module-level cache of in-flight GET promises, keyed by URL.
 *
 * When multiple components mount simultaneously (e.g. Dashboard + AgentStatusGrid
 * both call useAgents()), they each call fetchAgents() at the same time. Without
 * deduplication this fires N parallel network requests for identical data. With
 * this cache they share a single promise — the network sees one request, and
 * each caller resolves with the same response.
 *
 * Only GETs are deduped (POST/PATCH/DELETE always go through since they mutate).
 */
const inFlight = new Map<string, Promise<Result<unknown>>>();

async function apiFetch<T>(url: string, init?: RequestInit): Promise<Result<T>> {
  const isGet = !init?.method || init.method.toUpperCase() === 'GET';

  if (isGet) {
    const existing = inFlight.get(url);
    if (existing) return existing as Promise<Result<T>>;
  }

  const work = (async (): Promise<Result<T>> => {
    try {
      const res = await fetch(url, {
        headers: { 'Content-Type': 'application/json', ...init?.headers },
        ...init,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        return { data: null, error: body.error || body.message || `HTTP ${res.status}` };
      }
      const data = (await res.json()) as T;
      return { data, error: null };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : 'Network error' };
    }
  })();

  if (isGet) {
    inFlight.set(url, work as Promise<Result<unknown>>);
    work.finally(() => {
      if (inFlight.get(url) === (work as Promise<Result<unknown>>)) {
        inFlight.delete(url);
      }
    });
  }

  return work;
}

// ─── Agents ───────────────────────────────────────────────────────────────────

export async function fetchAgents(): Promise<Result<AgentsResponse>> {
  return apiFetch<AgentsResponse>('/api/agents');
}

export async function fetchAgent(agentId: string): Promise<Result<{ agent: Agent }>> {
  return apiFetch<{ agent: Agent }>(`/api/agents/agent/${agentId}`);
}

// ─── Projects ─────────────────────────────────────────────────────────────────

export interface FetchProjectsParams {
  status?: string;
  page?: number;
  limit?: number;
  tenantId?: string;
}

export async function fetchProjects(params: FetchProjectsParams = {}): Promise<Result<ProjectsResponse>> {
  const sp = new URLSearchParams();
  if (params.status) sp.set('status', params.status);
  if (params.page) sp.set('page', String(params.page));
  if (params.limit) sp.set('limit', String(params.limit));
  if (params.tenantId) sp.set('tenantId', params.tenantId);
  const qs = sp.toString();
  return apiFetch<ProjectsResponse>(`/api/projects${qs ? `?${qs}` : ''}`);
}

export async function createProject(project: Partial<Project>): Promise<Result<{ project: Project }>> {
  return apiFetch<{ project: Project }>('/api/projects', {
    method: 'POST',
    body: JSON.stringify(project),
  });
}

// ─── Tasks (scoped to project) ────────────────────────────────────────────────
// The engine doesn't have a standalone /api/tasks route yet,
// so we use the DB API as a thin bridge. Swap URL when a dedicated route lands.

export async function fetchTasks(projectId?: string): Promise<Result<{ tasks: Task[] }>> {
  const sp = new URLSearchParams();
  if (projectId) sp.set('projectId', projectId);
  return apiFetch<{ tasks: Task[] }>(`/api/db/tasks${sp.toString() ? `?${sp}` : ''}`);
}

export async function createTask(task: Partial<Task>): Promise<Result<{ task: Task }>> {
  return apiFetch<{ task: Task }>('/api/db/tasks', {
    method: 'POST',
    body: JSON.stringify(task),
  });
}

export async function updateTask(taskId: string, updates: Partial<Task>): Promise<Result<{ task: Task }>> {
  return apiFetch<{ task: Task }>(`/api/db/tasks/${taskId}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export async function deleteTask(taskId: string): Promise<Result<{ success: boolean }>> {
  return apiFetch<{ success: boolean }>(`/api/db/tasks/${taskId}`, { method: 'DELETE' });
}

// ─── Notifications ────────────────────────────────────────────────────────────

export async function fetchNotifications(
  params: { status?: string; limit?: number; page?: number } = {},
): Promise<Result<NotificationsResponse>> {
  const sp = new URLSearchParams();
  if (params.status) sp.set('status', params.status);
  if (params.limit) sp.set('limit', String(params.limit));
  if (params.page) sp.set('page', String(params.page));
  const qs = sp.toString();
  return apiFetch<NotificationsResponse>(`/api/notifications${qs ? `?${qs}` : ''}`);
}

// ─── Health ───────────────────────────────────────────────────────────────────

export async function fetchHealth(): Promise<Result<{ status: string; timestamp: string }>> {
  return apiFetch<{ status: string; timestamp: string }>('/api/health');
}

import type {
  AgencyClients,
  GithubIssueInput,
  GithubStatusUpdate,
  GithubSyncClient,
  LinearIssueInput,
  LinearStatusUpdate,
  LinearSyncClient,
  SlackSyncClient,
  SyncResult,
} from './types';

type FetchLike = typeof fetch;
type Env = Record<string, string | undefined>;
interface HttpRequestInit {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
}

const skipped = (reason: string): SyncResult => ({ ok: false, error: reason });

const requestJson = async <T>(
  fetchImpl: FetchLike,
  url: string,
  init: HttpRequestInit,
  readData: (payload: unknown) => SyncResult
): Promise<SyncResult> => {
  try {
    const response = await fetchImpl(url, init);
    const payload = (await response.json().catch(() => ({}))) as T;
    if (!response.ok) {
      return { ok: false, error: `HTTP ${response.status}` };
    }
    return readData(payload);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Unknown sync error' };
  }
};

export const createSlackSyncClient = (options: {
  token?: string;
  fetchImpl?: FetchLike;
}): SlackSyncClient => {
  const fetchImpl = options.fetchImpl ?? fetch;

  if (!options.token) {
    return {
      postThreadMessage: async () => skipped('SLACK_BOT_TOKEN is not configured.'),
    };
  }

  return {
    postThreadMessage: async ({ channelId, threadTs, text }) =>
      requestJson<{ ok?: boolean; ts?: string; error?: string }>(
        fetchImpl,
        'https://slack.com/api/chat.postMessage',
        {
          method: 'POST',
          headers: {
            authorization: `Bearer ${options.token}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            channel: channelId,
            thread_ts: threadTs,
            text,
          }),
        },
        payload => {
          const data = payload as { ok?: boolean; ts?: string; error?: string };
          return data.ok
            ? { ok: true, externalId: data.ts }
            : { ok: false, error: data.error ?? 'Slack rejected the message.' };
        }
      ),
  };
};

export const createLinearSyncClient = (options: {
  apiKey?: string;
  teamId?: string;
  fetchImpl?: FetchLike;
}): LinearSyncClient => {
  const fetchImpl = options.fetchImpl ?? fetch;
  const apiKey = options.apiKey;
  const teamId = options.teamId;
  const missingConfig = !apiKey || !teamId;

  if (missingConfig) {
    return {
      createIssue: async () => skipped('LINEAR_API_KEY and LINEAR_TEAM_ID are required.'),
      updateIssueStatus: async () => skipped('LINEAR_API_KEY and LINEAR_TEAM_ID are required.'),
    };
  }

  const postGraphql = (query: string, variables: Record<string, unknown>, readData: (payload: unknown) => SyncResult) =>
    requestJson(fetchImpl, 'https://api.linear.app/graphql', {
      method: 'POST',
      headers: {
        authorization: apiKey,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ query, variables }),
    }, readData);

  return {
    createIssue: async (issue: LinearIssueInput) =>
      postGraphql(
        `mutation AgencyIssueCreate($input: IssueCreateInput!) {
          issueCreate(input: $input) {
            success
            issue { id identifier url }
          }
        }`,
        {
          input: {
            teamId,
            title: issue.title,
            description: `${issue.description}\n\nLabels: ${issue.labels.join(', ')}`,
          },
        },
        payload => {
          const result = payload as {
            data?: { issueCreate?: { success?: boolean; issue?: { id?: string } } };
            errors?: Array<{ message: string }>;
          };
          const issueId = result.data?.issueCreate?.issue?.id;
          return result.data?.issueCreate?.success && issueId
            ? { ok: true, externalId: issueId }
            : { ok: false, error: result.errors?.[0]?.message ?? 'Linear issue creation failed.' };
        }
      ),
    updateIssueStatus: async (update: LinearStatusUpdate) =>
      postGraphql(
        `mutation AgencyIssueComment($input: CommentCreateInput!) {
          commentCreate(input: $input) {
            success
            comment { id }
          }
        }`,
        {
          input: {
            issueId: update.externalId,
            body: `Status: ${update.status}\n\n${update.comment}`,
          },
        },
        payload => {
          const result = payload as {
            data?: { commentCreate?: { success?: boolean; comment?: { id?: string } } };
            errors?: Array<{ message: string }>;
          };
          const commentId = result.data?.commentCreate?.comment?.id;
          return result.data?.commentCreate?.success && commentId
            ? { ok: true, externalId: update.externalId }
            : { ok: false, error: result.errors?.[0]?.message ?? 'Linear status update failed.' };
        }
      ),
  };
};

export const createGithubSyncClient = (options: {
  token?: string;
  repository?: string;
  fetchImpl?: FetchLike;
}): GithubSyncClient => {
  const fetchImpl = options.fetchImpl ?? fetch;

  if (!options.token || !options.repository) {
    return {
      createIssue: async () => skipped('GITHUB_TOKEN and GITHUB_REPOSITORY are required.'),
      updateIssueStatus: async () => skipped('GITHUB_TOKEN and GITHUB_REPOSITORY are required.'),
    };
  }

  const apiUrl = `https://api.github.com/repos/${options.repository}`;
  const headers = {
    accept: 'application/vnd.github+json',
    authorization: `Bearer ${options.token}`,
    'content-type': 'application/json',
    'x-github-api-version': '2022-11-28',
  };

  return {
    createIssue: async (issue: GithubIssueInput) =>
      requestJson<{ number?: number; message?: string }>(
        fetchImpl,
        `${apiUrl}/issues`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            title: issue.title,
            body: issue.body,
            labels: issue.labels,
          }),
        },
        payload => {
          const data = payload as { number?: number; message?: string };
          return data.number
            ? { ok: true, externalId: String(data.number) }
            : { ok: false, error: data.message ?? 'GitHub issue creation failed.' };
        }
      ),
    updateIssueStatus: async (update: GithubStatusUpdate) =>
      requestJson<{ id?: number; message?: string }>(
        fetchImpl,
        `${apiUrl}/issues/${update.externalId}/comments`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            body: `Status: ${update.status}\n\n${update.comment}`,
          }),
        },
        payload => {
          const data = payload as { id?: number; message?: string };
          return data.id
            ? { ok: true, externalId: update.externalId }
            : { ok: false, error: data.message ?? 'GitHub status update failed.' };
        }
      ),
  };
};

export const createAgencyClients = (env: Env, fetchImpl?: FetchLike): AgencyClients => ({
  github: createGithubSyncClient({
    fetchImpl,
    repository: env.GITHUB_REPOSITORY,
    token: env.GITHUB_TOKEN,
  }),
  linear: createLinearSyncClient({
    apiKey: env.LINEAR_API_KEY,
    fetchImpl,
    teamId: env.LINEAR_TEAM_ID,
  }),
  slack: createSlackSyncClient({
    fetchImpl,
    token: env.SLACK_BOT_TOKEN,
  }),
});

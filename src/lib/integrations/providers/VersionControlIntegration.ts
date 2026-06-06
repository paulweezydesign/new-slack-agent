// @ts-nocheck
// Version Control Integration
// Handles GitHub, GitLab, and other version control systems

import { BaseIntegration } from '../BaseIntegration';
import { 
  APIConnectionConfig, 
  SyncResult, 
  WebhookPayload 
} from '../types';

export interface RepositoryData {
  id: string;
  name: string;
  full_name: string;
  description?: string;
  private: boolean;
  owner: string;
  default_branch: string;
  language: string;
  created_at: Date;
  updated_at: Date;
  pushed_at: Date;
  size: number;
  stars: number;
  forks: number;
  open_issues: number;
  clone_url: string;
  ssh_url: string;
  homepage?: string;
  topics: string[];
}

export interface PullRequestData {
  id: string;
  number: number;
  title: string;
  body?: string;
  state: string;
  author: string;
  assignees: string[];
  reviewers: string[];
  repository: string;
  base_branch: string;
  head_branch: string;
  created_at: Date;
  updated_at: Date;
  merged_at?: Date;
  closed_at?: Date;
  mergeable: boolean;
  commits: number;
  additions: number;
  deletions: number;
  changed_files: number;
  labels: string[];
}

export interface CommitData {
  sha: string;
  message: string;
  author: string;
  author_email: string;
  committer: string;
  committer_email: string;
  repository: string;
  branch: string;
  timestamp: Date;
  url: string;
  files_changed: number;
  additions: number;
  deletions: number;
}

export interface IssueData {
  id: string;
  number: number;
  title: string;
  body?: string;
  state: string;
  author: string;
  assignees: string[];
  repository: string;
  created_at: Date;
  updated_at: Date;
  closed_at?: Date;
  labels: string[];
  milestone?: string;
  comments: number;
}

export class VersionControlIntegration extends BaseIntegration {
  constructor(config: APIConnectionConfig) {
    super(config);
  }

  async authenticate(): Promise<boolean> {
    try {
      const response = await this.makeRequest('GET', '/user');
      return response.success;
    } catch (error) {
      console.error(`Authentication failed for ${this.config.name}:`, error);
      return false;
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      if (this.config.name.includes('github')) {
        return this.testGitHubConnection();
      }
      return false;
    } catch (error) {
      console.error(`Connection test failed for ${this.config.name}:`, error);
      return false;
    }
  }

  async syncData(): Promise<SyncResult> {
    const startTime = Date.now();
    const result: SyncResult = {
      success: false,
      recordsProcessed: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      errors: [],
      duration: 0,
      timestamp: new Date()
    };

    try {
      // Sync repositories
      const reposResult = await this.syncRepositories();
      result.recordsProcessed += reposResult.recordsProcessed;
      result.recordsCreated += reposResult.recordsCreated;
      result.recordsUpdated += reposResult.recordsUpdated;
      result.recordsSkipped += reposResult.recordsSkipped;
      result.errors.push(...reposResult.errors);

      // Sync pull requests
      const prResult = await this.syncPullRequests();
      result.recordsProcessed += prResult.recordsProcessed;
      result.recordsCreated += prResult.recordsCreated;
      result.recordsUpdated += prResult.recordsUpdated;
      result.recordsSkipped += prResult.recordsSkipped;
      result.errors.push(...prResult.errors);

      // Sync recent commits
      const commitsResult = await this.syncCommits();
      result.recordsProcessed += commitsResult.recordsProcessed;
      result.recordsCreated += commitsResult.recordsCreated;
      result.recordsUpdated += commitsResult.recordsUpdated;
      result.recordsSkipped += commitsResult.recordsSkipped;
      result.errors.push(...commitsResult.errors);

      // Sync issues
      const issuesResult = await this.syncIssues();
      result.recordsProcessed += issuesResult.recordsProcessed;
      result.recordsCreated += issuesResult.recordsCreated;
      result.recordsUpdated += issuesResult.recordsUpdated;
      result.recordsSkipped += issuesResult.recordsSkipped;
      result.errors.push(...issuesResult.errors);

      result.success = result.errors.length === 0;
      result.duration = Date.now() - startTime;

      return result;
    } catch (error) {
      result.errors.push(error instanceof Error ? error.message : 'Unknown error');
      result.duration = Date.now() - startTime;
      return result;
    }
  }

  async handleWebhook(payload: WebhookPayload): Promise<void> {
    try {
      const eventType = payload.event;
      const data = payload.data;

      switch (eventType) {
        case 'push':
          await this.handlePush(data);
          break;
        case 'pull_request':
          await this.handlePullRequest(data);
          break;
        case 'pull_request_review':
          await this.handlePullRequestReview(data);
          break;
        case 'issues':
          await this.handleIssue(data);
          break;
        case 'repository':
          await this.handleRepository(data);
          break;
        case 'release':
          await this.handleRelease(data);
          break;
        case 'workflow_run':
          await this.handleWorkflowRun(data);
          break;
        case 'deployment':
          await this.handleDeployment(data);
          break;
        default:
          console.warn(`Unhandled webhook event: ${eventType}`);
      }
    } catch (error) {
      console.error('Webhook handling failed:', error);
      throw error;
    }
  }

  async getProviderSpecificData(endpoint: string, params?: any): Promise<any> {
    try {
      const response = await this.makeRequest('GET', endpoint, params);
      return response.data;
    } catch (error) {
      console.error('Failed to get provider-specific data:', error);
      throw error;
    }
  }

  // GitHub-specific methods
  private async testGitHubConnection(): Promise<boolean> {
    try {
      const response = await this.makeRequest('GET', '/user');
      return response.success;
    } catch (error) {
      return false;
    }
  }

  private async syncRepositories(): Promise<SyncResult> {
    const result: SyncResult = {
      success: false,
      recordsProcessed: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      errors: [],
      duration: 0,
      timestamp: new Date()
    };

    try {
      const response = await this.makeRequest('GET', '/user/repos', {
        visibility: 'all',
        affiliation: 'owner,collaborator,organization_member',
        sort: 'updated',
        per_page: 100
      });

      if (response.success && response.data) {
        for (const repo of response.data) {
          try {
            const repoData: RepositoryData = {
              id: repo.id.toString(),
              name: repo.name,
              full_name: repo.full_name,
              description: repo.description,
              private: repo.private,
              owner: repo.owner.login,
              default_branch: repo.default_branch,
              language: repo.language,
              created_at: new Date(repo.created_at),
              updated_at: new Date(repo.updated_at),
              pushed_at: new Date(repo.pushed_at),
              size: repo.size,
              stars: repo.stargazers_count,
              forks: repo.forks_count,
              open_issues: repo.open_issues_count,
              clone_url: repo.clone_url,
              ssh_url: repo.ssh_url,
              homepage: repo.homepage,
              topics: repo.topics || []
            };

            await this.storeRepository(repoData);
            result.recordsProcessed++;
            result.recordsCreated++;
          } catch (error) {
            result.errors.push(`Failed to sync repository ${repo.full_name}: ${error}`);
          }
        }
      }

      result.success = result.errors.length === 0;
      return result;
    } catch (error) {
      result.errors.push(error instanceof Error ? error.message : 'Unknown error');
      return result;
    }
  }

  private async syncPullRequests(): Promise<SyncResult> {
    const result: SyncResult = {
      success: false,
      recordsProcessed: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      errors: [],
      duration: 0,
      timestamp: new Date()
    };

    try {
      // Get repositories first
      const reposResponse = await this.makeRequest('GET', '/user/repos', {
        visibility: 'all',
        affiliation: 'owner,collaborator,organization_member',
        per_page: 50
      });

      if (reposResponse.success && reposResponse.data) {
        for (const repo of reposResponse.data) {
          try {
            const prResponse = await this.makeRequest('GET', `/repos/${repo.full_name}/pulls`, {
              state: 'all',
              sort: 'updated',
              direction: 'desc',
              per_page: 50
            });

            if (prResponse.success && prResponse.data) {
              for (const pr of prResponse.data) {
                try {
                  const prData: PullRequestData = {
                    id: pr.id.toString(),
                    number: pr.number,
                    title: pr.title,
                    body: pr.body,
                    state: pr.state,
                    author: pr.user.login,
                    assignees: pr.assignees?.map((a: any) => a.login) || [],
                    reviewers: pr.requested_reviewers?.map((r: any) => r.login) || [],
                    repository: repo.full_name,
                    base_branch: pr.base.ref,
                    head_branch: pr.head.ref,
                    created_at: new Date(pr.created_at),
                    updated_at: new Date(pr.updated_at),
                    merged_at: pr.merged_at ? new Date(pr.merged_at) : undefined,
                    closed_at: pr.closed_at ? new Date(pr.closed_at) : undefined,
                    mergeable: pr.mergeable,
                    commits: pr.commits,
                    additions: pr.additions,
                    deletions: pr.deletions,
                    changed_files: pr.changed_files,
                    labels: pr.labels?.map((l: any) => l.name) || []
                  };

                  await this.storePullRequest(prData);
                  result.recordsProcessed++;
                  result.recordsCreated++;
                } catch (error) {
                  result.errors.push(`Failed to sync PR ${pr.number}: ${error}`);
                }
              }
            }
          } catch (error) {
            result.errors.push(`Failed to sync PRs for ${repo.full_name}: ${error}`);
          }
        }
      }

      result.success = result.errors.length === 0;
      return result;
    } catch (error) {
      result.errors.push(error instanceof Error ? error.message : 'Unknown error');
      return result;
    }
  }

  private async syncCommits(): Promise<SyncResult> {
    const result: SyncResult = {
      success: false,
      recordsProcessed: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      errors: [],
      duration: 0,
      timestamp: new Date()
    };

    try {
      // Get recent commits from the last 7 days
      const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      
      const reposResponse = await this.makeRequest('GET', '/user/repos', {
        visibility: 'all',
        affiliation: 'owner,collaborator,organization_member',
        per_page: 50
      });

      if (reposResponse.success && reposResponse.data) {
        for (const repo of reposResponse.data) {
          try {
            const commitsResponse = await this.makeRequest('GET', `/repos/${repo.full_name}/commits`, {
              since,
              per_page: 50
            });

            if (commitsResponse.success && commitsResponse.data) {
              for (const commit of commitsResponse.data) {
                try {
                  const commitData: CommitData = {
                    sha: commit.sha,
                    message: commit.commit.message,
                    author: commit.commit.author.name,
                    author_email: commit.commit.author.email,
                    committer: commit.commit.committer.name,
                    committer_email: commit.commit.committer.email,
                    repository: repo.full_name,
                    branch: repo.default_branch,
                    timestamp: new Date(commit.commit.committer.date),
                    url: commit.html_url,
                    files_changed: commit.stats?.total || 0,
                    additions: commit.stats?.additions || 0,
                    deletions: commit.stats?.deletions || 0
                  };

                  await this.storeCommit(commitData);
                  result.recordsProcessed++;
                  result.recordsCreated++;
                } catch (error) {
                  result.errors.push(`Failed to sync commit ${commit.sha}: ${error}`);
                }
              }
            }
          } catch (error) {
            result.errors.push(`Failed to sync commits for ${repo.full_name}: ${error}`);
          }
        }
      }

      result.success = result.errors.length === 0;
      return result;
    } catch (error) {
      result.errors.push(error instanceof Error ? error.message : 'Unknown error');
      return result;
    }
  }

  private async syncIssues(): Promise<SyncResult> {
    const result: SyncResult = {
      success: false,
      recordsProcessed: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      errors: [],
      duration: 0,
      timestamp: new Date()
    };

    try {
      const reposResponse = await this.makeRequest('GET', '/user/repos', {
        visibility: 'all',
        affiliation: 'owner,collaborator,organization_member',
        per_page: 50
      });

      if (reposResponse.success && reposResponse.data) {
        for (const repo of reposResponse.data) {
          try {
            const issuesResponse = await this.makeRequest('GET', `/repos/${repo.full_name}/issues`, {
              state: 'all',
              sort: 'updated',
              direction: 'desc',
              per_page: 50
            });

            if (issuesResponse.success && issuesResponse.data) {
              for (const issue of issuesResponse.data) {
                try {
                  // Skip pull requests (they appear in issues endpoint)
                  if (issue.pull_request) {
                    result.recordsSkipped++;
                    continue;
                  }

                  const issueData: IssueData = {
                    id: issue.id.toString(),
                    number: issue.number,
                    title: issue.title,
                    body: issue.body,
                    state: issue.state,
                    author: issue.user.login,
                    assignees: issue.assignees?.map((a: any) => a.login) || [],
                    repository: repo.full_name,
                    created_at: new Date(issue.created_at),
                    updated_at: new Date(issue.updated_at),
                    closed_at: issue.closed_at ? new Date(issue.closed_at) : undefined,
                    labels: issue.labels?.map((l: any) => l.name) || [],
                    milestone: issue.milestone?.title,
                    comments: issue.comments
                  };

                  await this.storeIssue(issueData);
                  result.recordsProcessed++;
                  result.recordsCreated++;
                } catch (error) {
                  result.errors.push(`Failed to sync issue ${issue.number}: ${error}`);
                }
              }
            }
          } catch (error) {
            result.errors.push(`Failed to sync issues for ${repo.full_name}: ${error}`);
          }
        }
      }

      result.success = result.errors.length === 0;
      return result;
    } catch (error) {
      result.errors.push(error instanceof Error ? error.message : 'Unknown error');
      return result;
    }
  }

  // Storage methods
  private async storeRepository(repoData: RepositoryData): Promise<void> {
    this.emitEvent('repository.synced', repoData);
  }

  private async storePullRequest(prData: PullRequestData): Promise<void> {
    this.emitEvent('pull_request.synced', prData);
  }

  private async storeCommit(commitData: CommitData): Promise<void> {
    this.emitEvent('commit.synced', commitData);
  }

  private async storeIssue(issueData: IssueData): Promise<void> {
    this.emitEvent('issue.synced', issueData);
  }

  // Webhook handlers
  private async handlePush(data: any): Promise<void> {
    const pushData = {
      repository: data.repository.full_name,
      ref: data.ref,
      before: data.before,
      after: data.after,
      pusher: data.pusher.name,
      commits: data.commits.map((c: any) => ({
        id: c.id,
        message: c.message,
        author: c.author.name,
        url: c.url,
        timestamp: c.timestamp
      }))
    };

    this.emitEvent('push.received', pushData);
  }

  private async handlePullRequest(data: any): Promise<void> {
    const prData = {
      action: data.action,
      number: data.number,
      pull_request: {
        id: data.pull_request.id,
        title: data.pull_request.title,
        state: data.pull_request.state,
        author: data.pull_request.user.login,
        repository: data.repository.full_name
      }
    };

    this.emitEvent('pull_request.received', prData);
  }

  private async handlePullRequestReview(data: any): Promise<void> {
    const reviewData = {
      action: data.action,
      pull_request: {
        id: data.pull_request.id,
        number: data.pull_request.number,
        title: data.pull_request.title
      },
      review: {
        id: data.review.id,
        state: data.review.state,
        author: data.review.user.login,
        body: data.review.body
      },
      repository: data.repository.full_name
    };

    this.emitEvent('pull_request_review.received', reviewData);
  }

  private async handleIssue(data: any): Promise<void> {
    const issueData = {
      action: data.action,
      issue: {
        id: data.issue.id,
        number: data.issue.number,
        title: data.issue.title,
        state: data.issue.state,
        author: data.issue.user.login
      },
      repository: data.repository.full_name
    };

    this.emitEvent('issue.received', issueData);
  }

  private async handleRepository(data: any): Promise<void> {
    const repoData = {
      action: data.action,
      repository: {
        id: data.repository.id,
        name: data.repository.name,
        full_name: data.repository.full_name,
        private: data.repository.private,
        owner: data.repository.owner.login
      }
    };

    this.emitEvent('repository.received', repoData);
  }

  private async handleRelease(data: any): Promise<void> {
    const releaseData = {
      action: data.action,
      release: {
        id: data.release.id,
        tag_name: data.release.tag_name,
        name: data.release.name,
        draft: data.release.draft,
        prerelease: data.release.prerelease,
        author: data.release.author.login
      },
      repository: data.repository.full_name
    };

    this.emitEvent('release.received', releaseData);
  }

  private async handleWorkflowRun(data: any): Promise<void> {
    const workflowData = {
      action: data.action,
      workflow_run: {
        id: data.workflow_run.id,
        name: data.workflow_run.name,
        status: data.workflow_run.status,
        conclusion: data.workflow_run.conclusion,
        branch: data.workflow_run.head_branch,
        event: data.workflow_run.event,
        actor: data.workflow_run.actor.login
      },
      repository: data.repository.full_name
    };

    this.emitEvent('workflow_run.received', workflowData);
  }

  private async handleDeployment(data: any): Promise<void> {
    const deploymentData = {
      action: data.action,
      deployment: {
        id: data.deployment.id,
        environment: data.deployment.environment,
        ref: data.deployment.ref,
        sha: data.deployment.sha,
        task: data.deployment.task,
        creator: data.deployment.creator.login
      },
      repository: data.repository.full_name
    };

    this.emitEvent('deployment.received', deploymentData);
  }

  // BaseIntegration abstract method implementations
  protected getDefaultBaseUrl(): string {
    return 'https://api.github.com';
  }

  protected async executeRequest(
    method: string,
    url: string,
    data: any,
    headers: Record<string, string>,
    timeout: number
  ): Promise<any> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        method,
        headers,
        body: data ? JSON.stringify(data) : undefined,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      const responseData = await response.json();
      
      return {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries()),
        data: responseData,
        url
      };
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  protected extractRateLimitInfo(response: any): any {
    return {
      limit: response.headers['x-ratelimit-limit'] ? parseInt(response.headers['x-ratelimit-limit']) : undefined,
      remaining: response.headers['x-ratelimit-remaining'] ? parseInt(response.headers['x-ratelimit-remaining']) : undefined,
      reset: response.headers['x-ratelimit-reset'] ? parseInt(response.headers['x-ratelimit-reset']) : undefined
    };
  }

  protected updateRateLimitInfo(response: any): void {
    const rateLimitInfo = this.extractRateLimitInfo(response);
    if (rateLimitInfo.remaining !== undefined && rateLimitInfo.remaining < 100) {
      this.emitEvent('rate_limit.low', rateLimitInfo);
    }
  }
}

export default VersionControlIntegration;

import { createAgencyProjectManager } from '../manager';
import type {
  AgencyRequest,
  AgencyPlan,
  AgencyPlanStore,
  DelegationGateway,
  GithubSyncClient,
  LinearSyncClient,
  SlackSyncClient,
  VerificationResult,
} from '../types';

const makeRequest = (text = 'Build a React dashboard with API routes'): AgencyRequest => ({
  id: 'slack-request-001',
  channelId: 'C123',
  requesterSlackUserId: 'U123',
  receivedAt: new Date('2026-06-05T12:00:00.000Z'),
  text,
  threadTs: '1710000000.000100',
});

const createHarness = () => {
  const slackMessages: Array<{ channelId: string; threadTs: string; text: string }> = [];
  const linearIssues: Array<{ title: string; description: string; labels: string[] }> = [];
  const linearUpdates: Array<{ externalId: string; status: string; comment: string }> = [];
  const githubIssues: Array<{ title: string; body: string; labels: string[] }> = [];
  const githubUpdates: Array<{ externalId: string; status: string; comment: string }> = [];
  const assignments: Array<{ taskId: string; teammateId: string }> = [];
  const returnsForFix: Array<{ taskId: string; reason: string }> = [];

  const slackClient: SlackSyncClient = {
    postThreadMessage: async message => {
      slackMessages.push(message);
      return { ok: true, externalId: `slack-${slackMessages.length}` };
    },
  };

  const linearClient: LinearSyncClient = {
    createIssue: async issue => {
      linearIssues.push(issue);
      return { ok: true, externalId: `linear-${linearIssues.length}` };
    },
    updateIssueStatus: async update => {
      linearUpdates.push(update);
      return { ok: true, externalId: update.externalId };
    },
  };

  const githubClient: GithubSyncClient = {
    createIssue: async issue => {
      githubIssues.push(issue);
      return { ok: true, externalId: `github-${githubIssues.length}` };
    },
    updateIssueStatus: async update => {
      githubUpdates.push(update);
      return { ok: true, externalId: update.externalId };
    },
  };

  const delegationGateway: DelegationGateway = {
    assignTask: async ({ task, teammate }) => {
      assignments.push({ taskId: task.id, teammateId: teammate.id });
      return {
        ok: true,
        taskId: task.id,
        teammateId: teammate.id,
        status: 'delegated',
      };
    },
    returnForFix: async ({ task, reason }) => {
      returnsForFix.push({ taskId: task.id, reason });
      return { ok: true, taskId: task.id, status: 'returned_for_fix' };
    },
  };

  const manager = createAgencyProjectManager({
    clients: { slack: slackClient, linear: linearClient, github: githubClient },
    delegationGateway,
    idFactory: prefix => `${prefix}-fixed`,
    now: () => new Date('2026-06-05T12:00:00.000Z'),
  });

  return {
    assignments,
    githubIssues,
    githubUpdates,
    linearIssues,
    linearUpdates,
    manager,
    returnsForFix,
    slackMessages,
  };
};

describe('AgencyProjectManager', () => {
  it('delegates Slack requests and syncs Slack, Linear, and GitHub', async () => {
    const harness = createHarness();

    const result = await harness.manager.handleSlackRequest(makeRequest());

    expect(result.status).toBe('delegated');
    expect(result.plan.tasks.every(task => task.status === 'delegated')).toBe(true);
    expect(harness.assignments).toHaveLength(result.plan.tasks.length);
    expect(harness.linearIssues).toHaveLength(result.plan.tasks.length);
    expect(harness.githubIssues).toHaveLength(1);
    expect(harness.slackMessages[0]?.text).toContain('Delegated');
    expect(result.syncRecords.map(record => record.platform)).toEqual(
      expect.arrayContaining(['slack', 'linear', 'github'])
    );
  });

  it('passes failed verification back to the responsible teammate and keeps systems in sync', async () => {
    const harness = createHarness();
    const intake = await harness.manager.handleSlackRequest(makeRequest());
    const implementationTask = intake.plan.tasks.find(task => task.role !== 'qa');
    const failedVerification: VerificationResult[] = [
      {
        command: 'npm test',
        passed: false,
        output: 'Expected dashboard route to return 200',
      },
    ];

    const review = await harness.manager.reviewTurnIn({
      requestId: intake.plan.requestId,
      taskId: implementationTask?.id ?? '',
      teammateId: implementationTask?.assignedTeammateId ?? '',
      summary: 'Dashboard implementation ready',
      verification: failedVerification,
    });

    expect(review.status).toBe('changes_requested');
    expect(harness.returnsForFix).toContainEqual(
      expect.objectContaining({
        taskId: implementationTask?.id,
        reason: expect.stringContaining('npm test'),
      })
    );
    expect(harness.linearUpdates.at(-1)?.status).toBe('changes_requested');
    expect(harness.githubUpdates.at(-1)?.status).toBe('changes_requested');
    expect(harness.slackMessages.at(-1)?.text).toContain('sent back for fixes');
  });

  it('escalates when a turned-in task cannot be found', async () => {
    const harness = createHarness();
    await harness.manager.handleSlackRequest(makeRequest());

    const review = await harness.manager.reviewTurnIn({
      requestId: 'slack-request-001',
      taskId: 'missing-task',
      teammateId: 'teammate-missing',
      summary: 'Done',
      verification: [],
    });

    expect(review.status).toBe('escalated');
    expect(harness.slackMessages.at(-1)?.text).toContain('I need help');
  });

  it('recovers active plans from a persistent plan store during turn-in review', async () => {
    const storedPlans = new Map<string, AgencyPlan>();
    const planStore: AgencyPlanStore = {
      getPlan: async requestId => storedPlans.get(requestId),
      savePlan: async plan => {
        storedPlans.set(plan.requestId, plan);
      },
    };
    const intakeHarness = createHarness();
    const intakeManager = createAgencyProjectManager({
      clients: {
        github: {
          createIssue: async issue => intakeHarness.githubIssues.push(issue) && { ok: true, externalId: 'github-1' },
          updateIssueStatus: async update =>
            intakeHarness.githubUpdates.push(update) && { ok: true, externalId: update.externalId },
        },
        linear: {
          createIssue: async issue =>
            intakeHarness.linearIssues.push(issue) && { ok: true, externalId: `linear-${intakeHarness.linearIssues.length}` },
          updateIssueStatus: async update =>
            intakeHarness.linearUpdates.push(update) && { ok: true, externalId: update.externalId },
        },
        slack: {
          postThreadMessage: async message =>
            intakeHarness.slackMessages.push(message) && { ok: true, externalId: 'slack-1' },
        },
      },
      idFactory: prefix => `${prefix}-stored`,
      now: () => new Date('2026-06-05T12:00:00.000Z'),
      planStore,
    });
    const intake = await intakeManager.handleSlackRequest(makeRequest());
    const task = intake.plan.tasks.find(candidate => candidate.role !== 'qa');
    const reviewHarness = createHarness();
    const reviewManager = createAgencyProjectManager({
      clients: {
        github: {
          createIssue: async () => ({ ok: true, externalId: 'unused' }),
          updateIssueStatus: async update =>
            reviewHarness.githubUpdates.push(update) && { ok: true, externalId: update.externalId },
        },
        linear: {
          createIssue: async () => ({ ok: true, externalId: 'unused' }),
          updateIssueStatus: async update =>
            reviewHarness.linearUpdates.push(update) && { ok: true, externalId: update.externalId },
        },
        slack: {
          postThreadMessage: async message =>
            reviewHarness.slackMessages.push(message) && { ok: true, externalId: 'slack-review' },
        },
      },
      planStore,
    });

    const review = await reviewManager.reviewTurnIn({
      requestId: intake.plan.requestId,
      taskId: task?.id ?? '',
      teammateId: task?.assignedTeammateId ?? '',
      summary: 'Implemented through red-green-refactor and all checks pass.',
      verification: [{ command: 'npm test', passed: true, output: 'PASS' }],
    });

    expect(review.status).toBe('accepted');
    expect(storedPlans.get(intake.plan.requestId)?.tasks.find(candidate => candidate.id === task?.id)?.status).toBe(
      'completed'
    );
    expect(reviewHarness.slackMessages.at(-1)?.text).toContain('accepted after TDD verification');
  });
});

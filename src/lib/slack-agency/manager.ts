import {
  createAgencyPlan,
  renderPlanForIssue,
  renderPlanForSlack,
} from './planner';
import type {
  AgencyClients,
  AgencyIntakeResult,
  AgencyPlan,
  AgencyRequest,
  AgencyTurnInResult,
  DelegationGateway,
  SyncPlatform,
  SyncRecord,
  SyncResult,
  Teammate,
  TurnInReview,
  VerificationResult,
  WorkTask,
} from './types';

interface CreateAgencyProjectManagerOptions {
  clients: AgencyClients;
  delegationGateway?: DelegationGateway;
  existingTeammates?: Teammate[];
  idFactory?: (prefix: string) => string;
  now?: () => Date;
  planStore?: AgencyPlanStore;
}

export interface AgencyProjectManager {
  handleSlackRequest(request: AgencyRequest): Promise<AgencyIntakeResult>;
  reviewTurnIn(review: TurnInReview): Promise<AgencyTurnInResult>;
  getPlan(requestId: string): AgencyPlan | undefined;
}

export interface AgencyPlanStore {
  getPlan(requestId: string): Promise<AgencyPlan | undefined>;
  savePlan(plan: AgencyPlan): Promise<void>;
}

const toSyncRecord = (
  platform: SyncPlatform,
  action: string,
  result: SyncResult,
  taskId?: string
): SyncRecord => ({
  platform,
  action,
  status: result.ok ? 'synced' : result.error?.includes('required') || result.error?.includes('configured') ? 'skipped' : 'failed',
  externalId: result.externalId,
  taskId,
  message: result.error,
});

const createInMemoryDelegationGateway = (): DelegationGateway => ({
  assignTask: async ({ task, teammate }) => ({
    ok: true,
    status: 'delegated',
    taskId: task.id,
    teammateId: teammate.id,
  }),
  returnForFix: async ({ task, teammate }) => ({
    ok: true,
    status: 'returned_for_fix',
    taskId: task.id,
    teammateId: teammate?.id,
  }),
});

const failedVerification = (verification: VerificationResult[]) =>
  verification.filter(result => !result.passed);

const formatVerificationFailure = (verification: VerificationResult[]) =>
  failedVerification(verification)
    .map(result => `${result.command}${result.output ? `: ${result.output}` : ''}`)
    .join('\n');

const updateTask = (plan: AgencyPlan, taskId: string, update: (task: WorkTask) => WorkTask): AgencyPlan => ({
  ...plan,
  tasks: plan.tasks.map(task => (task.id === taskId ? update(task) : task)),
});

const syncTaskStatus = async (
  clients: AgencyClients,
  plan: AgencyPlan,
  task: WorkTask,
  status: string,
  comment: string
): Promise<SyncRecord[]> => {
  const linearRecord = task.externalIds?.linear
    ? toSyncRecord(
        'linear',
        'task_status_update',
        await clients.linear.updateIssueStatus({
          comment,
          externalId: task.externalIds.linear,
          status,
        }),
        task.id
      )
    : toSyncRecord('linear', 'task_status_update', { ok: false, error: 'No Linear issue for task.' }, task.id);

  const githubRecord = plan.externalIds?.github
    ? toSyncRecord(
        'github',
        'task_status_update',
        await clients.github.updateIssueStatus({
          comment: `${task.title}\n\n${comment}`,
          externalId: plan.externalIds.github,
          status,
        }),
        task.id
      )
    : toSyncRecord('github', 'task_status_update', { ok: false, error: 'No GitHub issue for plan.' }, task.id);

  const slackRecord = toSyncRecord(
    'slack',
    'thread_update',
    await clients.slack.postThreadMessage({
      channelId: plan.channelId,
      threadTs: plan.threadTs,
      text: comment,
    }),
    task.id
  );

  return [linearRecord, githubRecord, slackRecord];
};

export const createAgencyProjectManager = ({
  clients,
  delegationGateway = createInMemoryDelegationGateway(),
  existingTeammates = [],
  idFactory = (prefix: string) => `${prefix}-${Date.now()}`,
  now = () => new Date(),
  planStore,
}: CreateAgencyProjectManagerOptions): AgencyProjectManager => {
  const plans = new Map<string, AgencyPlan>();

  const savePlan = async (plan: AgencyPlan) => {
    plans.set(plan.requestId, plan);
    await planStore?.savePlan(plan);
  };

  const readPlan = async (requestId: string) => plans.get(requestId) ?? planStore?.getPlan(requestId);

  const handleSlackRequest = async (request: AgencyRequest): Promise<AgencyIntakeResult> => {
    const initialPlan = createAgencyPlan(request, {
      existingTeammates,
      idFactory,
      now,
    });

    const linearRecords: SyncRecord[] = [];
    const tasksWithLinearIds: WorkTask[] = [];

    for (const task of initialPlan.tasks) {
      const result = await clients.linear.createIssue({
        title: task.title,
        description: task.description,
        labels: ['agency', task.role, task.priority],
      });
      linearRecords.push(toSyncRecord('linear', 'task_create', result, task.id));
      tasksWithLinearIds.push({
        ...task,
        externalIds: {
          ...task.externalIds,
          ...(result.externalId ? { linear: result.externalId } : {}),
        },
      });
    }

    const planWithLinearIds = {
      ...initialPlan,
      tasks: tasksWithLinearIds,
    };

    const githubResult = await clients.github.createIssue({
      title: `Agency request: ${planWithLinearIds.title}`,
      body: renderPlanForIssue(planWithLinearIds),
      labels: ['agency', 'project-manager'],
    });
    const githubRecord = toSyncRecord('github', 'plan_create', githubResult);

    const planWithGithubId = {
      ...planWithLinearIds,
      externalIds: {
        ...planWithLinearIds.externalIds,
        ...(githubResult.externalId ? { github: githubResult.externalId } : {}),
      },
    };

    const delegatedTasks: WorkTask[] = [];
    const delegationRecords: SyncRecord[] = [];

    for (const task of planWithGithubId.tasks) {
      const teammate = planWithGithubId.teammates.find(candidate => candidate.id === task.assignedTeammateId);

      if (!teammate) {
        delegatedTasks.push({ ...task, status: 'blocked' });
        delegationRecords.push({
          platform: 'slack',
          action: 'delegation',
          status: 'failed',
          taskId: task.id,
          message: `No teammate available for ${task.role}.`,
        });
        continue;
      }

      const receipt = await delegationGateway.assignTask({ plan: planWithGithubId, task, teammate });
      delegatedTasks.push({
        ...task,
        status: receipt.ok ? 'delegated' : 'blocked',
      });
      delegationRecords.push({
        platform: 'slack',
        action: 'delegation',
        status: receipt.ok ? 'synced' : 'failed',
        taskId: task.id,
        message: receipt.error,
      });
    }

    const finalPlan: AgencyPlan = {
      ...planWithGithubId,
      tasks: delegatedTasks,
      escalations: [
        ...planWithGithubId.escalations,
        ...delegatedTasks
          .filter(task => task.status === 'blocked')
          .map(task => ({
            reason: `No teammate or tool path is ready for ${task.title}.`,
            requiredFrom: 'operator' as const,
            taskId: task.id,
          })),
      ],
    };

    const slackRecord = toSyncRecord(
      'slack',
      'thread_intake',
      await clients.slack.postThreadMessage({
        channelId: finalPlan.channelId,
        threadTs: finalPlan.threadTs,
        text: renderPlanForSlack(finalPlan),
      })
    );

    const syncRecords = [...linearRecords, githubRecord, ...delegationRecords, slackRecord];
    await savePlan(finalPlan);

    return {
      plan: finalPlan,
      status: finalPlan.escalations.length > 0 ? 'escalated' : 'delegated',
      syncRecords,
    };
  };

  const reviewTurnIn = async (review: TurnInReview): Promise<AgencyTurnInResult> => {
    const plan = await readPlan(review.requestId);

    if (!plan) {
      return {
        status: 'escalated',
        syncRecords: [],
        message: `I need help: request ${review.requestId} is not in the active agency queue.`,
      };
    }

    const task = plan.tasks.find(candidate => candidate.id === review.taskId);
    const teammate = plan.teammates.find(candidate => candidate.id === review.teammateId);

    if (!task) {
      const message = `I need help: task ${review.taskId} was turned in, but I cannot match it to the active plan.`;
      const slackRecord = toSyncRecord(
        'slack',
        'escalation',
        await clients.slack.postThreadMessage({
          channelId: plan.channelId,
          threadTs: plan.threadTs,
          text: message,
        })
      );

      return { plan, status: 'escalated', syncRecords: [slackRecord], message };
    }

    const failures = failedVerification(review.verification);

    if (failures.length > 0) {
      const reason = `Verification failed:\n${formatVerificationFailure(review.verification)}`;
      await delegationGateway.returnForFix({ plan, reason, task, teammate });
      const updatedPlan = updateTask(plan, task.id, currentTask => ({
        ...currentTask,
        attempt: currentTask.attempt + 1,
        status: 'changes_requested',
      }));
      await savePlan(updatedPlan);

      const message = `${task.title} was sent back for fixes.\n\n${reason}`;
      const syncRecords = await syncTaskStatus(clients, updatedPlan, task, 'changes_requested', message);

      return {
        plan: updatedPlan,
        status: 'changes_requested',
        syncRecords,
        message,
      };
    }

    const updatedPlan = updateTask(plan, task.id, currentTask => ({
      ...currentTask,
      status: 'completed',
    }));
    await savePlan(updatedPlan);

    const message = `${task.title} accepted after TDD verification.\n\n${review.summary}`;
    const syncRecords = await syncTaskStatus(clients, updatedPlan, task, 'completed', message);

    return {
      plan: updatedPlan,
      status: 'accepted',
      syncRecords,
      message,
    };
  };

  return {
    getPlan: requestId => plans.get(requestId),
    handleSlackRequest,
    reviewTurnIn,
  };
};

export const createDefaultDelegationGateway = createInMemoryDelegationGateway;

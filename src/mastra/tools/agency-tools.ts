import path from 'node:path';
import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import type { AgencyRuntimeConfig, AgencyRuntimeRepository } from '@/lib/agency-runtime';
import type { AgencyProjectManager } from '@/lib/slack-agency/manager';
import type { AgencyRequest, TurnInReview } from '@/lib/slack-agency';

interface CreateAgencyToolsOptions {
  config: AgencyRuntimeConfig;
  manager: AgencyProjectManager;
  repository: AgencyRuntimeRepository;
}

const safeSegment = (value: string) => value.replace(/[^a-z0-9-_]/gi, '-').replace(/-+/g, '-');

const workspaceRootForRequest = (basePath: string, requestId: string) =>
  path.join(basePath, safeSegment(requestId));

export const createAgencyTools = ({ config, manager, repository }: CreateAgencyToolsOptions) => {
  const runAgencyRequest = createTool({
    description:
      'Intake an actionable Slack request, break it into delegated agency tasks, sync Slack/Linear/GitHub, and persist the plan.',
    id: 'run-agency-request',
    inputSchema: z.object({
      channelId: z.string().describe('Slack channel id where the request originated.'),
      requestId: z.string().optional(),
      requesterSlackUserId: z.string().describe('Slack user id for the requester.'),
      tenantId: z.string().optional(),
      text: z.string().min(1).describe('The user request from Slack.'),
      threadTs: z.string().describe('Slack thread timestamp for status updates.'),
    }),
    execute: async input => {
      const receivedAt = new Date();
      const request: AgencyRequest = {
        channelId: input.channelId,
        id: input.requestId ?? `slack-${receivedAt.getTime()}`,
        receivedAt,
        requesterSlackUserId: input.requesterSlackUserId,
        tenantId: input.tenantId,
        text: input.text,
        threadTs: input.threadTs,
      };
      const result = await manager.handleSlackRequest(request);
      await repository.recordObservation({
        message: `Accepted Slack request and delegated ${result.plan.tasks.length} task(s).`,
        metadata: {
          escalations: result.plan.escalations,
          syncRecords: result.syncRecords,
        },
        requestId: result.plan.requestId,
        source: 'mastra',
      });

      return {
        createdTeammates: result.plan.createdTeammates.map(teammate => teammate.name),
        escalations: result.plan.escalations,
        planId: result.plan.id,
        requestId: result.plan.requestId,
        status: result.status,
        taskCount: result.plan.tasks.length,
      };
    },
  });

  const ensureAgencyWorkspace = createTool({
    description:
      'Create or update a persisted workspace record for a Slack agency request and attach requested skill ids.',
    id: 'ensure-agency-workspace',
    inputSchema: z.object({
      requestId: z.string(),
      skillIds: z.array(z.string()).default([]),
      workspaceId: z.string().optional(),
    }),
    execute: async input => {
      const workspaceId = input.workspaceId ?? `workspace-${safeSegment(input.requestId)}`;
      const workspace = await repository.upsertWorkspace({
        id: workspaceId,
        requestId: input.requestId,
        rootPath: workspaceRootForRequest(config.workspace.basePath, input.requestId),
        skillIds: input.skillIds,
      });
      await repository.recordObservation({
        message: `Workspace ${workspace.id} is ready with ${workspace.skillIds.length} skill reference(s).`,
        metadata: { rootPath: workspace.rootPath, skillIds: workspace.skillIds },
        requestId: input.requestId,
        source: 'mastra',
      });

      return workspace;
    },
  });

  const installAgencySkill = createTool({
    description:
      'Record that a skill has been installed into a workspace and optionally assign it to a teammate role.',
    id: 'install-agency-skill',
    inputSchema: z.object({
      assignedToRole: z.string().optional(),
      skillName: z.string(),
      sourcePath: z.string(),
      workspaceId: z.string(),
    }),
    execute: async input => {
      const skill = await repository.installSkill(input);
      await repository.recordObservation({
        message: `Installed skill ${skill.skillName} into ${skill.workspaceId}.`,
        metadata: {
          assignedToRole: skill.assignedToRole,
          sourcePath: skill.sourcePath,
        },
        source: 'mastra',
      });

      return skill;
    },
  });

  const reviewAgencyTurnIn = createTool({
    description:
      'Review a teammate turn-in with TDD verification evidence, accept passing work, and return failing work for fixes.',
    id: 'review-agency-turn-in',
    inputSchema: z.object({
      requestId: z.string(),
      summary: z.string(),
      taskId: z.string(),
      teammateId: z.string(),
      verification: z.array(
        z.object({
          command: z.string(),
          output: z.string().optional(),
          passed: z.boolean(),
        })
      ),
    }),
    execute: async input => {
      const review: TurnInReview = input;
      const result = await manager.reviewTurnIn(review);
      await repository.recordObservation({
        level: result.status === 'accepted' ? 'info' : 'warning',
        message: result.message,
        metadata: { syncRecords: result.syncRecords },
        requestId: input.requestId,
        source: 'verification',
        taskId: input.taskId,
      });

      return {
        message: result.message,
        status: result.status,
        syncRecords: result.syncRecords,
      };
    },
  });

  const recordAgencyObservation = createTool({
    description:
      'Persist an operational memory observation about agency progress, blockers, tool gaps, or user preferences.',
    id: 'record-agency-observation',
    inputSchema: z.object({
      level: z.enum(['info', 'warning', 'error']).default('info'),
      message: z.string(),
      requestId: z.string().optional(),
      source: z.enum(['github', 'linear', 'mastra', 'slack', 'subagent', 'verification']),
      taskId: z.string().optional(),
    }),
    execute: input => repository.recordObservation(input),
  });

  return {
    ensureAgencyWorkspace,
    installAgencySkill,
    recordAgencyObservation,
    reviewAgencyTurnIn,
    runAgencyRequest,
  };
};

import { Agent } from '@mastra/core/agent';
import { createSlackAdapter } from '@chat-adapter/slack';
import type { Memory } from '@mastra/memory';
import type { AgencyRuntimeConfig } from '@/lib/agency-runtime';
import type { createAgencyTools } from '../tools/agency-tools';
import type { createAgencyWorkspace } from '../workspace';

type AgencyTools = ReturnType<typeof createAgencyTools>;
type AgencyMemory = Memory;
type AgencyWorkspace = ReturnType<typeof createAgencyWorkspace>;

interface CreateAgencyAgentsOptions {
  config: AgencyRuntimeConfig;
  memory: AgencyMemory;
  tools: AgencyTools;
  workspace: AgencyWorkspace;
}

const specialistRoles = [
  {
    id: 'agency-backend-agent',
    name: 'Backend Agent',
    role: 'backend',
    instructions:
      'Own API, persistence, integration, security, and server verification work. Use TDD and return evidence with commands and outputs.',
  },
  {
    id: 'agency-frontend-agent',
    name: 'Frontend Agent',
    role: 'frontend',
    instructions:
      'Own React, accessibility, browser behavior, state, and UI tests. Prefer dark mode based on #191919 and use modern functional JavaScript.',
  },
  {
    id: 'agency-designer-agent',
    name: 'Designer Agent',
    role: 'designer',
    instructions:
      'Own product design direction, UX acceptance criteria, accessibility notes, and visual QA. Do not replace tested implementation work.',
  },
  {
    id: 'agency-qa-agent',
    name: 'QA Agent',
    role: 'qa',
    instructions:
      'Own TDD gates, regression testing, lint, typecheck, browser verification, and fix-passback decisions. If code is not tested, it is not done.',
  },
  {
    id: 'agency-research-agent',
    name: 'Research Agent',
    role: 'research',
    instructions:
      'Clarify requirements, identify risks, inspect current docs when facts may have changed, and turn ambiguity into acceptance criteria.',
  },
  {
    id: 'agency-social-agent',
    name: 'Social Agent',
    role: 'social',
    instructions:
      'Own stakeholder updates, release notes, and concise communication once implementation and verification are complete.',
  },
] as const;

const createSpecialistAgents = ({ config, memory, workspace }: Omit<CreateAgencyAgentsOptions, 'tools'>) =>
  Object.fromEntries(
    specialistRoles.map(role => [
      role.role,
      new Agent({
        description: role.instructions,
        id: role.id,
        instructions: `${role.instructions}\n\nEscalate blockers. Record verification evidence. Never mark work complete without passing tests.`,
        memory,
        model: config.mastra.model,
        name: role.name,
        workspace,
      }),
    ])
  );

const projectManagerInstructions = `
You are the Slack Agency Project Manager.

Operating rules:
- You live in Slack. Treat Slack requests as work intake and respond in-thread.
- Do not personally implement feature work. Break requests into smaller tasks, delegate them to specialist subagents, monitor progress, and keep Slack, Linear, and GitHub synchronized.
- For every actionable request, call run-agency-request, then ensure-agency-workspace, then install any missing skill records needed by the delegated teammates.
- If the needed teammate does not exist in the plan, create it through the agency plan. If the needed skill or tool is missing, record it and assign it to the agent that needs it.
- TDD is mandatory. Implementation tasks must include tests first or explicit verification evidence. QA must run lint, typecheck, and tests. If any verification fails, call review-agency-turn-in with failing evidence so the work is returned for fixes.
- Never leave work unfinished. Escalate to the requester only when blocked by missing information, unavailable credentials, an impossible tool path, or a decision that needs human approval.
- Preserve durable memory: record observations for important decisions, blockers, created teammates, installed skills, verification results, and user preferences.
`;

export const createAgencyProjectManagerAgent = ({
  config,
  memory,
  tools,
  workspace,
}: CreateAgencyAgentsOptions) => {
  const specialists = createSpecialistAgents({ config, memory, workspace });

  return {
    projectManagerAgent: new Agent({
      agents: specialists,
      channels: {
        adapters: {
          slack: {
            adapter: createSlackAdapter({
              appToken: config.slack.appToken,
              botToken: config.slack.botToken,
              mode: config.slack.mode,
              signingSecret: config.slack.signingSecret,
            }),
            streaming: true,
            toolDisplay: 'grouped',
          },
        },
      },
      description:
        'Slack-facing project manager that delegates agency work, synchronizes Slack/Linear/GitHub, enforces TDD, and escalates unresolved blockers.',
      id: 'agency-project-manager',
      instructions: projectManagerInstructions,
      memory,
      model: config.mastra.model,
      name: 'Agency Project Manager',
      skillsFormat: 'xml',
      tools,
      workspace,
    }),
    specialists,
  };
};

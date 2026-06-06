import type {
  AgencyPlan,
  AgencyRequest,
  AgencyRole,
  Escalation,
  Teammate,
  ToolAssignment,
  WorkTask,
} from './types';

interface CreateAgencyPlanOptions {
  existingTeammates?: Teammate[];
  idFactory?: (prefix: string) => string;
  now?: () => Date;
}

const roleCapabilities: Record<AgencyRole, string[]> = {
  backend: ['api-design', 'data-modeling', 'integrations', 'security'],
  designer: ['product-design', 'accessibility', 'interaction-design'],
  frontend: ['react', 'nextjs', 'state-management', 'accessibility'],
  qa: ['test-driven-development', 'verification', 'regression-testing'],
  research: ['requirements-analysis', 'technical-research', 'risk-discovery'],
  social: ['launch-communications', 'stakeholder-updates'],
};

const baseTools: ToolAssignment[] = [
  {
    name: 'slack',
    purpose: 'Keep the originating Slack thread updated with assignments, blockers, and outcomes.',
    requiredEnvVars: ['SLACK_BOT_TOKEN'],
  },
  {
    name: 'linear',
    purpose: 'Mirror delegated tasks, status, and blockers in Linear.',
    requiredEnvVars: ['LINEAR_API_KEY', 'LINEAR_TEAM_ID'],
  },
  {
    name: 'github',
    purpose: 'Mirror implementation scope, pull request status, and verification notes in GitHub.',
    requiredEnvVars: ['GITHUB_TOKEN', 'GITHUB_REPOSITORY'],
  },
];

const testRunnerTool: ToolAssignment = {
  name: 'test-runner',
  purpose: 'Run lint, typecheck, unit tests, and any task-specific verification before work is accepted.',
  requiredEnvVars: [],
};

const roleKeywords: Array<{ role: AgencyRole; keywords: string[] }> = [
  {
    role: 'frontend',
    keywords: ['ui', 'ux', 'react', 'component', 'dashboard', 'page', 'frontend', 'browser'],
  },
  {
    role: 'backend',
    keywords: [
      'api',
      'auth',
      'database',
      'server',
      'backend',
      'webhook',
      'slack',
      'linear',
      'github',
      'integration',
      'agent',
    ],
  },
  {
    role: 'designer',
    keywords: ['design', 'wireframe', 'prototype', 'brand', 'visual'],
  },
  {
    role: 'research',
    keywords: ['research', 'investigate', 'audit', 'compare', 'discover'],
  },
  {
    role: 'social',
    keywords: ['launch', 'announcement', 'social', 'marketing', 'campaign'],
  },
];

const taskCopy: Record<AgencyRole, { title: string; description: string }> = {
  backend: {
    title: 'Implement backend and integration work',
    description:
      'Own APIs, persistence, external service integration, security checks, and server-side tests.',
  },
  designer: {
    title: 'Prepare product design direction',
    description:
      'Own interaction design, accessibility notes, and visual acceptance criteria for implementation.',
  },
  frontend: {
    title: 'Implement frontend experience',
    description:
      'Own user-facing screens, client behavior, state handling, accessibility, and component tests.',
  },
  qa: {
    title: 'Verify delivered work with TDD gates',
    description:
      'Review the implementation, run verification commands, require fixes when checks fail, and record evidence.',
  },
  research: {
    title: 'Clarify requirements and technical risks',
    description:
      'Turn ambiguity into acceptance criteria, surface unknowns, and identify risks before implementation.',
  },
  social: {
    title: 'Prepare stakeholder communication',
    description:
      'Create release notes or stakeholder updates once the work is verified and ready to share.',
  },
};

const unique = <T>(items: T[]) => [...new Set(items)];

const normalizeText = (text: string) => text.trim().replace(/\s+/g, ' ');

const titleFromRequest = (text: string) => {
  const words = normalizeText(text).split(' ').slice(0, 5).join(' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const detectRoles = (text: string): AgencyRole[] => {
  const normalized = normalizeText(text).toLowerCase();
  const matchedRoles = roleKeywords
    .filter(({ keywords }) => keywords.some(keyword => normalized.includes(keyword)))
    .map(({ role }) => role);

  const implementationRoles = matchedRoles.length > 0 ? matchedRoles : (['research', 'backend'] as AgencyRole[]);
  return unique([...implementationRoles, 'qa']);
};

const priorityFromRequest = (text: string) => {
  const normalized = text.toLowerCase();
  if (/\b(critical|urgent|asap|production down|blocked)\b/.test(normalized)) return 'critical';
  if (/\b(soon|important|high priority)\b/.test(normalized)) return 'high';
  return 'high';
};

const toolsForRole = (role: AgencyRole) =>
  unique([
    ...baseTools,
    testRunnerTool,
    ...(role === 'designer'
      ? [
          {
            name: 'design-review',
            purpose: 'Capture design acceptance criteria and accessibility notes.',
            requiredEnvVars: [],
          },
        ]
      : []),
  ]);

const createTeammate = (role: AgencyRole, idFactory: (prefix: string) => string, now: () => Date): Teammate => ({
  id: idFactory(`teammate-${role}`),
  name: `${role
    .split('-')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')} Agent`,
  role,
  capabilities: roleCapabilities[role],
  tools: toolsForRole(role),
  createdAt: now(),
});

const ensureTeammates = (
  roles: AgencyRole[],
  existingTeammates: Teammate[],
  idFactory: (prefix: string) => string,
  now: () => Date
) => {
  const existingByRole = new Map(existingTeammates.map(teammate => [teammate.role, teammate]));
  const createdTeammates = roles
    .filter(role => !existingByRole.has(role))
    .map(role => createTeammate(role, idFactory, now));
  const createdByRole = new Map(createdTeammates.map(teammate => [teammate.role, teammate]));

  const teammates = roles.map(role => existingByRole.get(role) ?? createdByRole.get(role)).filter(Boolean) as Teammate[];

  return { teammates, createdTeammates };
};

const needsClarification = (text: string) => {
  const normalized = normalizeText(text).toLowerCase();
  const words = normalized.split(' ').filter(Boolean);
  return words.length < 5 || ['make it better', 'fix it', 'do this', 'help'].includes(normalized);
};

const createEscalations = (request: AgencyRequest): Escalation[] =>
  needsClarification(request.text)
    ? [
        {
          reason: 'Request needs clearer acceptance criteria before work can be completed.',
          requiredFrom: 'requester',
        },
      ]
    : [];

const createTasks = (
  request: AgencyRequest,
  roles: AgencyRole[],
  teammates: Teammate[],
  idFactory: (prefix: string) => string
): WorkTask[] => {
  const implementationRoles = roles.filter(role => role !== 'qa');
  const implementationTaskIds = implementationRoles.map(role => `${request.id}-${role}`);
  const teammateByRole = new Map(teammates.map(teammate => [teammate.role, teammate]));
  const priority = priorityFromRequest(request.text);

  const implementationTasks = implementationRoles.map((role): WorkTask => ({
    id: `${request.id}-${role}`,
    title: taskCopy[role].title,
    description: `${taskCopy[role].description}\n\nOriginal Slack request: ${request.text}`,
    role,
    priority,
    requiredSkills: roleCapabilities[role],
    dependencies: [],
    qualityGate: {
      requiresTests: true,
      verificationCommands: ['npm run lint', 'npm run type-check', 'npm test'],
    },
    status: 'queued',
    tools: toolsForRole(role),
    attempt: 1,
    assignedTeammateId: teammateByRole.get(role)?.id,
  }));

  const qaTask: WorkTask = {
    id: idFactory(`${request.id}-qa`),
    title: taskCopy.qa.title,
    description: `${taskCopy.qa.description}\n\nVerify every delegated task for: ${request.text}`,
    role: 'qa',
    priority,
    requiredSkills: roleCapabilities.qa,
    dependencies: implementationTaskIds,
    qualityGate: {
      requiresTests: true,
      verificationCommands: ['npm run lint', 'npm run type-check', 'npm test'],
    },
    status: 'queued',
    tools: toolsForRole('qa'),
    attempt: 1,
    assignedTeammateId: teammateByRole.get('qa')?.id,
  };

  return [...implementationTasks, qaTask];
};

export const createAgencyPlan = (
  request: AgencyRequest,
  options: CreateAgencyPlanOptions = {}
): AgencyPlan => {
  const now = options.now ?? (() => new Date());
  const idFactory = options.idFactory ?? ((prefix: string) => `${prefix}-${Date.now()}`);
  const roles = detectRoles(request.text);
  const { teammates, createdTeammates } = ensureTeammates(
    roles,
    options.existingTeammates ?? [],
    idFactory,
    now
  );

  return {
    id: idFactory('agency-plan'),
    requestId: request.id,
    title: titleFromRequest(request.text),
    summary: `Project manager will coordinate ${roles.length} specialist roles, keep Slack, Linear, and GitHub synchronized, and require TDD verification before acceptance.`,
    requesterSlackUserId: request.requesterSlackUserId,
    channelId: request.channelId,
    threadTs: request.threadTs,
    createdAt: now(),
    tasks: createTasks(request, roles, teammates, idFactory),
    teammates,
    createdTeammates,
    syncTargets: ['slack', 'linear', 'github'],
    escalations: createEscalations(request),
  };
};

export const renderPlanForSlack = (plan: AgencyPlan) => {
  const taskLines = plan.tasks
    .map(task => `- ${task.title} -> ${task.assignedTeammateId ?? task.role} (${task.status})`)
    .join('\n');
  const escalationText =
    plan.escalations.length > 0
      ? `\n\nEscalations:\n${plan.escalations.map(item => `- ${item.reason}`).join('\n')}`
      : '';

  return `Delegated *${plan.title}*.\n\n${plan.summary}\n\nTasks:\n${taskLines}${escalationText}`;
};

export const renderPlanForIssue = (plan: AgencyPlan) => {
  const taskLines = plan.tasks
    .map(
      task =>
        `- [ ] ${task.title} (${task.role})\n  - Assignee: ${task.assignedTeammateId ?? 'unassigned'}\n  - Verification: ${task.qualityGate.verificationCommands.join(', ')}`
    )
    .join('\n');

  return `Requested by Slack user <@${plan.requesterSlackUserId}>.\n\n${plan.summary}\n\n${taskLines}`;
};

import { createAgencyPlan } from '../planner';
import type { AgencyRequest } from '../types';

const baseRequest: AgencyRequest = {
  id: 'slack-request-001',
  channelId: 'C123',
  requesterSlackUserId: 'U123',
  receivedAt: new Date('2026-06-05T12:00:00.000Z'),
  text: 'Build an authenticated React dashboard with API routes and database persistence',
  threadTs: '1710000000.000100',
};

describe('createAgencyPlan', () => {
  it('breaks a Slack request into delegated implementation and QA tasks', () => {
    const plan = createAgencyPlan(baseRequest);

    expect(plan.title).toBe('Build an authenticated React dashboard');
    expect(plan.tasks.map(task => task.role)).toEqual(
      expect.arrayContaining(['frontend', 'backend', 'qa'])
    );
    expect(plan.tasks.map(task => task.role)).not.toContain('project-manager');
    expect(plan.tasks.every(task => task.qualityGate.requiresTests)).toBe(true);
    expect(plan.tasks.every(task => task.status === 'queued')).toBe(true);
  });

  it('creates missing teammates and assigns the tools each role needs', () => {
    const plan = createAgencyPlan(baseRequest, {
      existingTeammates: [
        {
          id: 'teammate-frontend',
          name: 'Frontend Agent',
          role: 'frontend',
          capabilities: ['react'],
          tools: [],
          createdAt: new Date('2026-06-05T11:00:00.000Z'),
        },
      ],
    });

    expect(plan.teammates.find(teammate => teammate.role === 'frontend')?.id).toBe(
      'teammate-frontend'
    );
    expect(plan.createdTeammates.map(teammate => teammate.role)).toEqual(
      expect.arrayContaining(['backend', 'qa'])
    );
    expect(plan.tasks.flatMap(task => task.tools.map(tool => tool.name))).toEqual(
      expect.arrayContaining(['github', 'linear', 'slack', 'test-runner'])
    );
  });

  it('escalates vague requests that need acceptance criteria before delegation can finish', () => {
    const plan = createAgencyPlan({
      ...baseRequest,
      text: 'make it better',
    });

    expect(plan.escalations).toContainEqual(
      expect.objectContaining({
        reason: 'Request needs clearer acceptance criteria before work can be completed.',
        requiredFrom: 'requester',
      })
    );
  });
});

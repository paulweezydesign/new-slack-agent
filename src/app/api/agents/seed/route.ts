import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { setAgent, getAllAgents } from '@/lib/services/agentService';

/**
 * POST /api/agents/seed
 *
 * Bootstrap the 8 core PW Design agency agents.
 * Requires authenticated session (owner/admin).
 * Idempotent — skips agents that already exist.
 */

interface AgentSeed {
  agentId: string;
  name: string;
  type: string;
  teamRole: string;
  capabilities: string[];
  status: 'ready' | 'idle';
}

const AGENCY_AGENTS: AgentSeed[] = [
  {
    agentId: 'pw-agent-pm',
    name: 'Project Manager',
    type: 'project-manager',
    teamRole: 'lead',
    status: 'ready',
    capabilities: [
      'Sprint planning & backlog grooming',
      'Task assignment & workload balancing',
      'Timeline estimation & milestone tracking',
      'Client communication & status reports',
      'Risk assessment & mitigation',
    ],
  },
  {
    agentId: 'pw-agent-frontend',
    name: 'Frontend Engineer',
    type: 'frontend',
    teamRole: 'engineer',
    status: 'ready',
    capabilities: [
      'React / Next.js development',
      'UI component architecture',
      'Tailwind CSS & responsive design',
      'Performance optimization & Core Web Vitals',
      'Accessibility (WCAG 2.1) compliance',
    ],
  },
  {
    agentId: 'pw-agent-backend',
    name: 'Backend Engineer',
    type: 'backend',
    teamRole: 'engineer',
    status: 'ready',
    capabilities: [
      'Node.js / Express / Next.js API routes',
      'MongoDB & database schema design',
      'REST & GraphQL API architecture',
      'Authentication & authorization systems',
      'Server-side performance tuning',
    ],
  },
  {
    agentId: 'pw-agent-designer',
    name: 'UI/UX Designer',
    type: 'designer',
    teamRole: 'creative',
    status: 'ready',
    capabilities: [
      'Figma design systems & prototyping',
      'Brand identity & visual language',
      'User research & persona development',
      'Interaction design & micro-animations',
      'Design-to-code handoff & QA',
    ],
  },
  {
    agentId: 'pw-agent-qa',
    name: 'QA Engineer',
    type: 'qa',
    teamRole: 'quality',
    status: 'ready',
    capabilities: [
      'End-to-end test automation (Playwright)',
      'Unit & integration testing',
      'Cross-browser & device testing',
      'Performance & load testing',
      'Bug triage & regression tracking',
    ],
  },
  {
    agentId: 'pw-agent-research',
    name: 'Research Analyst',
    type: 'research',
    teamRole: 'analyst',
    status: 'ready',
    capabilities: [
      'Technology evaluation & stack selection',
      'Competitive analysis & market research',
      'SEO strategy & content optimization',
      'Analytics integration & KPI tracking',
      'Best practice documentation',
    ],
  },
  {
    agentId: 'pw-agent-social',
    name: 'Social & Content',
    type: 'social',
    teamRole: 'marketing',
    status: 'ready',
    capabilities: [
      'Social media strategy & scheduling',
      'Copywriting & content creation',
      'Brand voice & messaging guidelines',
      'Campaign analytics & ROI tracking',
      'Community engagement & growth',
    ],
  },
  {
    agentId: 'pw-agent-coordinator',
    name: 'Team Coordinator',
    type: 'coordinator',
    teamRole: 'operations',
    status: 'ready',
    capabilities: [
      'Cross-agent task orchestration',
      'Workflow automation & triggers',
      'Resource allocation & scheduling',
      'Integration management (GitHub, Linear, Slack)',
      'Real-time status aggregation & alerts',
    ],
  },
];

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check existing agents to make it idempotent
    const existing = await getAllAgents();
    const existingIds = new Set(existing.map((a: any) => a.id));

    const created: string[] = [];
    const skipped: string[] = [];

    for (const seed of AGENCY_AGENTS) {
      if (existingIds.has(seed.agentId)) {
        skipped.push(seed.name);
        continue;
      }

      await setAgent(seed.agentId, {
        name: seed.name,
        type: seed.type,
        status: seed.status,
        capabilities: seed.capabilities,
        tenantId: 'pw-design',
        teamRole: seed.teamRole,
        configuration: {
          maxConcurrentTasks: 5,
          timeoutMinutes: 30,
          retryPolicy: { maxRetries: 3, backoffMs: 1000 },
        },
        metadata: {
          version: '1.0.0',
          createdAt: new Date().toISOString(),
        },
        metrics: {
          tasksCompleted: 0,
          successRate: 1.0,
          averageTaskTime: 0,
        },
      });

      created.push(seed.name);
    }

    console.log(
      `🚀 Agent seed complete: ${created.length} created, ${skipped.length} skipped`,
    );

    return NextResponse.json({
      success: true,
      message: `Seeded ${created.length} agents`,
      created,
      skipped,
      total: AGENCY_AGENTS.length,
    });
  } catch (error) {
    console.error('Agent seed error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Seed failed',
      },
      { status: 500 },
    );
  }
}

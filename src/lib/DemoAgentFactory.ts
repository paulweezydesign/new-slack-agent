import type { Agent, AgentConfig, AgentType } from '@/types/agent';

export class DemoAgentFactory {
  private static agentCounter = 0;

  static createSpecializedAgent(
    type: AgentType,
    config: Partial<AgentConfig> = {}
  ): Agent {
    const baseConfig = this.getAgentConfig(type);
    const id = `agent_${type}_${String(++this.agentCounter).padStart(3, '0')}`;

    return {
      id,
      name: baseConfig.name,
      type,
      status: 'idle',
      capabilities: baseConfig.capabilities,
      configuration: {
        maxConcurrentTasks: 5,
        timeoutMinutes: 30,
        retryPolicy: { maxRetries: 3, backoffMs: 1000 },
        ...config.configuration,
      },
      metadata: {
        version: '1.0.0',
        createdAt: new Date(),
        lastUpdated: new Date(),
        performanceMetrics: {
          tasksCompleted: 0,
          averageExecutionTime: 0,
          successRate: 1.0,
        },
        ...config.metadata,
      },
    };
  }

  private static getAgentConfig(type: AgentType): AgentConfig {
    const configs: Record<AgentType, AgentConfig> = {
      'project-manager': {
        name: 'Project Manager Agent',
        capabilities: [
          'task_management',
          'timeline_planning',
          'stakeholder_communication',
          'project_coordination',
          'resource_allocation',
        ],
        configuration: {
          maxConcurrentTasks: 100,
          timeoutMinutes: 60,
          retryPolicy: { maxRetries: 5, backoffMs: 2000 },
        },
      },
      frontend: {
        name: 'Frontend Developer Agent',
        capabilities: [
          'react_development',
          'ui_implementation',
          'responsive_design',
          'component_creation',
          'state_management',
        ],
        configuration: {
          maxConcurrentTasks: 100,
          timeoutMinutes: 120,
          retryPolicy: { maxRetries: 30, backoffMs: 1000 },
        },
      },
      backend: {
        name: 'Backend Developer Agent',
        capabilities: [
          'api_development',
          'database_design',
          'server_infrastructure',
          'authentication',
          'data_processing',
        ],
        configuration: {
          maxConcurrentTasks: 100,
          timeoutMinutes: 90,
          retryPolicy: { maxRetries: 40, backoffMs: 1500 },
        },
      },
      designer: {
        name: 'Designer Agent',
        capabilities: [
          'ui_design',
          'prototyping',
          'visual_assets',
          'user_experience',
          'brand_consistency',
        ],
        configuration: {
          maxConcurrentTasks: 2,
          timeoutMinutes: 180,
          retryPolicy: { maxRetries: 2, backoffMs: 2000 },
        },
      },
      research: {
        name: 'Research Agent',
        capabilities: [
          'market_analysis',
          'trend_analysis',
          'competitive_research',
          'data_collection',
          'insight_generation',
        ],
        configuration: {
          maxConcurrentTasks: 4,
          timeoutMinutes: 240,
          retryPolicy: { maxRetries: 3, backoffMs: 3000 },
        },
      },
      social: {
        name: 'Social Media Agent',
        capabilities: [
          'content_creation',
          'social_scheduling',
          'engagement_monitoring',
          'campaign_management',
          'analytics_reporting',
        ],
        configuration: {
          maxConcurrentTasks: 6,
          timeoutMinutes: 45,
          retryPolicy: { maxRetries: 2, backoffMs: 1000 },
        },
      },
      qa: {
        name: 'Quality Assurance Agent',
        capabilities: [
          'test_planning',
          'test_execution',
          'defect_reporting',
          'automated_testing',
          'quality_monitoring',
        ],
        configuration: {
          maxConcurrentTasks: 10,
          timeoutMinutes: 60,
          retryPolicy: { maxRetries: 4, backoffMs: 2000 },
        },
      }
    };

    return configs[type];
  }

  static getAllAgentTypes(): AgentType[] {
    return [
      'project-manager',
      'frontend',
      'backend',
      'designer',
      'research',
      'social',
      'qa'
    ];
  }

  static createAgentTeam(projectId: string): Agent[] {
    return this.getAllAgentTypes().map((type) =>
      this.createSpecializedAgent(type, {
        metadata: {
          projectId,
          teamRole: type,
        },
      })
    );
  }
}

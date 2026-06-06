// @ts-nocheck
import {
  BaseAgent,
  ProjectManagerAgent,
  FrontendDeveloperAgent,
  BackendDeveloperAgent,
  DesignerAgent,
  SocialMediaAgent,
  type AgentContext
} from './index';
import type { AgentType } from '@/types/agent';

export interface AgentFactoryConfig {
  openaiApiKey?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  enableLogging?: boolean;
  enableMetrics?: boolean;
}

export interface CreateAgentOptions {
  tenantId: string;
  projectId?: string;
  teamRole?: string;
  workingDirectory?: string;
  resources?: Record<string, any>;
  customConfig?: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
    systemPrompt?: string;
  };
}

export interface AgentTeamConfiguration {
  projectId: string;
  tenantId: string;
  teamStructure: {
    projectManager: boolean;
    frontend: number; // Number of frontend agents
    backend: number; // Number of backend agents
    designer: number;
    research: number;
    social: number;
    qa: number; // Number of QA agents
  };
  sharedResources?: Record<string, any>;
  communicationChannels?: string[];
}

export class AgentFactory {
  private static instance: AgentFactory;
  private activeAgents: Map<string, BaseAgent> = new Map();
  private agentCounter = 0;
  private config: AgentFactoryConfig;

  private constructor(config: AgentFactoryConfig = {}) {
    this.config = {
      model: 'gpt-4o-mini',
      temperature: 0.7,
      maxTokens: 2000,
      enableLogging: true,
      enableMetrics: true,
      ...config,
    };

    if (this.config.enableLogging) {
      console.log('🏭 AgentFactory initialized with OpenAI Agent SDK integration');
    }
  }

  /**
   * Get singleton instance of AgentFactory
   */
  static getInstance(config?: AgentFactoryConfig): AgentFactory {
    if (!AgentFactory.instance) {
      AgentFactory.instance = new AgentFactory(config);
    }
    return AgentFactory.instance;
  }

  /**
   * Create a specialized agent with OpenAI Agent SDK integration
   */
  async createAgent(type: AgentType, options: CreateAgentOptions): Promise<BaseAgent> {
    const agentId = this.generateAgentId(type);
    const context: AgentContext = {
      tenantId: options.tenantId,
      projectId: options.projectId,
      teamRole: options.teamRole,
      workingDirectory: options.workingDirectory,
      resources: options.resources,
    };

    const agentConfig = {
      model: options.customConfig?.model || this.config.model,
      temperature: options.customConfig?.temperature || this.config.temperature,
      maxTokens: options.customConfig?.maxTokens || this.config.maxTokens,
      systemPrompt: options.customConfig?.systemPrompt,
    };

    let agent: BaseAgent;

    try {
      switch (type) {
        case 'project-manager':
          agent = new ProjectManagerAgent(agentId, context, agentConfig);
          break;

        case 'frontend':
          agent = new FrontendDeveloperAgent(agentId, context, agentConfig);
          break;

        case 'backend':
          agent = new BackendDeveloperAgent(agentId, context, agentConfig);
          break;

        case 'designer':
          agent = new DesignerAgent(agentId, context, agentConfig);
          break;

        case 'research':
          // Dynamic import for server-only ResearchAgent
          const { ResearchAgent } = await import('./ResearchAgent');
          agent = new ResearchAgent(agentId, context, agentConfig);
          break;

        case 'social':
          agent = new SocialMediaAgent(agentId, context, agentConfig);
          break;

        case 'qa':
          // Dynamic import for server-only QAAgent
          const { QAAgent } = await import('./QAAgent');
          agent = new QAAgent(agentId, 'QA Agent', [], context, agentConfig);
          break;

        default:
          throw new Error(`Unsupported agent type: ${type}`);
      }

      // Initialize the agent
      await agent.initialize();

      // Store in active agents registry
      this.activeAgents.set(agentId, agent);

      if (this.config.enableLogging) {
        console.log(`✅ Created ${type} agent: ${agentId} for tenant: ${options.tenantId}`);
      }

      if (this.config.enableMetrics) {
        this.recordAgentCreation(type, options.tenantId);
      }

      return agent;

    } catch (error) {
      console.error(`❌ Failed to create ${type} agent:`, error);
      throw new Error(`Agent creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Create a complete agent team for a project
   */
  async createAgentTeam(teamConfig: AgentTeamConfiguration): Promise<{
    projectManager?: BaseAgent;
    frontend: BaseAgent[];
    backend: BaseAgent[];
    designer: BaseAgent[];
    research: BaseAgent[];
    social: BaseAgent[];
    qa: BaseAgent[];
    teamId: string;
  }> {
    const teamId = `team_${teamConfig.projectId}_${Date.now()}`;
    const team: any = {
      frontend: [],
      backend: [],
      designer: [],
      research: [],
      social: [],
      qa: [],
      teamId,
    };

    try {
      const baseOptions: Omit<CreateAgentOptions, 'teamRole'> = {
        tenantId: teamConfig.tenantId,
        projectId: teamConfig.projectId,
        resources: teamConfig.sharedResources,
      };

      // Create Project Manager (if requested)
      if (teamConfig.teamStructure.projectManager) {
        team.projectManager = await this.createAgent('project-manager', {
          ...baseOptions,
          teamRole: 'team-lead',
        });
      }

      // Create Frontend Developers
      for (let i = 0; i < teamConfig.teamStructure.frontend; i++) {
        const agent = await this.createAgent('frontend', {
          ...baseOptions,
          teamRole: `frontend-dev-${i + 1}`,
        });
        team.frontend.push(agent);
      }

      // Create Backend Developers
      for (let i = 0; i < teamConfig.teamStructure.backend; i++) {
        const agent = await this.createAgent('backend', {
          ...baseOptions,
          teamRole: `backend-dev-${i + 1}`,
        });
        team.backend.push(agent);
      }

      // Create Designers
      for (let i = 0; i < teamConfig.teamStructure.designer; i++) {
        const agent = await this.createAgent('designer', {
          ...baseOptions,
          teamRole: `designer-${i + 1}`,
        });
        team.designer.push(agent);
      }

      // Create Research Agents
      for (let i = 0; i < teamConfig.teamStructure.research; i++) {
        const agent = await this.createAgent('research', {
          ...baseOptions,
          teamRole: `researcher-${i + 1}`,
        });
        team.research.push(agent);
      }

      // Create Social Media Agents
      for (let i = 0; i < teamConfig.teamStructure.social; i++) {
        const agent = await this.createAgent('social', {
          ...baseOptions,
          teamRole: `social-manager-${i + 1}`,
        });
        team.social.push(agent);
      }

      // Create QA Agents
      for (let i = 0; i < teamConfig.teamStructure.qa; i++) {
        const agent = await this.createAgent('qa', {
          ...baseOptions,
          teamRole: `qa-engineer-${i + 1}`,
        });
        team.qa.push(agent);
      }

      // Set up inter-agent communication if Project Manager exists
      if (team.projectManager) {
        await this.setupTeamCommunication(team);
      }

      if (this.config.enableLogging) {
        const totalAgents = Object.values(team).flat().length - 1; // Exclude teamId
        console.log(`🚀 Created agent team ${teamId} with ${totalAgents} agents for project ${teamConfig.projectId}`);
      }

      return team;

    } catch (error) {
      console.error(`❌ Failed to create agent team:`, error);
      throw new Error(`Team creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get an active agent by ID
   */
  getAgent(agentId: string): BaseAgent | undefined {
    return this.activeAgents.get(agentId);
  }

  /**
   * Get all active agents
   */
  getAllAgents(): BaseAgent[] {
    return Array.from(this.activeAgents.values());
  }

  /**
   * Get agents by type
   */
  getAgentsByType(type: AgentType): BaseAgent[] {
    return Array.from(this.activeAgents.values()).filter(agent => agent.type === type);
  }

  /**
   * Get agents by tenant
   */
  getAgentsByTenant(tenantId: string): BaseAgent[] {
    return Array.from(this.activeAgents.values()).filter(agent => agent.context.tenantId === tenantId);
  }

  /**
   * Get agents by project
   */
  getAgentsByProject(projectId: string): BaseAgent[] {
    return Array.from(this.activeAgents.values()).filter(agent => agent.context.projectId === projectId);
  }

  /**
   * Shutdown and remove an agent
   */
  async removeAgent(agentId: string): Promise<void> {
    const agent = this.activeAgents.get(agentId);
    if (agent) {
      await agent.shutdown();
      this.activeAgents.delete(agentId);

      if (this.config.enableLogging) {
        console.log(`🔥 Removed agent: ${agentId}`);
      }
    }
  }

  /**
   * Shutdown all agents for a tenant
   */
  async removeAgentsByTenant(tenantId: string): Promise<void> {
    const tenantAgents = this.getAgentsByTenant(tenantId);
    await Promise.all(tenantAgents.map(agent => this.removeAgent(agent.id)));

    if (this.config.enableLogging) {
      console.log(`🔥 Removed ${tenantAgents.length} agents for tenant: ${tenantId}`);
    }
  }

  /**
   * Get factory statistics
   */
  getStatistics(): {
    totalAgents: number;
    agentsByType: Record<AgentType, number>;
    agentsByTenant: Record<string, number>;
    activeProjects: number;
  } {
    const agents = this.getAllAgents();
    const agentsByType: Record<AgentType, number> = {
      'project-manager': 0,
      'frontend': 0,
      'backend': 0,
      'designer': 0,
      'research': 0,
      'social': 0,
      'qa': 0,
    };

    const agentsByTenant: Record<string, number> = {};
    const projectIds = new Set<string>();

    agents.forEach(agent => {
      agentsByType[agent.type]++;

      const tenantId = agent.context.tenantId;
      agentsByTenant[tenantId] = (agentsByTenant[tenantId] || 0) + 1;

      if (agent.context.projectId) {
        projectIds.add(agent.context.projectId);
      }
    });

    return {
      totalAgents: agents.length,
      agentsByType,
      agentsByTenant,
      activeProjects: projectIds.size,
    };
  }

  /**
   * Health check for all agents
   */
  async performHealthCheck(): Promise<{
    healthy: number;
    unhealthy: number;
    details: Array<{
      agentId: string;
      type: AgentType;
      status: string;
      lastActivity: Date;
    }>;
  }> {
    const agents = this.getAllAgents();
    const healthChecks = await Promise.all(
      agents.map(async agent => {
        try {
          const health = await agent.healthCheck();
          return {
            agentId: agent.id,
            type: agent.type,
            status: health.status,
            lastActivity: health.lastActivity,
            healthy: health.status === 'active' || health.status === 'idle',
          };
        } catch (error) {
          return {
            agentId: agent.id,
            type: agent.type,
            status: 'error',
            lastActivity: new Date(),
            healthy: false,
          };
        }
      })
    );

    const healthy = healthChecks.filter(check => check.healthy).length;
    const unhealthy = healthChecks.length - healthy;

    return {
      healthy,
      unhealthy,
      details: healthChecks.map(check => ({
        agentId: check.agentId,
        type: check.type,
        status: check.status,
        lastActivity: check.lastActivity,
      })),
    };
  }

  // Private helper methods

  private generateAgentId(type: AgentType): string {
    return `agent_${type}_${String(++this.agentCounter).padStart(3, '0')}_${Date.now()}`;
  }

  private async setupTeamCommunication(team: any): Promise<void> {
    // Set up communication channels between team members
    // In a real implementation, this would establish message routing
    if (team.projectManager) {
      const allAgents = [
        ...team.frontend,
        ...team.backend,
        ...team.designer,
        ...team.research,
        ...team.social,
      ];

      // Register team members with the project manager
      const allTeamAgents = [
        ...team.frontend,
        ...team.backend,
        ...team.designer,
        ...team.research,
        ...team.social,
        ...team.qa,
      ];
      
      allTeamAgents.forEach(agent => {
        if (team.projectManager && 'addTeamMember' in team.projectManager) {
          (team.projectManager as any).addTeamMember(agent.id);
        }
      });
    }
  }

  private recordAgentCreation(type: AgentType, tenantId: string): void {
    // In a real implementation, this would send metrics to a monitoring service
    if (this.config.enableMetrics) {
      console.log(`📊 Metric: Agent created - Type: ${type}, Tenant: ${tenantId}, Timestamp: ${new Date().toISOString()}`);
    }
  }
}

// Export a default instance for convenience
export const agentFactory = AgentFactory.getInstance();

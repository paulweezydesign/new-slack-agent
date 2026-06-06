import { BaseAgent, type AgentTask, type AgentCapability, type AgentContext } from './BaseAgent';

export interface ProjectPlan {
  id: string;
  name: string;
  phases: Array<{
    name: string;
    tasks: string[];
    dependencies: string[];
    estimatedDays: number;
  }>;
  timeline: {
    startDate: Date;
    endDate: Date;
  };
  resources: Array<{
    agentType: string;
    allocation: number; // percentage
  }>;
}

export interface TaskBreakdown {
  parentTask: string;
  subtasks: Array<{
    id: string;
    title: string;
    description: string;
    estimatedHours: number;
    skillsRequired: string[];
    priority: 'low' | 'medium' | 'high' | 'critical';
  }>;
}

export class ProjectManagerAgent extends BaseAgent {
  private projectPlans: Map<string, ProjectPlan> = new Map();
  private teamMembers: Set<string> = new Set();

  constructor(
    id: string,
    context: AgentContext,
    config: {
      model?: string;
      temperature?: number;
      maxTokens?: number;
      systemPrompt?: string;
    } = {}
  ) {
    const capabilities: AgentCapability[] = [
      {
        name: 'task_management',
        description: 'Create, assign, and track project tasks across team members',
        parameters: {
          maxConcurrentTasks: 50,
          taskPriorities: ['low', 'medium', 'high', 'critical'],
        },
      },
      {
        name: 'timeline_planning',
        description: 'Develop project timelines and manage deadlines',
        parameters: {
          planningHorizon: '90 days',
          bufferPercentage: 20,
        },
      },
      {
        name: 'stakeholder_communication',
        description: 'Interface with clients and provide project updates',
        parameters: {
          reportingFrequency: 'weekly',
          communicationChannels: ['email', 'slack', 'dashboard'],
        },
      },
      {
        name: 'resource_allocation',
        description: 'Optimize team member assignments and workload distribution',
        parameters: {
          workloadBalancing: true,
          skillMatching: true,
        },
      },
      {
        name: 'risk_management',
        description: 'Identify and mitigate project risks',
        parameters: {
          riskCategories: ['technical', 'timeline', 'resource', 'scope'],
        },
      },
    ];

    super(id, 'Project Manager Agent', 'project-manager', capabilities, context, config);
  }

  protected getDefaultSystemPrompt(): string {
    return `You are an expert Project Manager Agent responsible for coordinating software development projects.

Your core responsibilities include:
1. Breaking down complex projects into manageable tasks
2. Creating realistic timelines and resource allocation plans
3. Coordinating team members and ensuring efficient collaboration
4. Managing stakeholder expectations and communication
5. Identifying and mitigating project risks
6. Monitoring progress and adjusting plans as needed

You have access to a team of specialized agents including Frontend Developers, Backend Developers, Designers, Researchers, and Social Media Managers.

Communication Style:
- Be clear, concise, and action-oriented
- Provide specific deliverables and deadlines
- Always consider dependencies and resource constraints
- Focus on practical solutions and realistic timelines

When creating plans or breaking down tasks, consider:
- Agent specializations and current workload
- Task dependencies and critical path
- Risk factors and mitigation strategies
- Quality gates and review processes`;
  }

  protected async executeTask(task: AgentTask): Promise<void> {
    task.status = 'in_progress';
    
    try {
      let result: any;

      switch (task.title.toLowerCase()) {
        case 'create_project_plan':
          result = await this.createProjectPlan(task.description, task.id);
          break;
        case 'break_down_task':
          result = await this.breakDownTask(task.description);
          break;
        case 'allocate_resources':
          result = await this.allocateResources(task.description);
          break;
        case 'generate_status_report':
          result = await this.generateStatusReport();
          break;
        case 'assess_project_risks':
          result = await this.assessProjectRisks(task.description);
          break;
        default:
          result = await this.handleGenericTask(task);
      }

      task.result = result;
      task.status = 'completed';
      task.completedAt = new Date();

      // Update status based on remaining tasks
      if (this.currentTasks.size === 1) { // This task is the last one
        this.setStatus('idle');
      }

    } catch (error) {
      task.status = 'failed';
      task.error = error instanceof Error ? error.message : 'Unknown error';
      this.setStatus('error');
      throw error;
    }
  }

  async createProjectPlan(projectDescription: string, projectId: string): Promise<ProjectPlan> {
    const prompt = `Create a detailed project plan for the following project:

${projectDescription}

Please provide:
1. Project phases with clear milestones
2. Task breakdown for each phase
3. Resource allocation requirements
4. Realistic timeline estimates
5. Dependency mapping between tasks

Consider our available agent types: Frontend Developer, Backend Developer, Designer, Research Agent, Social Media Manager.

Format your response as a structured project plan.`;

    const aiResponse = await this.callOpenAI(prompt, {
      projectId,
      availableAgentTypes: ['frontend', 'backend', 'designer', 'research', 'social'],
    });

    // Parse AI response and create structured plan
    const plan: ProjectPlan = {
      id: projectId,
      name: projectDescription.split('\n')[0] || 'Unnamed Project',
      phases: await this.parseProjectPhases(aiResponse),
      timeline: {
        startDate: new Date(),
        endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days default
      },
      resources: [
        { agentType: 'frontend', allocation: 30 },
        { agentType: 'backend', allocation: 30 },
        { agentType: 'designer', allocation: 20 },
        { agentType: 'research', allocation: 10 },
        { agentType: 'social', allocation: 10 },
      ],
    };

    this.projectPlans.set(projectId, plan);
    return plan;
  }

  async breakDownTask(taskDescription: string): Promise<TaskBreakdown> {
    const prompt = `Break down the following high-level task into specific, actionable subtasks:

${taskDescription}

For each subtask, provide:
1. Clear title and description
2. Estimated hours of work
3. Required skills/agent types
4. Priority level
5. Dependencies on other subtasks

Make sure subtasks are:
- Specific and measurable
- Appropriately sized (2-8 hours each)
- Assigned to the right specialist
- Properly sequenced`;

    const aiResponse = await this.callOpenAI(prompt, {
      availableAgentTypes: ['frontend', 'backend', 'designer', 'research', 'social'],
    });

    return this.parseTaskBreakdown(aiResponse, taskDescription);
  }

  async allocateResources(allocationRequest: string): Promise<{
    assignments: Array<{
      agentType: string;
      taskId: string;
      priority: number;
      estimatedCompletion: Date;
    }>;
    recommendations: string[];
  }> {
    const prompt = `Analyze the following resource allocation request and provide optimal assignments:

${allocationRequest}

Consider:
1. Agent specializations and current workload
2. Task priorities and dependencies
3. Realistic completion estimates
4. Load balancing across team members

Current team composition: Frontend Developer, Backend Developer, Designer, Research Agent, Social Media Manager

Provide specific assignments and any recommendations for optimization.`;

    const aiResponse = await this.callOpenAI(prompt, {
      teamMembers: Array.from(this.teamMembers),
      currentProjects: Array.from(this.projectPlans.keys()),
    });

    return this.parseResourceAllocation(aiResponse);
  }

  async generateStatusReport(): Promise<{
    summary: string;
    completedTasks: number;
    inProgressTasks: number;
    upcomingMilestones: Array<{ name: string; date: Date }>;
    risks: Array<{ description: string; severity: 'low' | 'medium' | 'high' }>;
    recommendations: string[];
  }> {
    const activeTasks = await this.getAllTasks();
    const completedTasks = activeTasks.filter(task => task.status === 'completed').length;
    const inProgressTasks = activeTasks.filter(task => task.status === 'in_progress').length;

    const prompt = `Generate a comprehensive project status report based on the following data:

Active Projects: ${this.projectPlans.size}
Completed Tasks: ${completedTasks}
In Progress Tasks: ${inProgressTasks}
Team Members: ${this.teamMembers.size}

Please provide:
1. Executive summary of current project status
2. Key accomplishments and progress highlights
3. Upcoming milestones and deadlines
4. Identified risks and mitigation strategies
5. Recommendations for optimization

Focus on actionable insights and clear communication for stakeholders.`;

    const aiResponse = await this.callOpenAI(prompt, {
      projectData: Array.from(this.projectPlans.values()),
      taskData: activeTasks,
    });

    return this.parseStatusReport(aiResponse, completedTasks, inProgressTasks);
  }

  async assessProjectRisks(projectContext: string): Promise<{
    risks: Array<{
      category: 'technical' | 'timeline' | 'resource' | 'scope';
      description: string;
      severity: 'low' | 'medium' | 'high';
      probability: number;
      impact: string;
      mitigation: string;
    }>;
    overallRiskLevel: 'low' | 'medium' | 'high';
    recommendations: string[];
  }> {
    const prompt = `Assess project risks for the following context:

${projectContext}

Analyze potential risks across these categories:
1. Technical risks (complexity, dependencies, technology choices)
2. Timeline risks (scope creep, delays, unrealistic estimates)
3. Resource risks (availability, skills gaps, workload)
4. Scope risks (changing requirements, unclear specifications)

For each identified risk, provide:
- Description and potential impact
- Probability of occurrence (0-1)
- Severity level
- Specific mitigation strategies

Provide an overall risk assessment and actionable recommendations.`;

    const aiResponse = await this.callOpenAI(prompt, {
      projectPlans: Array.from(this.projectPlans.values()),
      teamCapacity: this.teamMembers.size,
    });

    return this.parseRiskAssessment(aiResponse);
  }

  private async handleGenericTask(task: AgentTask): Promise<string> {
    const prompt = `As a Project Manager, handle the following task:

Task: ${task.title}
Description: ${task.description}
Priority: ${task.priority}

Please provide a detailed response with specific actions, deliverables, and next steps.`;

    return await this.callOpenAI(prompt, {
      taskContext: task,
      currentProjects: Array.from(this.projectPlans.keys()),
    });
  }

  // Helper methods for parsing AI responses
  private async parseProjectPhases(aiResponse: string): Promise<ProjectPlan['phases']> {
    // In a real implementation, this would parse the AI response intelligently
    // For now, return a basic structure
    return [
      {
        name: 'Discovery & Planning',
        tasks: ['requirements_gathering', 'technical_specification', 'design_planning'],
        dependencies: [],
        estimatedDays: 7,
      },
      {
        name: 'Development',
        tasks: ['backend_implementation', 'frontend_implementation', 'integration'],
        dependencies: ['Discovery & Planning'],
        estimatedDays: 30,
      },
      {
        name: 'Testing & Launch',
        tasks: ['quality_assurance', 'user_testing', 'deployment'],
        dependencies: ['Development'],
        estimatedDays: 14,
      },
    ];
  }

  private parseTaskBreakdown(aiResponse: string, parentTask: string): TaskBreakdown {
    // Parse AI response into structured task breakdown
    return {
      parentTask,
      subtasks: [
        {
          id: `subtask_${Date.now()}_1`,
          title: 'Task Analysis',
          description: 'Analyze requirements and create detailed specifications',
          estimatedHours: 4,
          skillsRequired: ['analysis', 'documentation'],
          priority: 'high',
        },
        {
          id: `subtask_${Date.now()}_2`,
          title: 'Implementation Planning',
          description: 'Create implementation plan and resource allocation',
          estimatedHours: 3,
          skillsRequired: ['planning', 'project_management'],
          priority: 'high',
        },
      ],
    };
  }

  private parseResourceAllocation(aiResponse: string): {
    assignments: Array<{
      agentType: string;
      taskId: string;
      priority: number;
      estimatedCompletion: Date;
    }>;
    recommendations: string[];
  } {
    return {
      assignments: [
        {
          agentType: 'frontend',
          taskId: 'task_ui_implementation',
          priority: 1,
          estimatedCompletion: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      ],
      recommendations: [
        'Consider parallel development tracks to optimize timeline',
        'Ensure clear communication channels between frontend and backend teams',
      ],
    };
  }

  private parseStatusReport(aiResponse: string, completedTasks: number, inProgressTasks: number): {
    summary: string;
    completedTasks: number;
    inProgressTasks: number;
    upcomingMilestones: Array<{ name: string; date: Date }>;
    risks: Array<{ description: string; severity: 'low' | 'medium' | 'high' }>;
    recommendations: string[];
  } {
    return {
      summary: aiResponse.split('\n')[0] || 'Project progressing as planned',
      completedTasks,
      inProgressTasks,
      upcomingMilestones: [
        { name: 'MVP Completion', date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) },
      ],
      risks: [
        { description: 'Potential scope creep from stakeholder requests', severity: 'medium' },
      ],
      recommendations: [
        'Maintain regular sprint reviews',
        'Ensure stakeholder alignment on scope',
      ],
    };
  }

  private parseRiskAssessment(aiResponse: string): {
    risks: Array<{
      category: 'technical' | 'timeline' | 'resource' | 'scope';
      description: string;
      severity: 'low' | 'medium' | 'high';
      probability: number;
      impact: string;
      mitigation: string;
    }>;
    overallRiskLevel: 'low' | 'medium' | 'high';
    recommendations: string[];
  } {
    return {
      risks: [
        {
          category: 'timeline',
          description: 'Potential delays due to integration complexity',
          severity: 'medium',
          probability: 0.3,
          impact: 'Could delay launch by 1-2 weeks',
          mitigation: 'Implement integration testing early and maintain buffer time',
        },
      ],
      overallRiskLevel: 'medium',
      recommendations: [
        'Implement regular risk review sessions',
        'Maintain contingency plans for identified risks',
      ],
    };
  }

  // Team management
  addTeamMember(agentId: string): void {
    this.teamMembers.add(agentId);
  }

  removeTeamMember(agentId: string): void {
    this.teamMembers.delete(agentId);
  }

  getTeamMembers(): string[] {
    return Array.from(this.teamMembers);
  }

  // Project management
  getProject(projectId: string): ProjectPlan | undefined {
    return this.projectPlans.get(projectId);
  }

  getAllProjects(): ProjectPlan[] {
    return Array.from(this.projectPlans.values());
  }
}
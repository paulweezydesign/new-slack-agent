import { DemoAgentFactory } from '../DemoAgentFactory';
import type { AgentType } from '@/types/agent';

describe('DemoAgentFactory', () => {
  test('should create specialized agents with correct properties', () => {
    const agentTypes: AgentType[] = [
      'project-manager',
      'frontend',
      'backend',
      'designer',
      'research',
      'social',
      'qa',
    ];

    agentTypes.forEach((type) => {
      const agent = DemoAgentFactory.createSpecializedAgent(type);

      expect(agent).toBeDefined();
      expect(agent.id).toMatch(new RegExp(`^agent_${type}_\\d{3}$`));
      expect(agent.type).toBe(type);
      expect(agent.status).toBe('idle');
      expect(agent.capabilities).toBeInstanceOf(Array);
      expect(agent.capabilities.length).toBeGreaterThan(0);
      expect(agent.configuration).toBeDefined();
      expect(agent.metadata).toBeDefined();
      expect(agent.metadata.createdAt).toBeInstanceOf(Date);
    });
  });

  test('should create project manager agent with correct capabilities', () => {
    const agent = DemoAgentFactory.createSpecializedAgent('project-manager');

    expect(agent.name).toBe('Project Manager Agent');
    expect(agent.capabilities).toContain('task_management');
    expect(agent.capabilities).toContain('timeline_planning');
    expect(agent.capabilities).toContain('stakeholder_communication');
  });

  test('should create frontend agent with correct capabilities', () => {
    const agent = DemoAgentFactory.createSpecializedAgent('frontend');

    expect(agent.name).toBe('Frontend Developer Agent');
    expect(agent.capabilities).toContain('react_development');
    expect(agent.capabilities).toContain('ui_implementation');
  });

  test('should create a complete agent team', () => {
    const projectId = 'test-project-123';
    const team = DemoAgentFactory.createAgentTeam(projectId);

    expect(team).toHaveLength(7);
    team.forEach((agent) => {
      expect(agent.metadata.projectId).toBe(projectId);
      expect(agent.metadata.teamRole).toBeDefined();
    });
  });

  test('should return all agent types', () => {
    const types = DemoAgentFactory.getAllAgentTypes();

    expect(types).toHaveLength(7);
    expect(types).toContain('project-manager');
    expect(types).toContain('frontend');
    expect(types).toContain('backend');
    expect(types).toContain('designer');
    expect(types).toContain('research');
    expect(types).toContain('social');
    expect(types).toContain('qa');
  });

  test('should create agents with incremental IDs', () => {
    const agent1 = DemoAgentFactory.createSpecializedAgent('frontend');
    const agent2 = DemoAgentFactory.createSpecializedAgent('frontend');

    expect(agent1.id).not.toBe(agent2.id);
    expect(agent1.id).toMatch(/agent_frontend_\d{3}/);
    expect(agent2.id).toMatch(/agent_frontend_\d{3}/);
  });
});

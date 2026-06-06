# Agent Task Assignment Guide

## Overview

This guide shows how to assign tasks to agents in the Development Agency multi-agent system. Our system supports parallel task execution with intelligent load balancing and real-time collaboration.

## Quick Start

### 1. Basic Agent Registration

```typescript
import { workflowOrchestrator } from '@/lib/agents/WorkflowOrchestrator';
import { ProjectManagerAgent } from '@/lib/agents/ProjectManagerAgent';
import { FrontendDeveloperAgent } from '@/lib/agents/FrontendDeveloperAgent';

// Register agents
const pmAgent = new ProjectManagerAgent('pm-001', {
  tenantId: 'tenant-123',
  projectId: 'project-456'
});

const frontendAgent = new FrontendDeveloperAgent('fe-001', {
  tenantId: 'tenant-123',
  projectId: 'project-456'
});

await pmAgent.initialize();
await frontendAgent.initialize();

workflowOrchestrator.registerAgent(pmAgent);
workflowOrchestrator.registerAgent(frontendAgent);
```

### 2. Define a Workflow

```typescript
import { WorkflowDefinition, TaskPriority, CollaborationAction } from '@/lib/agents/WorkflowOrchestrator';

const securityWorkflow: WorkflowDefinition = {
  id: 'security-implementation',
  name: 'Security and Compliance Implementation',
  description: 'Implement comprehensive security measures',
  tasks: [
    {
      id: 'threat-modeling',
      title: 'Conduct Threat Modeling',
      description: 'Analyze security threats and create threat model',
      type: 'research',
      dependencies: [],
      priority: TaskPriority.HIGH,
      estimatedDuration: 120, // minutes
      status: 'pending'
    },
    {
      id: 'mfa-implementation',
      title: 'Implement MFA Integration',
      description: 'Add multi-factor authentication to auth system',
      type: 'backend',
      dependencies: ['threat-modeling'],
      priority: TaskPriority.HIGH,
      estimatedDuration: 240,
      status: 'pending'
    },
    {
      id: 'rate-limiting',
      title: 'Develop API Rate Limiting',
      description: 'Implement rate limiting middleware',
      type: 'backend',
      dependencies: ['threat-modeling'],
      priority: TaskPriority.HIGH,
      estimatedDuration: 180,
      status: 'pending'
    }
  ],
  collaborationRules: [
    {
      id: 'security-review',
      name: 'Security Review Required',
      condition: 'tasks.filter(t => t.type === "backend" && t.status === "completed").length > 0',
      action: CollaborationAction.REQUIRE_APPROVAL,
      priority: 1
    }
  ],
  parallelism: 3,
  maxRetries: 2,
  timeout: 480 // 8 hours
};

// Register the workflow
workflowOrchestrator.registerWorkflowDefinition(securityWorkflow);
```

### 3. Start Workflow Execution

```typescript
// Start the workflow
const workflowId = await workflowOrchestrator.startWorkflow(
  'security-implementation',
  'tenant-123',
  'project-456',
  { priority: 'high', requestedBy: 'user-789' }
);

console.log(`Workflow started: ${workflowId}`);
```

## Agent Types and Capabilities

### Project Manager Agent
- **Capacity**: 5 concurrent tasks
- **Specializes in**: Task breakdown, resource allocation, status reporting
- **Tasks**: `create_project_plan`, `break_down_task`, `allocate_resources`, `generate_status_report`

### Frontend Developer Agent
- **Capacity**: 3 concurrent tasks
- **Specializes in**: UI/UX implementation, React components, responsive design
- **Tasks**: Component creation, styling, user interaction, testing

### Backend Developer Agent
- **Capacity**: 3 concurrent tasks
- **Specializes in**: APIs, databases, authentication, security
- **Tasks**: API endpoints, database schemas, middleware, integrations

### Designer Agent
- **Capacity**: 2 concurrent tasks
- **Specializes in**: Visual design, user experience, prototyping
- **Tasks**: Design systems, mockups, user flows, branding

### Research Agent
- **Capacity**: 4 concurrent tasks
- **Specializes in**: Market research, technical analysis, documentation
- **Tasks**: Research reports, competitive analysis, technical specifications

### Social Media Manager Agent
- **Capacity**: 3 concurrent tasks
- **Specializes in**: Content creation, social media strategy, engagement
- **Tasks**: Content planning, post creation, analytics, community management

## Advanced Usage

### Manual Task Assignment

```typescript
// Direct task assignment to specific agent
await pmAgent.assignTask({
  id: 'custom-task-001',
  title: 'Create Project Timeline',
  description: 'Create detailed project timeline with milestones',
  priority: 'high'
});

// Check task status
const taskStatus = await pmAgent.getTaskStatus('custom-task-001');
console.log('Task status:', taskStatus);
```

### Monitoring Agent Performance

```typescript
// Get agent health status
const agentHealth = await pmAgent.healthCheck();
console.log('Agent health:', agentHealth);

// Get workflow statistics
const stats = workflowOrchestrator.getStatistics();
console.log('Workflow stats:', stats);
```

### Real-time Event Handling

```typescript
// Listen to workflow events
workflowOrchestrator.on('task_assigned', (data) => {
  console.log(`Task ${data.task.id} assigned to ${data.agent.name}`);
});

workflowOrchestrator.on('task_completed', (data) => {
  console.log(`Task ${data.task.id} completed with result:`, data.result);
});

workflowOrchestrator.on('workflow_progress', (data) => {
  console.log(`Workflow ${data.instance.id} progress: ${data.progress}%`);
});
```

## Parallel Task Execution

### Automatic Load Balancing

The orchestrator automatically:
- Selects the best available agent based on current workload
- Distributes tasks across agent types optimally
- Handles retries and failures gracefully
- Maintains agent performance metrics

### Dependency Management

```typescript
// Tasks with dependencies execute in correct order
const complexWorkflow: WorkflowDefinition = {
  id: 'complex-feature',
  name: 'Complex Feature Development',
  tasks: [
    {
      id: 'research-phase',
      type: 'research',
      dependencies: [],
      // ... other properties
    },
    {
      id: 'design-phase',
      type: 'designer',
      dependencies: ['research-phase'],
      // ... other properties
    },
    {
      id: 'backend-api',
      type: 'backend',
      dependencies: ['research-phase'],
      // ... other properties
    },
    {
      id: 'frontend-ui',
      type: 'frontend',
      dependencies: ['design-phase', 'backend-api'],
      // ... other properties
    }
  ],
  // ... other properties
};
```

## Best Practices

### 1. Task Granularity
- Keep tasks focused and specific (2-8 hours each)
- Break complex tasks into smaller subtasks
- Ensure clear acceptance criteria

### 2. Agent Specialization
- Assign tasks to agents with matching capabilities
- Consider agent capacity and current workload
- Use collaboration rules for cross-functional work

### 3. Monitoring and Maintenance
- Monitor agent performance metrics
- Handle failed tasks appropriately
- Use retry mechanisms for transient failures
- Implement proper error handling

### 4. Communication
- Use structured messages between agents
- Implement proper collaboration protocols
- Document task requirements clearly

## Troubleshooting

### Common Issues

1. **Agent Overload**: Reduce parallelism or add more agents
2. **Task Failures**: Check agent logs and retry configuration
3. **Dependency Deadlocks**: Review task dependencies for circular references
4. **Performance Issues**: Monitor agent utilization and optimize task distribution

### Debugging

```typescript
// Get detailed workflow information
const workflow = workflowOrchestrator.getWorkflow(workflowId);
console.log('Workflow details:', workflow);

// Check agent allocation
const stats = workflowOrchestrator.getStatistics();
console.log('Agent utilization:', stats.agentUtilization);
```

## Examples

### Security Implementation Example

```typescript
// Complete security implementation workflow
const securityTasks = [
  'threat-modeling',
  'mfa-implementation', 
  'zero-trust-policies',
  'api-rate-limiting',
  'encryption-implementation',
  'audit-logging',
  'compliance-checks',
  'security-testing'
];

// Start with high parallelism for independent tasks
const workflowId = await workflowOrchestrator.startWorkflow(
  'security-implementation',
  tenantId,
  projectId
);
```

### Real-time Feature Implementation

```typescript
// Parallel development of real-time features
const realtimeWorkflow = {
  id: 'realtime-features',
  tasks: [
    { id: 'socket-backend', type: 'backend', dependencies: [] },
    { id: 'websocket-client', type: 'frontend', dependencies: [] },
    { id: 'realtime-ui', type: 'frontend', dependencies: ['websocket-client'] },
    { id: 'notification-system', type: 'backend', dependencies: ['socket-backend'] }
  ],
  parallelism: 4
};
```

This guide provides the foundation for leveraging the full power of our multi-agent system. The agents will automatically coordinate, communicate, and execute tasks in parallel while maintaining quality and consistency.
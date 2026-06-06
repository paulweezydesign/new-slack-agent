# Agent System API Reference

Complete API documentation for the Multi-Agent Development System.

## Table of Contents

- [AgentFactory](#agentfactory)
- [BaseAgent](#baseagent)
- [Specialized Agents](#specialized-agents)
- [Types and Interfaces](#types-and-interfaces)
- [Error Handling](#error-handling)
- [Examples](#examples)

## AgentFactory

The singleton factory class for creating and managing agents.

### Static Methods

#### `getInstance(config?: AgentFactoryConfig): AgentFactory`

Returns the singleton factory instance.

**Parameters:**
- `config` (optional): Factory configuration options

**Returns:** AgentFactory instance

**Example:**
```typescript
const factory = AgentFactory.getInstance({
  model: 'gpt-4o-mini',
  temperature: 0.7,
  enableLogging: true
});
```

### Instance Methods

#### `createAgent(type: AgentType, options: CreateAgentOptions): Promise<BaseAgent>`

Creates a new agent of the specified type.

**Parameters:**
- `type`: Agent type ('project-manager', 'frontend', 'backend', 'designer', 'research', 'social')
- `options`: Agent creation options

**Returns:** Promise resolving to the created agent

**Throws:** Error if agent type is unsupported or creation fails

**Example:**
```typescript
const agent = await factory.createAgent('frontend', {
  tenantId: 'company-123',
  projectId: 'project-456',
  customConfig: {
    model: 'gpt-4',
    temperature: 0.5
  }
});
```

#### `createAgentTeam(config: AgentTeamConfiguration): Promise<AgentTeam>`

Creates a complete development team.

**Parameters:**
- `config`: Team configuration specifying structure and resources

**Returns:** Promise resolving to the created team

**Example:**
```typescript
const team = await factory.createAgentTeam({
  projectId: 'web-app',
  tenantId: 'startup',
  teamStructure: {
    projectManager: true,
    frontend: 2,
    backend: 1,
    designer: 1,
    research: 0,
    social: 0
  },
  sharedResources: {
    repository: 'https://github.com/startup/web-app'
  }
});
```

#### `getAgent(id: string): BaseAgent | undefined`

Retrieves an agent by ID.

**Parameters:**
- `id`: Agent identifier

**Returns:** Agent instance or undefined if not found

#### `getAllAgents(): BaseAgent[]`

Gets all managed agents.

**Returns:** Array of all agent instances

#### `getAgentsByType(type: AgentType): BaseAgent[]`

Filters agents by type.

**Parameters:**
- `type`: Agent type to filter by

**Returns:** Array of agents matching the specified type

#### `getAgentsByTenant(tenantId: string): BaseAgent[]`

Filters agents by tenant.

**Parameters:**
- `tenantId`: Tenant identifier

**Returns:** Array of agents belonging to the tenant

#### `getAgentsByProject(projectId: string): BaseAgent[]`

Filters agents by project.

**Parameters:**
- `projectId`: Project identifier

**Returns:** Array of agents assigned to the project

#### `removeAgent(id: string): Promise<void>`

Removes and shuts down an agent.

**Parameters:**
- `id`: Agent identifier

**Returns:** Promise that resolves when agent is removed

#### `removeAgentsByTenant(tenantId: string): Promise<void>`

Removes all agents for a tenant.

**Parameters:**
- `tenantId`: Tenant identifier

**Returns:** Promise that resolves when all tenant agents are removed

#### `performHealthCheck(): Promise<FactoryHealthCheck>`

Performs health check on all agents.

**Returns:** Promise resolving to health check results

**Example:**
```typescript
const health = await factory.performHealthCheck();
console.log(`${health.healthy} healthy, ${health.unhealthy} unhealthy`);
```

#### `getStatistics(): FactoryStatistics`

Gets factory statistics.

**Returns:** Current factory statistics

**Example:**
```typescript
const stats = factory.getStatistics();
console.log(`Total agents: ${stats.totalAgents}`);
console.log(`Active projects: ${stats.activeProjects}`);
```

---

## BaseAgent

Abstract base class for all agents.

### Properties

#### `readonly id: string`
Unique agent identifier

#### `readonly name: string`
Human-readable agent name

#### `readonly type: AgentType`
Agent type classification

#### `readonly capabilities: AgentCapability[]`
Array of agent capabilities

#### `readonly context: AgentContext`
Agent execution context

#### `status: AgentStatus`
Current agent status ('idle', 'active', 'processing', 'error', 'offline')

### Methods

#### `assignTask(task: Omit<AgentTask, 'status' | 'assignedAt'>): Promise<void>`

Assigns a task to the agent.

**Parameters:**
- `task`: Task object without status and assignedAt fields

**Returns:** Promise that resolves when task is complete

**Example:**
```typescript
await agent.assignTask({
  id: 'task-001',
  title: 'create_component',
  description: 'Build a login component',
  priority: 'high'
});
```

#### `getTaskStatus(taskId: string): Promise<AgentTask | undefined>`

Gets the status of a specific task.

**Parameters:**
- `taskId`: Task identifier

**Returns:** Promise resolving to task details or undefined

#### `getAllTasks(): Promise<AgentTask[]>`

Gets all tasks assigned to the agent.

**Returns:** Promise resolving to array of all tasks

#### `sendMessage(recipientId: string, message: string, metadata?: Record<string, any>): Promise<void>`

Sends a message to another agent.

**Parameters:**
- `recipientId`: Target agent identifier
- `message`: Message content
- `metadata` (optional): Additional message data

**Returns:** Promise that resolves when message is sent

#### `receiveMessage(senderId: string, message: string, metadata?: Record<string, any>): Promise<void>`

Receives a message from another agent.

**Parameters:**
- `senderId`: Sender agent identifier
- `message`: Message content
- `metadata` (optional): Additional message data

**Returns:** Promise that resolves when message is processed

#### `broadcastMessage(message: string, metadata?: Record<string, any>): Promise<void>`

Broadcasts a message to all agents.

**Parameters:**
- `message`: Message content
- `metadata` (optional): Additional message data

**Returns:** Promise that resolves when message is broadcast

#### `hasCapability(name: string): boolean`

Checks if agent has a specific capability.

**Parameters:**
- `name`: Capability name

**Returns:** True if agent has the capability

#### `getCapability(name: string): AgentCapability | undefined`

Gets capability details.

**Parameters:**
- `name`: Capability name

**Returns:** Capability object or undefined

#### `initialize(): Promise<void>`

Initializes the agent.

**Returns:** Promise that resolves when initialization is complete

#### `shutdown(): Promise<void>`

Shuts down the agent and cleans up resources.

**Returns:** Promise that resolves when shutdown is complete

#### `healthCheck(): Promise<AgentHealthStatus>`

Performs a health check on the agent.

**Returns:** Promise resolving to health status

**Example:**
```typescript
const health = await agent.healthCheck();
console.log(`Status: ${health.status}`);
console.log(`Active tasks: ${health.activeTasks}`);
```

---

## Specialized Agents

### ProjectManagerAgent

Extends BaseAgent with project management capabilities.

#### Additional Methods

##### `createProjectPlan(description: string, projectId: string): Promise<ProjectPlan>`

Creates a comprehensive project plan.

**Parameters:**
- `description`: Project description
- `projectId`: Project identifier

**Returns:** Promise resolving to project plan

##### `breakDownTask(taskDescription: string): Promise<TaskBreakdown>`

Breaks down a complex task into subtasks.

**Parameters:**
- `taskDescription`: Description of the task to break down

**Returns:** Promise resolving to task breakdown

##### `allocateResources(request: string): Promise<ResourceAllocation>`

Allocates team resources based on requirements.

**Parameters:**
- `request`: Resource allocation request description

**Returns:** Promise resolving to resource allocation plan

##### `generateStatusReport(): Promise<StatusReport>`

Generates a project status report.

**Returns:** Promise resolving to status report

##### `assessProjectRisks(context: string): Promise<RiskAssessment>`

Assesses project risks.

**Parameters:**
- `context`: Risk assessment context

**Returns:** Promise resolving to risk assessment

##### `addTeamMember(agentId: string): void`

Adds a team member to the project.

**Parameters:**
- `agentId`: Agent identifier to add

##### `removeTeamMember(agentId: string): void`

Removes a team member from the project.

**Parameters:**
- `agentId`: Agent identifier to remove

##### `getTeamMembers(): string[]`

Gets all team member IDs.

**Returns:** Array of team member agent IDs

### FrontendDeveloperAgent

Extends BaseAgent with frontend development capabilities.

#### Additional Methods

##### `implementUIDesign(designSpecs: any): Promise<UIImplementation>`

Implements UI designs into code.

**Parameters:**
- `designSpecs`: Design specifications

**Returns:** Promise resolving to UI implementation

##### `createComponent(componentSpec: any): Promise<ComponentResult>`

Creates React components.

**Parameters:**
- `componentSpec`: Component specifications

**Returns:** Promise resolving to component implementation

##### `optimizePerformance(performanceMetrics: any): Promise<OptimizationResult>`

Optimizes frontend performance.

**Parameters:**
- `performanceMetrics`: Current performance metrics

**Returns:** Promise resolving to optimization recommendations

### BackendDeveloperAgent

Extends BaseAgent with backend development capabilities.

#### Additional Methods

##### `designAPI(apiSpecs: any): Promise<APIDesign>`

Designs API endpoints and structure.

**Parameters:**
- `apiSpecs`: API specifications

**Returns:** Promise resolving to API design

##### `implementDatabase(dbRequirements: any): Promise<DatabaseResult>`

Implements database schemas and operations.

**Parameters:**
- `dbRequirements`: Database requirements

**Returns:** Promise resolving to database implementation

##### `setupAuthentication(authRequirements: any): Promise<AuthResult>`

Sets up authentication systems.

**Parameters:**
- `authRequirements`: Authentication requirements

**Returns:** Promise resolving to authentication setup

---

## Types and Interfaces

### AgentType
```typescript
type AgentType = 'project-manager' | 'frontend' | 'backend' | 'designer' | 'research' | 'social';
```

### AgentStatus
```typescript
type AgentStatus = 'idle' | 'active' | 'processing' | 'error' | 'offline';
```

### AgentCapability
```typescript
interface AgentCapability {
  name: string;
  description: string;
  parameters?: Record<string, any>;
}
```

### AgentTask
```typescript
interface AgentTask {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  assignedAt: Date;
  completedAt?: Date;
  result?: any;
  error?: string;
}
```

### AgentContext
```typescript
interface AgentContext {
  tenantId: string;
  projectId?: string;
  teamRole?: string;
  workingDirectory?: string;
  resources?: Record<string, any>;
}
```

### CreateAgentOptions
```typescript
interface CreateAgentOptions {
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
```

### AgentTeamConfiguration
```typescript
interface AgentTeamConfiguration {
  projectId: string;
  tenantId: string;
  teamStructure: {
    projectManager: boolean;
    frontend: number;
    backend: number;
    designer: number;
    research: number;
    social: number;
  };
  sharedResources?: Record<string, any>;
}
```

### AgentTeam
```typescript
interface AgentTeam {
  teamId: string;
  projectId: string;
  tenantId: string;
  projectManager?: ProjectManagerAgent;
  frontend: FrontendDeveloperAgent[];
  backend: BackendDeveloperAgent[];
  designer: DesignerAgent[];
  research: ResearchAgent[];
  social: SocialMediaAgent[];
}
```

### AgentHealthStatus
```typescript
interface AgentHealthStatus {
  status: AgentStatus;
  activeTasks: number;
  queuedMessages: number;
  lastActivity: Date;
}
```

### FactoryHealthCheck
```typescript
interface FactoryHealthCheck {
  healthy: number;
  unhealthy: number;
  details: {
    agentId: string;
    type: AgentType;
    status: AgentStatus;
    lastActivity: Date;
  }[];
}
```

### FactoryStatistics
```typescript
interface FactoryStatistics {
  totalAgents: number;
  agentsByType: Record<AgentType, number>;
  agentsByTenant: Record<string, number>;
  activeProjects: number;
}
```

---

## Error Handling

### Common Errors

#### `AgentCreationError`
Thrown when agent creation fails.

```typescript
try {
  const agent = await factory.createAgent('invalid-type', options);
} catch (error) {
  if (error.message.includes('Unsupported agent type')) {
    // Handle unsupported agent type
  }
}
```

#### `TaskExecutionError`
Task execution errors are handled internally and stored in the task's error field.

```typescript
await agent.assignTask(task);
const result = await agent.getTaskStatus(task.id);

if (result?.status === 'failed') {
  console.error('Task failed:', result.error);
}
```

#### `CommunicationError`
Errors in inter-agent communication.

```typescript
try {
  await agent.sendMessage(recipientId, message);
} catch (error) {
  console.error('Message failed to send:', error.message);
}
```

### Error Recovery

Agents automatically handle many error scenarios:

- **Task Failures**: Marked as failed with error details
- **Health Issues**: Reported in health checks
- **Communication Problems**: Logged and queued for retry

---

## Examples

### Complete Workflow Example

```typescript
import { AgentFactory } from '@/lib/agents/AgentFactory';

async function completeWorkflow() {
  // 1. Get factory
  const factory = AgentFactory.getInstance();
  
  // 2. Create team
  const team = await factory.createAgentTeam({
    projectId: 'web-app-2024',
    tenantId: 'acme-corp',
    teamStructure: {
      projectManager: true,
      frontend: 1,
      backend: 1,
      designer: 1,
      research: 0,
      social: 0
    }
  });
  
  // 3. Coordinate work
  const pm = team.projectManager!;
  const frontend = team.frontend[0];
  const backend = team.backend[0];
  
  // Project planning
  await pm.assignTask({
    id: 'project-plan',
    title: 'create_project_plan',
    description: 'Plan web application development',
    priority: 'high'
  });
  
  // Frontend work
  await frontend.assignTask({
    id: 'ui-components',
    title: 'create_component',
    description: 'Build component library',
    priority: 'high'
  });
  
  // Backend work  
  await backend.assignTask({
    id: 'api-design',
    title: 'design_api',
    description: 'Design REST API',
    priority: 'high'
  });
  
  // 4. Monitor progress
  const health = await factory.performHealthCheck();
  console.log(`Team health: ${health.healthy}/${health.healthy + health.unhealthy}`);
  
  // 5. Check results
  const pmResult = await pm.getTaskStatus('project-plan');
  const frontendResult = await frontend.getTaskStatus('ui-components');
  const backendResult = await backend.getTaskStatus('api-design');
  
  console.log('All tasks completed:', [pmResult, frontendResult, backendResult]
    .every(result => result?.status === 'completed'));
  
  // 6. Cleanup
  await factory.removeAgentsByTenant('acme-corp');
}
```

### Multi-Tenant Example

```typescript
async function multiTenantExample() {
  const factory = AgentFactory.getInstance();
  
  // Create agents for different companies
  const companyATeam = await factory.createAgentTeam({
    projectId: 'mobile-app',
    tenantId: 'company-a',
    teamStructure: { projectManager: true, frontend: 2, backend: 1, designer: 0, research: 0, social: 0 }
  });
  
  const companyBTeam = await factory.createAgentTeam({
    projectId: 'web-portal',
    tenantId: 'company-b', 
    teamStructure: { projectManager: true, frontend: 1, backend: 2, designer: 1, research: 0, social: 0 }
  });
  
  // Verify isolation
  const companyAAgents = factory.getAgentsByTenant('company-a');
  const companyBAgents = factory.getAgentsByTenant('company-b');
  
  console.log(`Company A: ${companyAAgents.length} agents`);
  console.log(`Company B: ${companyBAgents.length} agents`);
  
  // Selective cleanup
  await factory.removeAgentsByTenant('company-a');
  
  // Company B agents remain
  const remaining = factory.getAgentsByTenant('company-b');
  console.log(`Remaining: ${remaining.length} agents`);
}
```

For more examples, see:
- [Quick Start Guide](quick-start.md)
- [Basic Usage Examples](../examples/basic-usage.ts)
- [Test Files](../src/lib/agents/__tests__/) for advanced patterns
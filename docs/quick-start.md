# Quick Start Guide: Agent System

This guide will get you up and running with the Agent System in under 10 minutes.

## Prerequisites

- Node.js 18+ and npm
- TypeScript knowledge
- OpenAI API access (optional for basic usage)

## Installation

The agent system is already included in this project. To get started:

```bash
# Install dependencies
npm install

# Verify setup files and scripts
npm run verify

# Start development server
npm run dev
```

`npm run dev` is the canonical local runtime because it starts the custom `server.js` process and authenticated Socket.IO layer. Use `npm run dev:next` only when you explicitly want plain Next.js without that realtime server path.

If you want strict repo-wide verification, run `npm run verify:build`. That performs the heavier type-check and production build checks in addition to the basic setup verification.

## 5-Minute Tutorial

### Step 1: Create Your First Agent

```typescript
// examples/basic-agent.ts
import { AgentFactory } from '@/lib/agents/AgentFactory';

async function createFirstAgent() {
  // Get the factory instance
  const factory = AgentFactory.getInstance();
  
  // Create a project manager agent
  const projectManager = await factory.createAgent('project-manager', {
    tenantId: 'my-company',
    projectId: 'first-project',
  });
  
  console.log('Created agent:', projectManager.name);
  console.log('Agent ID:', projectManager.id);
  console.log('Agent status:', projectManager.status);
  
  return projectManager;
}

// Run the function
createFirstAgent().catch(console.error);
```

### Step 2: Assign a Task

```typescript
// examples/assign-task.ts
import { AgentFactory } from '@/lib/agents/AgentFactory';

async function assignFirstTask() {
  const factory = AgentFactory.getInstance();
  const agent = await factory.createAgent('project-manager', {
    tenantId: 'my-company',
  });
  
  // Assign a project planning task
  await agent.assignTask({
    id: 'first-task',
    title: 'create_project_plan',
    description: 'Create a plan for building a todo app',
    priority: 'high',
  });
  
  // Check the result
  const taskResult = await agent.getTaskStatus('first-task');
  console.log('Task status:', taskResult?.status);
  console.log('Task result:', taskResult?.result);
  
  // Clean up
  await factory.removeAgent(agent.id);
}

assignFirstTask().catch(console.error);
```

### Step 3: Create a Development Team

```typescript
// examples/create-team.ts
import { AgentFactory } from '@/lib/agents/AgentFactory';

async function createDevelopmentTeam() {
  const factory = AgentFactory.getInstance();
  
  // Create a full development team
  const team = await factory.createAgentTeam({
    projectId: 'todo-app',
    tenantId: 'my-startup',
    teamStructure: {
      projectManager: true,
      frontend: 1,
      backend: 1,
      designer: 1,
      research: 0,
      social: 0,
    },
    sharedResources: {
      repository: 'https://github.com/my-startup/todo-app',
      figmaDesign: 'https://figma.com/todo-app-design',
    },
  });
  
  console.log('Team created!');
  console.log('Project Manager:', team.projectManager?.name);
  console.log('Frontend Developers:', team.frontend.length);
  console.log('Backend Developers:', team.backend.length);
  console.log('Designers:', team.designer.length);
  
  // Get team statistics
  const stats = factory.getStatistics();
  console.log('Total agents:', stats.totalAgents);
  console.log('Active projects:', stats.activeProjects);
  
  return team;
}

createDevelopmentTeam().catch(console.error);
```

### Step 4: Coordinate Team Work

```typescript
// examples/team-coordination.ts
import { AgentFactory } from '@/lib/agents/AgentFactory';

async function coordinateTeamWork() {
  const factory = AgentFactory.getInstance();
  
  // Create team
  const team = await factory.createAgentTeam({
    projectId: 'coordination-demo',
    tenantId: 'demo-company',
    teamStructure: {
      projectManager: true,
      frontend: 1,
      backend: 1,
      designer: 0,
      research: 0,
      social: 0,
    },
  });
  
  const pm = team.projectManager!;
  const frontendDev = team.frontend[0];
  const backendDev = team.backend[0];
  
  // 1. Project manager creates project plan
  await pm.assignTask({
    id: 'project-plan',
    title: 'create_project_plan',
    description: 'Plan the todo app development',
    priority: 'high',
  });
  
  // 2. Assign frontend work
  await frontendDev.assignTask({
    id: 'frontend-task',
    title: 'create_component',
    description: 'Create todo list component',
    priority: 'high',
  });
  
  // 3. Assign backend work
  await backendDev.assignTask({
    id: 'backend-task',
    title: 'design_api',
    description: 'Design REST API for todos',
    priority: 'high',
  });
  
  // 4. Team communication
  await pm.sendMessage(frontendDev.id, 'Focus on responsive design');
  await pm.sendMessage(backendDev.id, 'Include authentication endpoints');
  await pm.broadcastMessage('Daily standup at 9 AM');
  
  // 5. Check all task results
  const pmResult = await pm.getTaskStatus('project-plan');
  const frontendResult = await frontendDev.getTaskStatus('frontend-task');
  const backendResult = await backendDev.getTaskStatus('backend-task');
  
  console.log('PM Task:', pmResult?.status);
  console.log('Frontend Task:', frontendResult?.status);
  console.log('Backend Task:', backendResult?.status);
  
  // 6. Health check
  const health = await factory.performHealthCheck();
  console.log('Healthy agents:', health.healthy);
  console.log('Unhealthy agents:', health.unhealthy);
  
  // Clean up
  await factory.removeAgentsByTenant('demo-company');
}

coordinateTeamWork().catch(console.error);
```

## Common Use Cases

### 1. Solo Project Manager

Perfect for small projects or planning phases:

```typescript
const factory = AgentFactory.getInstance();
const pm = await factory.createAgent('project-manager', {
  tenantId: 'solo-project',
});

// Break down a complex feature
const breakdown = await pm.breakDownTask(
  'Implement user authentication with social login'
);

console.log('Subtasks:', breakdown.subtasks);
```

### 2. Frontend Focus Team

For UI-heavy projects:

```typescript
const team = await factory.createAgentTeam({
  projectId: 'design-system',
  tenantId: 'design-company',
  teamStructure: {
    projectManager: true,
    frontend: 3,    // Multiple frontend developers
    backend: 0,     // No backend needed
    designer: 2,    // Multiple designers
    research: 1,    // UX research
    social: 0,
  },
});
```

### 3. Full-Stack Development

For complete web applications:

```typescript
const team = await factory.createAgentTeam({
  projectId: 'full-stack-app',
  tenantId: 'software-company',
  teamStructure: {
    projectManager: true,
    frontend: 2,
    backend: 2,
    designer: 1,
    research: 1,
    social: 1,
  },
  sharedResources: {
    database: 'postgresql://localhost/appdb',
    apiUrl: 'https://api.myapp.com',
    cdnUrl: 'https://cdn.myapp.com',
  },
});
```

## Development Workflow

### 1. Daily Development Routine

```typescript
// morning-standup.ts
async function dailyStandup() {
  const factory = AgentFactory.getInstance();
  
  // Get all agents for your project
  const agents = factory.getAgentsByProject('my-project');
  
  // Health check all agents
  const health = await factory.performHealthCheck();
  console.log('Team Health Report:', health);
  
  // Get status from project manager
  const pm = agents.find(a => a.type === 'project-manager');
  if (pm) {
    const statusReport = await (pm as any).generateStatusReport();
    console.log('Project Status:', statusReport);
  }
}
```

### 2. Feature Development Cycle

```typescript
// feature-development.ts
async function developFeature(featureDescription: string) {
  const factory = AgentFactory.getInstance();
  const team = factory.getAgentsByProject('current-project');
  
  const pm = team.find(a => a.type === 'project-manager');
  const frontend = team.find(a => a.type === 'frontend');
  const backend = team.find(a => a.type === 'backend');
  
  // 1. Break down feature
  const breakdown = await (pm as any).breakDownTask(featureDescription);
  
  // 2. Assign frontend tasks
  if (frontend) {
    await frontend.assignTask({
      id: `frontend-${Date.now()}`,
      title: 'implement_ui',
      description: breakdown.subtasks[0]?.title || 'Implement UI',
      priority: 'high',
    });
  }
  
  // 3. Assign backend tasks
  if (backend) {
    await backend.assignTask({
      id: `backend-${Date.now()}`,
      title: 'implement_api',
      description: breakdown.subtasks[1]?.title || 'Implement API',
      priority: 'high',
    });
  }
  
  return breakdown;
}
```

## Testing Your Setup

Create a test file to verify everything works:

```typescript
// test-setup.ts
import { AgentFactory } from '@/lib/agents/AgentFactory';

async function testSetup() {
  console.log('🚀 Testing Agent System Setup...');
  
  try {
    // 1. Create factory
    const factory = AgentFactory.getInstance();
    console.log('✅ Factory created');
    
    // 2. Create agent
    const agent = await factory.createAgent('frontend', {
      tenantId: 'test-tenant',
    });
    console.log('✅ Agent created:', agent.name);
    
    // 3. Assign task
    await agent.assignTask({
      id: 'test-task',
      title: 'test_capability',
      description: 'Test agent capabilities',
      priority: 'low',
    });
    console.log('✅ Task assigned');
    
    // 4. Check result
    const result = await agent.getTaskStatus('test-task');
    console.log('✅ Task completed:', result?.status);
    
    // 5. Clean up
    await factory.removeAgent(agent.id);
    console.log('✅ Cleanup complete');
    
    console.log('🎉 Setup test passed!');
  } catch (error) {
    console.error('❌ Setup test failed:', error);
  }
}

testSetup();
```

Run it with:
```bash
npx tsx test-setup.ts
```

## Next Steps

1. **Explore the API**: Read the full [Agent System Documentation](./agent-system.md)
2. **Run Examples**: Copy the examples above and try them out
3. **Build Your Team**: Create agents tailored to your project needs
4. **Integrate**: Connect agents to your existing development workflow
5. **Extend**: Create custom agent types for specialized tasks

## Troubleshooting

### Agent Creation Issues

```typescript
// Check factory status
const factory = AgentFactory.getInstance();
const stats = factory.getStatistics();
console.log('Factory stats:', stats);
```

### Task Execution Problems

```typescript
// Debug task execution
const task = await agent.getTaskStatus('task-id');
if (task?.status === 'failed') {
  console.error('Task error:', task.error);
}
```

### Communication Issues

```typescript
// Check agent health
const health = await agent.healthCheck();
console.log('Agent health:', health);
```

## Advanced Features

### Audit Logging and Security

The system includes comprehensive audit logging for security and compliance:

```typescript
// Enable audit logging for your agents
import { auditStreamer } from '@/lib/security/auditStreamer';

// Log agent actions automatically
const factory = AgentFactory.getInstance();
const agent = await factory.createAgent('project-manager', {
  tenantId: 'my-company',
  enableAuditLogging: true  // Automatic audit trail
});

// Check audit logs
const logs = await auditStreamer.getTenantLogs('my-company', {
  category: 'data',
  severity: 'high',
  limit: 50
});

console.log('Recent high-priority activities:', logs);
```

### Webhook Integration

Connect to third-party services with built-in webhook processing:

```typescript
// Register webhook handlers for your integrations
import { webhookFramework } from '@/lib/integrations/WebhookFramework';

// Handle GitHub events
webhookFramework.registerHandler({
  provider: 'github',
  eventTypes: ['push', 'pull_request'],
  handler: async (event) => {
    if (event.eventType === 'push') {
      // Update project progress based on commits
      const commits = event.payload.commits;
      console.log(`${commits.length} new commits in ${event.payload.repository.name}`);
    }
  },
  priority: 10,
  timeout: 15000
});

// Check webhook statistics
const stats = await webhookFramework.getStatistics(24); // Last 24 hours
console.log('Webhook processing stats:', stats);
```

### Real-time Monitoring

Monitor your agent system with built-in health checks:

```typescript
// Health check example
async function monitorSystem() {
  const factory = AgentFactory.getInstance();
  
  // Check agent factory health
  const agentHealth = await factory.performHealthCheck();
  
  // Check audit logging health
  const auditHealth = await auditStreamer.healthCheck();
  
  // Check webhook processing health
  const webhookHealth = await webhookFramework.healthCheck();
  
  console.log('System Health:', {
    agents: agentHealth,
    auditing: auditHealth,
    webhooks: webhookHealth
  });
}

// Run health checks periodically
setInterval(monitorSystem, 300000); // Every 5 minutes
```

### Integration Examples

#### GitHub Integration
```typescript
// Automatic project sync with GitHub
const team = await factory.createAgentTeam({
  projectId: 'github-sync-project',
  tenantId: 'my-startup',
  integrations: {
    github: {
      repository: 'my-startup/main-app',
      webhookUrl: 'https://api.myapp.com/integrations/webhook?provider=github',
      syncIssues: true,
      syncPullRequests: true
    }
  }
});
```

#### Slack Integration
```typescript
// Enable Slack notifications for your team
const projectManager = await factory.createAgent('project-manager', {
  tenantId: 'my-startup',
  integrations: {
    slack: {
      channelId: 'C1234567890',
      notifyOnTaskComplete: true,
      notifyOnDeployment: true
    }
  }
});
```

### Security and Compliance

#### GDPR Compliance
```typescript
// Built-in GDPR compliance features
const agent = await factory.createAgent('data-processor', {
  tenantId: 'eu-company',
  complianceMode: 'gdpr',
  dataRetention: '7-years',
  auditLevel: 'comprehensive'
});

// Data subject request handling
const userDataReport = await agent.generateDataReport('user@example.com');
console.log('User data report:', userDataReport);
```

#### Zero-Trust Security
```typescript
// Enable zero-trust security model
const secureAgent = await factory.createAgent('backend', {
  tenantId: 'secure-org',
  security: {
    mfaRequired: true,
    ipWhitelist: ['192.168.1.0/24'],
    encryptionAtRest: true,
    auditAllActions: true
  }
});
```

## API Endpoints

The system provides comprehensive REST APIs for monitoring and management:

### Audit Logs
- `GET /api/security/audit` - Retrieve audit logs with filtering
- `GET /api/security/audit/stats` - Get audit statistics and analytics
- `GET /api/security/audit/health` - Health check for audit system

### Webhooks
- `POST /api/integrations/webhook` - Universal webhook endpoint
- `GET /api/integrations/webhook/stats` - Webhook processing statistics
- `DELETE /api/integrations/webhook/cleanup` - Clean up old webhook events

### Integrations
- `GET /api/integrations` - List all integrations
- `POST /api/integrations` - Create new integration
- `GET /api/integrations/health` - Integration health status

## Production Deployment

### Docker Configuration

```dockerfile
# Multi-stage build for production
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM node:18-alpine AS runner
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY . .

# Enable audit logging and monitoring
ENV ENABLE_AUDIT_LOGGING=true
ENV SIEM_BASE_URL=https://siem.company.com
ENV WEBHOOK_PROCESSING=true

EXPOSE 3000
CMD ["npm", "start"]
```

### Kubernetes Deployment

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: dev-agency-app
spec:
  replicas: 3
  selector:
    matchLabels:
      app: dev-agency
  template:
    metadata:
      labels:
        app: dev-agency
    spec:
      containers:
      - name: app
        image: dev-agency:latest
        env:
        - name: MONGODB_URI
          valueFrom:
            secretKeyRef:
              name: mongodb-secret
              key: uri
        - name: SIEM_API_TOKEN
          valueFrom:
            secretKeyRef:
              name: siem-secret
              key: token
        ports:
        - containerPort: 3000
        livenessProbe:
          httpGet:
            path: /api/security/audit/health
            port: 3000
          initialDelaySeconds: 30
        readinessProbe:
          httpGet:
            path: /api/integrations/webhook/stats
            port: 3000
          initialDelaySeconds: 5
```

### Environment Variables

```bash
# Core configuration
NODE_ENV=production
PORT=3000
MONGODB_URI=mongodb://cluster.example.com:27017/devagency

# Security and audit logging
ENABLE_AUDIT_LOGGING=true
SIEM_BASE_URL=https://siem.company.com
SIEM_API_TOKEN=your-siem-token
AUDIT_RETENTION_DAYS=2555  # 7 years for compliance

# Webhook processing
WEBHOOK_PROCESSING=true
WEBHOOK_SECRET_GITHUB=your-github-secret
WEBHOOK_SECRET_SLACK=your-slack-secret

# Integration secrets
GITHUB_TOKEN=your-github-token
SLACK_BOT_TOKEN=your-slack-token
JIRA_API_TOKEN=your-jira-token
VERCEL_TOKEN=your-vercel-token
```

## Performance Optimization

### Scaling Recommendations

- **Horizontal Scaling**: Deploy multiple instances behind a load balancer
- **Database Sharding**: Partition audit logs by tenant for better performance
- **Webhook Processing**: Use Redis queues for high-volume webhook processing
- **Monitoring**: Enable Prometheus metrics for detailed performance tracking

### Memory Management

```typescript
// Optimize memory usage for large-scale deployments
const factory = AgentFactory.getInstance({
  maxAgentsPerTenant: 50,
  agentMemoryLimit: '256MB',
  auditBatchSize: 100,
  webhookQueueSize: 1000
});
```

## Support

- 📖 Full documentation: `docs/agent-system.md`
- 🔒 Security documentation: `docs/security-guide.md`
- 🔗 Integration guides: `docs/integrations/`
- 🧪 Test examples: `src/lib/agents/__tests__/`
- 📊 API documentation: `docs/api-reference.md`
- 💡 Usage patterns: Check the main README.md
- 🐛 Issues: Review test files for debugging patterns
- 🚨 Security incidents: `security@dev-agency.com`

## What's New

### v2.0 Features
- ✅ **Centralized Audit Logging** - SIEM integration with <30s streaming
- ✅ **Enhanced Webhook Framework** - Universal webhook processing with retry logic
- ✅ **Zero-Trust Security** - Multi-factor authentication and encryption
- ✅ **GDPR Compliance** - Built-in data protection and retention policies
- ✅ **Real-time Monitoring** - Comprehensive health checks and alerting
- ✅ **Third-party Integrations** - GitHub, Slack, Jira, Vercel, Figma support

Happy coding with the Agent System! 🚀 🔒

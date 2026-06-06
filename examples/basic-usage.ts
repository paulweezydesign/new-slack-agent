/**
 * Basic Agent System Usage Examples
 * 
 * This file demonstrates the fundamental operations of the Agent System.
 * Run with: npx tsx examples/basic-usage.ts
 */

import { AgentFactory } from '../src/lib/agents/AgentFactory';
import type { CreateAgentOptions } from '../src/lib/agents/AgentFactory';

// Example 1: Creating and using a single agent
async function example1_SingleAgent() {
  console.log('\n🔧 Example 1: Creating a Single Agent');
  console.log('=====================================');
  
  // Get factory instance with custom configuration
  const factory = AgentFactory.getInstance({
    model: 'gpt-4o-mini',
    temperature: 0.7,
    enableLogging: false, // Disable logging for cleaner output
  });
  
  // Create a project manager agent
  const projectManager = await factory.createAgent('project-manager', {
    tenantId: 'example-company',
    projectId: 'demo-project',
    teamRole: 'lead',
  });
  
  console.log(`✅ Created: ${projectManager.name}`);
  console.log(`📋 Agent ID: ${projectManager.id}`);
  console.log(`🏷️  Agent Type: ${projectManager.type}`);
  console.log(`📊 Status: ${projectManager.status}`);
  
  // Check agent capabilities
  console.log('\n📋 Available Capabilities:');
  projectManager.capabilities.forEach(cap => {
    console.log(`  • ${cap.name}: ${cap.description}`);
  });
  
  // Clean up
  await factory.removeAgent(projectManager.id);
  console.log('\n🧹 Agent removed successfully');
}

// Example 2: Task assignment and execution
async function example2_TaskExecution() {
  console.log('\n🎯 Example 2: Task Assignment and Execution');
  console.log('============================================');
  
  const factory = AgentFactory.getInstance();
  
  // Create a frontend developer
  const frontendDev = await factory.createAgent('frontend', {
    tenantId: 'example-company',
    projectId: 'task-demo',
  });
  
  console.log(`✅ Created: ${frontendDev.name}`);
  
  // Assign a component creation task
  const task = {
    id: 'login-component',
    title: 'create_component',
    description: 'Create a responsive login component with form validation',
    priority: 'high' as const,
  };
  
  console.log('\n📋 Assigning task...');
  await frontendDev.assignTask(task);
  
  // Check task status
  const taskResult = await frontendDev.getTaskStatus('login-component');
  console.log(`📊 Task Status: ${taskResult?.status}`);
  console.log(`⏰ Assigned At: ${taskResult?.assignedAt}`);
  console.log(`✅ Completed At: ${taskResult?.completedAt}`);
  
  if (taskResult?.result) {
    console.log('🎉 Task Result:', JSON.stringify(taskResult.result, null, 2));
  }
  
  // Clean up
  await factory.removeAgent(frontendDev.id);
  console.log('\n🧹 Cleanup completed');
}

// Example 3: Creating and managing a development team
async function example3_TeamCreation() {
  console.log('\n👥 Example 3: Development Team Creation');
  console.log('======================================');
  
  const factory = AgentFactory.getInstance();
  
  // Create a complete development team
  const team = await factory.createAgentTeam({
    projectId: 'team-demo',
    tenantId: 'startup-inc',
    teamStructure: {
      projectManager: true,
      frontend: 2,
      backend: 1,
      designer: 1,
      research: 1,
      social: 0, // No social media manager needed
      qa: 1,
    },
    sharedResources: {
      repository: 'https://github.com/startup-inc/new-app',
      designSystem: 'https://figma.com/startup-design-system',
      apiBaseUrl: 'https://api.startup-inc.com',
    },
  });
  
  console.log('🎉 Team created successfully!');
  console.log(`👤 Project Manager: ${team.projectManager?.name || 'None'}`);
  console.log(`💻 Frontend Developers: ${team.frontend.length}`);
  console.log(`⚙️  Backend Developers: ${team.backend.length}`);
  console.log(`🎨 Designers: ${team.designer.length}`);
  console.log(`🔍 Researchers: ${team.research.length}`);
  console.log(`📱 Social Media Managers: ${team.social.length}`);
  console.log(`🧪 QA Engineers: ${team.qa.length}`);
  
  // Show team member details
  console.log('\n👥 Team Member Details:');
  const allMembers = [
    ...(team.projectManager ? [team.projectManager] : []),
    ...team.frontend,
    ...team.backend,
    ...team.designer,
    ...team.research,
    ...team.social,
    ...team.qa,
  ];
  
  allMembers.forEach((member, index) => {
    console.log(`  ${index + 1}. ${member.name} (${member.id})`);
    console.log(`     Type: ${member.type}, Status: ${member.status}`);
    console.log(`     Tenant: ${member.context.tenantId}`);
  });
  
  // Get factory statistics
  const stats = factory.getStatistics();
  console.log('\n📊 Factory Statistics:');
  console.log(`  Total Agents: ${stats.totalAgents}`);
  console.log(`  Active Projects: ${stats.activeProjects}`);
  console.log(`  Agents by Type:`, stats.agentsByType);
  
  // Clean up the entire team
  await factory.removeAgentsByTenant('startup-inc');
  console.log('\n🧹 Team removed successfully');
}

// Example 4: Inter-agent communication
async function example4_AgentCommunication() {
  console.log('\n💬 Example 4: Agent Communication');
  console.log('=================================');
  
  const factory = AgentFactory.getInstance();
  
  // Create a small team
  const pm = await factory.createAgent('project-manager', {
    tenantId: 'comm-demo',
    projectId: 'communication-test',
  });
  
  const frontend = await factory.createAgent('frontend', {
    tenantId: 'comm-demo',
    projectId: 'communication-test',
  });
  
  const backend = await factory.createAgent('backend', {
    tenantId: 'comm-demo',
    projectId: 'communication-test',
  });
  
  console.log('✅ Communication team created');
  
  // Project manager sends individual messages
  console.log('\n📤 Sending individual messages...');
  await pm.sendMessage(frontend.id, 'Please focus on the dashboard component today');
  await pm.sendMessage(backend.id, 'Prepare the user API endpoints');
  
  // Agents receive messages
  await frontend.receiveMessage(pm.id, 'Dashboard component priority noted');
  await backend.receiveMessage(pm.id, 'User API endpoints will be ready by EOD');
  
  // Project manager broadcasts to everyone
  console.log('📢 Broadcasting team message...');
  await pm.broadcastMessage('Team standup meeting at 2 PM today');
  
  console.log('✅ Communication examples completed');
  
  // Clean up
  await factory.removeAgentsByTenant('comm-demo');
  console.log('🧹 Communication team cleaned up');
}

// Example 5: Health monitoring and error handling
async function example5_HealthMonitoring() {
  console.log('\n🏥 Example 5: Health Monitoring');
  console.log('===============================');
  
  const factory = AgentFactory.getInstance();
  
  // Create several agents
  const agents = await Promise.all([
    factory.createAgent('project-manager', { tenantId: 'health-demo' }),
    factory.createAgent('frontend', { tenantId: 'health-demo' }),
    factory.createAgent('backend', { tenantId: 'health-demo' }),
  ]);
  
  console.log(`✅ Created ${agents.length} agents for health monitoring`);
  
  // Check individual agent health
  console.log('\n🔍 Individual Agent Health Checks:');
  for (const agent of agents) {
    const health = await agent.healthCheck();
    console.log(`  ${agent.name}:`);
    console.log(`    Status: ${health.status}`);
    console.log(`    Active Tasks: ${health.activeTasks}`);
    console.log(`    Queued Messages: ${health.queuedMessages}`);
    console.log(`    Last Activity: ${health.lastActivity}`);
  }
  
  // Perform factory-wide health check
  console.log('\n🏥 Factory-wide Health Check:');
  const factoryHealth = await factory.performHealthCheck();
  console.log(`  Healthy Agents: ${factoryHealth.healthy}`);
  console.log(`  Unhealthy Agents: ${factoryHealth.unhealthy}`);
  console.log(`  Total Checked: ${factoryHealth.details.length}`);
  
  // Show detailed health information
  console.log('\n📋 Detailed Health Report:');
  factoryHealth.details.forEach((detail, index) => {
    console.log(`  ${index + 1}. Agent ${detail.agentId}:`);
    console.log(`     Type: ${detail.type}, Status: ${detail.status}`);
    console.log(`     Last Activity: ${detail.lastActivity}`);
  });
  
  // Test error handling with a failing task
  console.log('\n⚠️  Testing Error Handling:');
  try {
    // This will create an error because 'invalid-type' is not supported
    await factory.createAgent('invalid-type' as any, { tenantId: 'error-test' });
  } catch (error) {
    console.log(`✅ Error properly caught: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
  
  // Clean up
  await factory.removeAgentsByTenant('health-demo');
  console.log('\n🧹 Health monitoring demo cleaned up');
}

// Example 6: Multi-tenant operations
async function example6_MultiTenant() {
  console.log('\n🏢 Example 6: Multi-Tenant Operations');
  console.log('====================================');
  
  const factory = AgentFactory.getInstance();
  
  // Create agents for different tenants
  console.log('👥 Creating agents for different tenants...');
  
  // Company A agents
  const companyA_PM = await factory.createAgent('project-manager', {
    tenantId: 'company-a',
    projectId: 'project-alpha',
  });
  
  const companyA_Dev = await factory.createAgent('frontend', {
    tenantId: 'company-a',
    projectId: 'project-alpha',
  });
  
  // Company B agents
  const companyB_PM = await factory.createAgent('project-manager', {
    tenantId: 'company-b',
    projectId: 'project-beta',
  });
  
  const companyB_Dev = await factory.createAgent('backend', {
    tenantId: 'company-b',
    projectId: 'project-beta',
  });
  
  console.log('✅ Multi-tenant agents created');
  
  // Show tenant isolation
  console.log('\n🔒 Tenant Isolation:');
  const companyAAgents = factory.getAgentsByTenant('company-a');
  const companyBAgents = factory.getAgentsByTenant('company-b');
  
  console.log(`  Company A agents: ${companyAAgents.length}`);
  companyAAgents.forEach(agent => {
    console.log(`    - ${agent.name} (${agent.type})`);
  });
  
  console.log(`  Company B agents: ${companyBAgents.length}`);
  companyBAgents.forEach(agent => {
    console.log(`    - ${agent.name} (${agent.type})`);
  });
  
  // Show project-based filtering
  console.log('\n📁 Project-based Filtering:');
  const alphaProject = factory.getAgentsByProject('project-alpha');
  const betaProject = factory.getAgentsByProject('project-beta');
  
  console.log(`  Project Alpha agents: ${alphaProject.length}`);
  console.log(`  Project Beta agents: ${betaProject.length}`);
  
  // Selective cleanup - remove only Company A
  console.log('\n🧹 Selective Cleanup (removing Company A only):');
  await factory.removeAgentsByTenant('company-a');
  
  const remainingAgents = factory.getAllAgents();
  console.log(`  Remaining agents: ${remainingAgents.length}`);
  console.log(`  All belong to Company B: ${remainingAgents.every(a => a.context.tenantId === 'company-b')}`);
  
  // Final cleanup
  await factory.removeAgentsByTenant('company-b');
  console.log('🧹 Multi-tenant demo fully cleaned up');
}

// Main execution function
async function runAllExamples() {
  console.log('🚀 Agent System Examples');
  console.log('========================');
  console.log('This demo showcases the core functionality of the Agent System.\n');
  
  try {
    await example1_SingleAgent();
    await example2_TaskExecution();
    await example3_TeamCreation();
    await example4_AgentCommunication();
    await example5_HealthMonitoring();
    await example6_MultiTenant();
    
    console.log('\n🎉 All examples completed successfully!');
    console.log('\n📚 Next Steps:');
    console.log('  1. Read docs/agent-system.md for detailed API documentation');
    console.log('  2. Check docs/quick-start.md for more tutorials');
    console.log('  3. Explore the test files for advanced usage patterns');
    console.log('  4. Build your own agent workflows!');
    
  } catch (error) {
    console.error('\n❌ Error running examples:', error);
    process.exit(1);
  }
}

// Run all examples if this file is executed directly
if (require.main === module) {
  runAllExamples().catch(console.error);
}

// Export functions for individual testing
export {
  example1_SingleAgent,
  example2_TaskExecution,
  example3_TeamCreation,
  example4_AgentCommunication,
  example5_HealthMonitoring,
  example6_MultiTenant,
};
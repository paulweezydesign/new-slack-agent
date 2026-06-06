/**
 * Workflow Orchestration Demo
 * 
 * Demonstrates the complete multi-agent workflow orchestration system
 * Run with: npx tsx examples/workflow-orchestration.ts
 */

import { WorkflowOrchestrator } from '../src/lib/workflow/WorkflowOrchestrator';

// Example 1: Create and execute a complete project workflow
async function example1_CompleteProjectWorkflow() {
  console.log('\n🎼 Example 1: Complete Project Workflow');
  console.log('=======================================');
  
  const orchestrator = new WorkflowOrchestrator();
  
  // Create a web application project
  console.log('📋 Creating web application project workflow...');
  const { workflow, team, orchestrationId } = await orchestrator.createProjectWorkflow(
    'webapp-2024-001',
    'tech-startup-inc',
    {
      name: 'E-commerce Platform v2.0',
      description: 'Next-generation e-commerce platform with AI recommendations',
      teamStructure: {
        projectManager: true,
        frontend: 2,  // 2 frontend developers
        backend: 1,   // 1 backend developer
        designer: 1,  // 1 UI/UX designer
        research: 1,  // 1 market researcher
        social: 1,    // 1 social media manager
        qa: 1,
      },
    }
  );

  console.log(`✅ Created workflow: ${workflow.name}`);
  console.log(`🆔 Workflow ID: ${workflow.id}`);
  console.log(`🎯 Orchestration ID: ${orchestrationId}`);
  console.log(`👥 Team size: ${workflow.teamConfiguration.agents.length} agents`);
  console.log(`📅 Estimated completion: ${workflow.timeline.estimatedEndDate.toDateString()}`);
  
  // Show team composition
  console.log('\n👥 Team Composition:');
  console.log(`  📊 Project Manager: ${team.projectManager?.name || 'None'}`);
  console.log(`  💻 Frontend Developers: ${team.frontend.length}`);
  console.log(`  ⚙️  Backend Developers: ${team.backend.length}`);
  console.log(`  🎨 Designers: ${team.designer.length}`);
  console.log(`  🔍 Researchers: ${team.research.length}`);
  console.log(`  📱 Social Media Managers: ${team.social.length}`);

  // Show workflow phases
  console.log('\n📋 Workflow Phases:');
  workflow.phases.forEach((phase, index) => {
    console.log(`  ${index + 1}. ${phase.name} (${phase.estimatedDuration})`);
    console.log(`     ${phase.description}`);
    console.log(`     Required: ${phase.requiredAgentTypes.join(', ')}`);
  });

  // Start the workflow
  console.log('\n🚀 Starting workflow execution...');
  await orchestrator.startProjectWorkflow(workflow.id);

  // Get initial status
  let status = orchestrator.getWorkflowStatus(workflow.id);
  console.log(`📊 Current phase: ${status.workflow?.currentPhase}`);
  console.log(`📈 Total tasks created: ${status.workflow?.tasks.length}`);
  console.log(`⏱️  Recent events: ${status.recentEvents.length}`);

  // Show current phase tasks
  const currentPhaseTasks = status.workflow?.tasks.filter(t => t.phase === status.workflow?.currentPhase);
  console.log(`\n📋 ${status.workflow?.currentPhase} Phase Tasks:`);
  currentPhaseTasks?.forEach(task => {
    console.log(`  • ${task.title} (${task.priority}) → ${task.agentType} ${task.assignedAgentId ? '✓' : '⏳'}`);
    console.log(`    ${task.description}`);
  });

  return { orchestrator, workflow, status };
}

// Example 2: Simulate task completion and phase progression
async function example2_TaskCompletionAndProgression() {
  console.log('\n⚡ Example 2: Task Completion & Phase Progression');
  console.log('===============================================');
  
  const { orchestrator, workflow } = await example1_CompleteProjectWorkflow();
  
  console.log('\n🎯 Simulating task completion...');
  
  // Get current phase tasks
  let status = orchestrator.getWorkflowStatus(workflow.id);
  let currentPhaseTasks = status.workflow?.tasks.filter(t => t.phase === status.workflow?.currentPhase && t.status === 'in-progress');
  
  if (currentPhaseTasks && currentPhaseTasks.length > 0) {
    console.log(`\n📋 Completing ${currentPhaseTasks.length} tasks in ${status.workflow?.currentPhase} phase...`);
    
    // Complete each task with realistic results
    for (const task of currentPhaseTasks) {
      const result = generateTaskResult(task.title, task.agentType || 'unknown');
      
      console.log(`✅ Completing: ${task.title}`);
      console.log(`   Result: ${JSON.stringify(result, null, 2)}`);
      
      await orchestrator.completeTask(workflow.id, task.id, result);
      
      // Brief delay to show progression
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // Check status after completion
    await new Promise(resolve => setTimeout(resolve, 1000)); // Allow for phase transition
    
    status = orchestrator.getWorkflowStatus(workflow.id);
    console.log(`\n📊 Updated Status:`);
    console.log(`   Current Phase: ${status.workflow?.currentPhase}`);
    console.log(`   Workflow Status: ${status.workflow?.status}`);
    console.log(`   Progress: ${Math.round((status.metrics?.overallProgress || 0) * 100)}%`);
    console.log(`   Completed Tasks: ${status.metrics?.completedTasks}/${status.metrics?.totalTasks}`);
  }

  return { orchestrator, workflow, status };
}

// Example 3: Error handling and retry mechanisms
async function example3_ErrorHandlingAndRetries() {
  console.log('\n⚠️ Example 3: Error Handling & Retry Mechanisms');
  console.log('==============================================');
  
  const orchestrator = new WorkflowOrchestrator();
  
  // Create a smaller project for error testing
  const { workflow } = await orchestrator.createProjectWorkflow(
    'error-test-project',
    'error-test-tenant',
    {
      name: 'Error Handling Test Project',
      description: 'Testing error scenarios and recovery',
      teamStructure: {
        projectManager: true,
        frontend: 1,
        backend: 1,
        designer: 0,
        research: 0,
        social: 0,
        qa: 0,
      },
    }
  );

  await orchestrator.startProjectWorkflow(workflow.id);
  
  const status = orchestrator.getWorkflowStatus(workflow.id);
  const taskToFail = status.workflow?.tasks.find((task) => task.status === 'in-progress');
  
  if (taskToFail) {
    console.log(`❌ Simulating failure for task: ${taskToFail.title}`);
    await orchestrator.failTask(workflow.id, taskToFail.id, 'Simulated network timeout error');
    
    // Check retry behavior
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const updatedStatus = orchestrator.getWorkflowStatus(workflow.id);
    const failedTask = updatedStatus.workflow?.tasks.find(t => t.id === taskToFail.id);
    
    console.log(`🔄 Task retry info:`);
    console.log(`   Status: ${failedTask?.status}`);
    console.log(`   Retry Count: ${failedTask?.retryCount}/${failedTask?.maxRetries}`);
    console.log(`   Error: ${failedTask?.error}`);
    
    // Show recent events
    console.log(`\n📊 Recent Events:`);
    updatedStatus.recentEvents.slice(-5).forEach(event => {
      console.log(`   ${event.timestamp.toISOString()} - ${event.type}`);
    });
  }

  // Clean up
  await orchestrator.cancelWorkflow(workflow.id, 'Error testing complete');
  
  return orchestrator;
}

// Example 4: Using workflow templates
async function example4_WorkflowTemplates() {
  console.log('\n📋 Example 4: Workflow Templates');
  console.log('================================');
  
  const orchestrator = new WorkflowOrchestrator();
  
  // Show available templates
  const templates = orchestrator.getWorkflowTemplates();
  console.log(`🗂️ Available templates: ${templates.length}`);
  
  templates.forEach(template => {
    console.log(`\n📄 ${template.name} (${template.id})`);
    console.log(`   Category: ${template.category}`);
    console.log(`   Description: ${template.description}`);
    console.log(`   Complexity: ${'●'.repeat(template.complexity)} (${template.complexity}/10)`);
    console.log(`   Duration: ${template.estimatedDuration}`);
    console.log(`   Required Agents: ${template.requiredAgentTypes.join(', ')}`);
  });

  // Create a project from mobile app template
  console.log(`\n🚀 Creating project from 'mobile-app' template...`);
  const { workflow, team } = await orchestrator.createWorkflowFromTemplate(
    'mobile-app',
    'mobile-project-001',
    'mobile-startup',
    {
      name: 'Fitness Tracking App',
      description: 'AI-powered fitness tracking mobile application',
      teamSize: {
        frontend: 2,
        backend: 1,
        designer: 2,
        research: 1,
        social: 1,
      },
    }
  );

  console.log(`✅ Created: ${workflow.name}`);
  console.log(`📱 Mobile-optimized workflow with ${workflow.teamConfiguration.agents.length} specialists`);
  console.log(`🎨 Enhanced design team: ${team.designer.length} designers`);
  console.log(`📊 Research-driven approach: ${team.research.length} researchers`);

  // Start and show initial phase
  await orchestrator.startProjectWorkflow(workflow.id);
  const status = orchestrator.getWorkflowStatus(workflow.id);
  
  console.log(`\n📋 Initial Phase: ${status.workflow?.currentPhase}`);
  console.log(`📈 Tasks Generated: ${status.workflow?.tasks.length}`);

  return { orchestrator, workflow };
}

// Example 5: Multi-tenant workflow management
async function example5_MultiTenantManagement() {
  console.log('\n🏢 Example 5: Multi-Tenant Workflow Management');
  console.log('=============================================');
  
  const orchestrator = new WorkflowOrchestrator();
  
  // Create workflows for different tenants
  const companies = [
    { id: 'tech-startup-a', name: 'TechStart Alpha' },
    { id: 'enterprise-corp', name: 'Enterprise Corp' },
    { id: 'design-agency', name: 'Creative Design Agency' },
  ];

  const workflows = [];
  
  for (const company of companies) {
    console.log(`\n🏢 Creating workflow for ${company.name}...`);
    
    const { workflow } = await orchestrator.createProjectWorkflow(
      `project-${Date.now()}`,
      company.id,
      {
        name: `${company.name} Digital Platform`,
        description: `Custom digital platform for ${company.name}`,
        teamStructure: {
          projectManager: true,
          frontend: Math.floor(Math.random() * 2) + 1, // 1-2 frontend devs
          backend: 1,
          designer: Math.floor(Math.random() * 2) + 1, // 1-2 designers
          research: Math.random() > 0.5 ? 1 : 0,       // 50% chance of researcher
          social: Math.random() > 0.7 ? 1 : 0,         // 30% chance of social media
          qa: Math.random() > 0.5 ? 1 : 0,
        },
      }
    );
    
    workflows.push({ company, workflow });
    await orchestrator.startProjectWorkflow(workflow.id);
    
    console.log(`   ✅ ${workflow.name} (${workflow.teamConfiguration.agents.length} agents)`);
  }

  // Show tenant isolation
  console.log(`\n🔒 Tenant Isolation Verification:`);
  for (const company of companies) {
    const tenantWorkflows = orchestrator.getTenantWorkflows(company.id);
    console.log(`   ${company.name}: ${tenantWorkflows.length} workflow(s)`);
    
    tenantWorkflows.forEach(w => {
      const status = orchestrator.getWorkflowStatus(w.id);
      console.log(`     • ${w.name} - ${w.status} (${status.metrics?.totalTasks} tasks)`);
    });
  }

  // Show global statistics
  const stats = orchestrator.getOrchestratorStatistics();
  console.log(`\n📊 Global Statistics:`);
  console.log(`   Total Workflows: ${stats.totalWorkflows}`);
  console.log(`   Active Workflows: ${stats.activeWorkflows}`);
  console.log(`   Total Agents: ${stats.totalAgents}`);
  console.log(`   Top Templates: ${stats.topPerformingTemplates.join(', ')}`);

  return { orchestrator, workflows };
}

// Example 6: Comprehensive workflow monitoring
async function example6_WorkflowMonitoring() {
  console.log('\n📊 Example 6: Comprehensive Workflow Monitoring');
  console.log('==============================================');
  
  const { orchestrator, workflows } = await example5_MultiTenantManagement();
  
  console.log(`\n🔍 Detailed Workflow Analysis:`);
  
  for (const { company, workflow } of workflows) {
    console.log(`\n🏢 ${company.name} - ${workflow.name}:`);
    
    const status = orchestrator.getWorkflowStatus(workflow.id);
    const metrics = status.metrics;
    
    if (metrics) {
      console.log(`   📈 Overall Progress: ${Math.round(metrics.overallProgress * 100)}%`);
      console.log(`   📋 Tasks: ${metrics.completedTasks}/${metrics.totalTasks} completed`);
      console.log(`   ⏱️  Average Task Duration: ${Math.round(metrics.averageTaskDuration)} min`);
      console.log(`   🎯 Current Phase Progress: ${Math.round(metrics.currentPhaseProgress * 100)}%`);
      console.log(`   📅 On Track: ${metrics.isOnTrack ? '✅ Yes' : '⚠️ Behind Schedule'}`);
      console.log(`   🔧 Active Agents: ${metrics.activeAgents}`);
      console.log(`   ⚠️ Blocked Tasks: ${metrics.blockedTasks}`);
    }

    // Show recent activity
    console.log(`   📝 Recent Activity:`);
    status.recentEvents.slice(-3).forEach(event => {
      const time = event.timestamp.toLocaleTimeString();
      console.log(`     ${time} - ${event.type.replace(/\./g, ' ').toUpperCase()}`);
    });

    // Show current phase tasks
    const currentTasks = status.workflow?.tasks.filter(t => t.phase === status.workflow?.currentPhase);
    console.log(`   📋 Current Phase (${status.workflow?.currentPhase}): ${currentTasks?.length} tasks`);
    currentTasks?.slice(0, 3).forEach(task => {
      const statusIcon = task.status === 'completed' ? '✅' : 
                        task.status === 'in-progress' ? '🔄' : 
                        task.status === 'failed' ? '❌' : '⏳';
      console.log(`     ${statusIcon} ${task.title} (${task.priority})`);
    });
  }

  return orchestrator;
}

// Helper function to generate realistic task results
function generateTaskResult(taskTitle: string, agentType: string): any {
  const results = {
    'market-research': {
      marketSize: '$2.5B globally',
      competitors: ['CompetitorA', 'CompetitorB', 'CompetitorC'],
      opportunities: ['Mobile-first approach', 'AI integration', 'Subscription model'],
      threats: ['Market saturation', 'Regulatory changes'],
      recommendations: 'Focus on niche market with premium features'
    },
    'requirements': {
      functionalRequirements: ['User authentication', 'Payment processing', 'Real-time updates'],
      nonFunctionalRequirements: ['Performance: <200ms response', 'Availability: 99.9%'],
      stakeholderApproval: true,
      estimatedComplexity: 'Medium-High'
    },
    'ui-design': {
      mockupsCreated: 15,
      userFlowsDesigned: 8,
      designSystemComponents: 25,
      stakeholderFeedback: 'Positive - approved with minor revisions',
      accessibilityCompliance: 'WCAG 2.1 AA'
    },
    'frontend-implementation': {
      componentsImplemented: 20,
      testsCovered: '85%',
      performanceScore: 92,
      responsiveBreakpoints: ['mobile', 'tablet', 'desktop'],
      technologiesUsed: ['React', 'TypeScript', 'Tailwind CSS']
    },
    'backend-implementation': {
      endpointsImplemented: 12,
      databaseTablesCreated: 8,
      securityMeasures: ['JWT authentication', 'Rate limiting', 'Input validation'],
      testCoverage: '90%',
      technologiesUsed: ['Node.js', 'Express', 'MongoDB']
    },
    'integration-testing': {
      testSuitesPassed: 156,
      testSuitesFailed: 4,
      coveragePercentage: 88,
      performanceTestResults: 'All benchmarks met',
      securityScanResults: 'No critical vulnerabilities'
    },
    'deployment': {
      environmentsDeployed: ['staging', 'production'],
      deploymentStatus: 'successful',
      monitoringSetup: true,
      backupStrategy: 'Automated daily backups',
      rollbackPlan: 'Tested and verified'
    }
  };

  // Return appropriate result based on task title keywords
  const titleLower = taskTitle.toLowerCase();
  
  if (titleLower.includes('market') || titleLower.includes('research')) {
    return results['market-research'];
  } else if (titleLower.includes('requirement')) {
    return results['requirements'];
  } else if (titleLower.includes('ui') || titleLower.includes('design') || titleLower.includes('mockup')) {
    return results['ui-design'];
  } else if (titleLower.includes('frontend') && agentType === 'frontend') {
    return results['frontend-implementation'];
  } else if (titleLower.includes('backend') && agentType === 'backend') {
    return results['backend-implementation'];
  } else if (titleLower.includes('integration') || titleLower.includes('testing')) {
    return results['integration-testing'];
  } else if (titleLower.includes('deploy') || titleLower.includes('launch')) {
    return results['deployment'];
  } else {
    return {
      taskCompleted: true,
      completionTime: new Date().toISOString(),
      agent: agentType,
      status: 'success',
      notes: `${taskTitle} completed successfully by ${agentType} agent`
    };
  }
}

// Main execution function
async function runWorkflowOrchestrationDemo() {
  console.log('🎼 WORKFLOW ORCHESTRATION SYSTEM DEMO');
  console.log('====================================');
  console.log('Multi-Agent Project Delivery Orchestration\n');
  
  try {
    // Run all examples
    await example1_CompleteProjectWorkflow();
    await example2_TaskCompletionAndProgression();
    await example3_ErrorHandlingAndRetries();
    await example4_WorkflowTemplates();
    await example5_MultiTenantManagement();
    const orchestrator = await example6_WorkflowMonitoring();
    
    console.log('\n🎉 Workflow Orchestration Demo Complete!');
    console.log('\n📚 Key Features Demonstrated:');
    console.log('  ✅ Multi-agent team creation and coordination');
    console.log('  ✅ 5-phase project delivery pipeline');
    console.log('  ✅ Task assignment and execution tracking');
    console.log('  ✅ Error handling and retry mechanisms');
    console.log('  ✅ Workflow templates and customization');
    console.log('  ✅ Multi-tenant isolation and management');
    console.log('  ✅ Real-time monitoring and metrics');
    console.log('  ✅ Event-driven architecture');
    console.log('  ✅ Rollback and recovery capabilities');
    
    console.log('\n🚀 The workflow orchestration system is ready for enterprise use!');
    
    // Show final statistics
    const finalStats = orchestrator.getOrchestratorStatistics();
    console.log('\n📊 Final Demo Statistics:');
    console.log(`  Total Workflows Created: ${finalStats.totalWorkflows}`);
    console.log(`  Total Agents Coordinated: ${finalStats.totalAgents}`);
    console.log(`  Templates Available: ${orchestrator.getWorkflowTemplates().length}`);
    
  } catch (error) {
    console.error('\n❌ Demo Error:', error);
  }
}

// Run the demo if this file is executed directly
if (require.main === module) {
  runWorkflowOrchestrationDemo().catch(console.error);
}

export {
  example1_CompleteProjectWorkflow,
  example2_TaskCompletionAndProgression,
  example3_ErrorHandlingAndRetries,
  example4_WorkflowTemplates,
  example5_MultiTenantManagement,
  example6_WorkflowMonitoring,
};

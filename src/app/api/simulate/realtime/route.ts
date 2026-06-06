import { NextRequest, NextResponse } from 'next/server';
import { taskMasterWS } from '@/lib/websocket/taskMasterIntegration';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, data } = body;

    switch (action) {
      case 'deploy-agents':
        // Simulate agent deployment
        const agents = [
          { id: 'security-agent-001', name: 'Security Specialist', focus: 'Security analysis and implementation' },
          { id: 'frontend-agent-001', name: 'Frontend Developer', focus: 'UI/UX development' },
          { id: 'backend-agent-001', name: 'Backend Developer', focus: 'API and database development' },
          { id: 'qa-agent-001', name: 'QA Engineer', focus: 'Testing and quality assurance' },
          { id: 'devops-agent-001', name: 'DevOps Engineer', focus: 'CI/CD and deployment' }
        ];
        
        taskMasterWS.simulateAgentDeployment(agents);
        
        return NextResponse.json({ 
          success: true, 
          message: 'Agents deployed successfully',
          agents: agents.length
        });

      case 'task-progress':
        // Simulate task progress
        const { taskId, agentId, agentName, progress, message } = data;
        taskMasterWS.simulateTaskProgress(taskId, agentId, agentName, progress, message);
        
        return NextResponse.json({ 
          success: true, 
          message: 'Task progress updated',
          taskId,
          progress 
        });

      case 'complete-task':
        // Simulate task completion
        taskMasterWS.handleTaskMasterEvent({
          type: 'task-complete',
          taskId: data.taskId,
          agentId: data.agentId,
          agentName: data.agentName,
          progress: 100,
          status: 'completed',
          message: data.message || 'Task completed successfully',
          timestamp: Date.now()
        });
        
        return NextResponse.json({ 
          success: true, 
          message: 'Task completed',
          taskId: data.taskId
        });

      case 'error-task':
        // Simulate task error
        taskMasterWS.handleTaskMasterEvent({
          type: 'task-error',
          taskId: data.taskId,
          agentId: data.agentId,
          agentName: data.agentName,
          progress: data.progress || 0,
          status: 'error',
          message: data.message || 'Task encountered an error',
          timestamp: Date.now()
        });
        
        return NextResponse.json({ 
          success: true, 
          message: 'Task error simulated',
          taskId: data.taskId
        });

      case 'clear-all':
        // Clear all simulated data
        taskMasterWS.clearAll();
        
        return NextResponse.json({ 
          success: true, 
          message: 'All simulation data cleared'
        });

      default:
        return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Simulation API error:', error);
    return NextResponse.json({ error: 'Failed to process simulation' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const agents = taskMasterWS.getCurrentAgentStatuses();
    const projects = taskMasterWS.getCurrentProjectUpdates();
    
    return NextResponse.json({
      agents,
      projects,
      totalAgents: agents.length,
      activeAgents: agents.filter(a => a.status === 'processing').length,
      completedAgents: agents.filter(a => a.status === 'completed').length,
      errorAgents: agents.filter(a => a.status === 'error').length
    });
  } catch (error) {
    console.error('Simulation status error:', error);
    return NextResponse.json({ error: 'Failed to get simulation status' }, { status: 500 });
  }
}
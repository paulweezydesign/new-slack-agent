import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { getAgent, getAgentTasks, updateAgent, addAgentTask } from '@/lib/services/agentService';

export async function GET(
  request: NextRequest,
  { params }: { params: { agentId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { agentId } = params;
    const agent = await getAgent(agentId);
    
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
    }

    const tasks = getAgentTasks(agentId);

    return NextResponse.json({
      agentId,
      agentName: agent.name,
      tasks,
      total: tasks.length,
      pending: tasks.filter(t => t.status === 'assigned').length,
      inProgress: tasks.filter(t => t.status === 'in-progress').length,
      completed: tasks.filter(t => t.status === 'completed').length
    });
  } catch (error) {
    console.error('Get agent tasks error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { agentId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { agentId } = params;
    const agent = await getAgent(agentId);
    
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
    }

    const body = await request.json();
    const { title, description, priority, estimatedDuration } = body;

    if (!title || !description) {
      return NextResponse.json({ 
        error: 'Title and description are required' 
      }, { status: 400 });
    }

    // Create new task
    const task = {
      id: `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      agentId,
      title,
      description,
      priority: priority || 'medium',
      estimatedDuration: estimatedDuration || 'Unknown',
      status: 'assigned',
      progress: 0,
      assignedAt: new Date().toISOString(),
      assignedBy: session.user.id,
      updates: []
    };

    // Store task using shared function
    addAgentTask(agentId, task);

    // Update agent status using shared function
    if (agent.status === 'idle' || agent.status === 'ready') {
      const agentUpdates = {
        status: 'working',
        currentTask: title,
        progress: 0,
        metrics: {
          ...agent.metrics,
          tasksInProgress: (agent.metrics?.tasksInProgress || 0) + 1
        }
      };
      await updateAgent(agentId, agentUpdates);
    }

    // Start task simulation
    setTimeout(() => {
      simulateTaskExecution(agentId, task.id);
    }, 2000);

    return NextResponse.json({
      success: true,
      task,
      message: `Task "${title}" assigned to ${agent.name}`
    });

  } catch (error) {
    console.error('Assign task error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

async function simulateTaskExecution(agentId: string, taskId: string) {
  const agent = await getAgent(agentId);
  const tasks = getAgentTasks(agentId) || [];
  const task = tasks.find(t => t.id === taskId);
  
  if (!agent || !task) return;

  try {
    // Realistic task execution simulation
    const executionSteps = [
      { progress: 10, status: 'in-progress', update: 'Task started - analyzing requirements' },
      { progress: 25, status: 'in-progress', update: 'Research and planning phase' },
      { progress: 50, status: 'in-progress', update: 'Implementation in progress' },
      { progress: 75, status: 'in-progress', update: 'Testing and validation' },
      { progress: 90, status: 'in-progress', update: 'Final review and documentation' },
      { progress: 100, status: 'completed', update: 'Task completed successfully' }
    ];

    for (const step of executionSteps) {
      // Wait between steps (realistic timing)
      await new Promise(resolve => setTimeout(resolve, 5000 + Math.random() * 10000));
      
      // Update task
      task.progress = step.progress;
      task.status = step.status;
      task.updates.push({
        timestamp: new Date().toISOString(),
        progress: step.progress,
        message: step.update
      });

      if (step.status === 'completed') {
        task.completedAt = new Date().toISOString();
        task.result = generateTaskResult(agent.type, task.title);
        
        // Update agent metrics using shared function
        const updatedMetrics = {
          ...agent.metrics,
          tasksCompleted: (agent.metrics?.tasksCompleted || 0) + 1,
          tasksInProgress: Math.max(0, (agent.metrics?.tasksInProgress || 0) - 1)
        };
        updatedMetrics.successRate = (updatedMetrics.tasksCompleted / 
          (updatedMetrics.tasksCompleted + 1)) * 100;

        // Check if agent has more tasks
        const pendingTasks = tasks.filter(t => t.status === 'assigned');
        if (pendingTasks.length > 0) {
          // Start next task
          const nextTask = pendingTasks[0];
          await updateAgent(agentId, {
            currentTask: nextTask.title,
            progress: 0,
            metrics: updatedMetrics
          });
        } else {
          // Agent is now idle
          await updateAgent(agentId, {
            status: 'ready',
            currentTask: 'Ready for new assignments',
            progress: 100,
            metrics: updatedMetrics
          });
        }
      } else {
        // Update agent progress using shared function
        await updateAgent(agentId, {
          progress: step.progress,
          currentTask: `${task.title}: ${step.update}`
        });
      }
      
      console.log(`🤖 ${agent.name}: ${step.update} (${step.progress}%)`);
    }
  } catch (error) {
    console.error(`Task execution failed for ${agentId}:`, error);
    
    // Mark task as failed
    task.status = 'error';
    task.error = error instanceof Error ? error.message : 'Unknown error';
    task.completedAt = new Date().toISOString();
    
    // Update agent status using shared function
    await updateAgent(agentId, {
      status: 'error',
      currentTask: `Error: ${task.title}`
    });
  }
}

function generateTaskResult(agentType: string, taskTitle: string): string {
  const resultTemplates = {
    'frontend': [
      `Completed ${taskTitle} with optimized React components`,
      'Implemented responsive design with 95% performance score',
      'Added accessibility features and proper error handling'
    ],
    'backend': [
      `Delivered ${taskTitle} with robust API endpoints`,
      'Implemented proper authentication and rate limiting',
      'Optimized database queries for improved performance'
    ],
    'security': [
      `Security assessment for ${taskTitle} completed`,
      'Identified and addressed 3 potential vulnerabilities',
      'Implemented additional security measures and monitoring'
    ],
    'qa': [
      `Quality assurance for ${taskTitle} completed`,
      'Created comprehensive test suite with 90% coverage',
      'Identified and documented 2 improvement opportunities'
    ],
    'devops': [
      `DevOps implementation for ${taskTitle} completed`,
      'Set up automated deployment pipeline',
      'Configured monitoring and alerting systems'
    ],
    'research': [
      `Research analysis for ${taskTitle} completed`,
      'Analyzed 5 potential solutions and frameworks',
      'Provided detailed recommendations and implementation plan'
    ]
  };

  const templates =
    resultTemplates[agentType as keyof typeof resultTemplates] || [
    `Task ${taskTitle} completed successfully`,
    'Delivered high-quality results',
    'Ready for next assignment'
  ];

  return templates.join('. ');
}
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import mongoose from 'mongoose';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/mongodb';
import { Agent } from '@/lib/models/Agent';
import type { IAgent } from '@/lib/models/Agent';
import { AgentOutputService } from '@/lib/services/AgentOutputService';

const AgentModel = Agent as mongoose.Model<IAgent>;

function getAgentCapabilities(agentType: string): string[] {
  const capabilities: Record<string, string[]> = {
    'designer': ['UI Design', 'UX Research', 'Prototyping', 'Branding', 'Visual Assets'],
    'frontend': ['React Development', 'TypeScript', 'CSS/Tailwind', 'Testing', 'Performance'],
    'backend': ['API Development', 'Database Design', 'Authentication', 'Security', 'Deployment'],
    'project-manager': ['Planning', 'Coordination', 'Timeline Management', 'Communication', 'Risk Assessment'],
    'research': ['Market Analysis', 'Competitive Research', 'Data Collection', 'Trend Analysis', 'Reporting'],
    'social': ['Content Creation', 'Social Strategy', 'Campaign Management', 'Analytics', 'Community Management']
  };
  return capabilities[agentType] || ['General AI Assistance'];
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const body = await request.json();
    const {
      agentType,
      title,
      description,
      requirements,
      deadline,
      priority = 'medium',
      estimatedBudget,
      projectId
    } = body;

    // Validation
    if (!agentType || !title || !description || !requirements?.length) {
      return NextResponse.json(
        { error: 'Missing required fields: agentType, title, description, requirements' },
        { status: 400 }
      );
    }

    // Create commission request
    const commissionRequest = {
      requestId: `comm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId: session.user.id,
      tenantId: session.user.tenantId,
      agentType,
      title,
      description,
      requirements: requirements.filter((req: string) => req.trim()),
      deadline: deadline ? new Date(deadline) : undefined,
      priority,
      estimatedBudget,
      projectId,
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Map agent types to model types
    const agentTypeMap: Record<string, string> = {
      'designer': 'designer',
      'frontenddeveloper': 'frontend',
      'backenddeveloper': 'backend',
      'projectmanager': 'project-manager',
      'research': 'research',
      'socialmedia': 'social'
    };

    const modelAgentType = agentTypeMap[agentType] || agentType;

    // Find or create appropriate agent
    let agent = await AgentModel.findOne({
      tenantId: session.user.tenantId,
      type: modelAgentType as IAgent['type'],
      status: 'active',
    }).exec();

    if (!agent) {
      // Create new agent if none exists
      const newAgent = new AgentModel({
        agentId: `agent_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        tenantId: session.user.tenantId,
        name: `${agentType.charAt(0).toUpperCase() + agentType.slice(1)} Agent`,
        type: modelAgentType as IAgent['type'],
        status: 'active',
        capabilities: getAgentCapabilities(modelAgentType),
        configuration: {
          maxConcurrentTasks: 5,
          timeoutMinutes: 30,
          retryPolicy: {
            maxRetries: 3,
            backoffMs: 1000
          }
        }
      });

      agent = await newAgent.save();
    }

    // Assign commission to agent
    const assignedCommission = {
      ...commissionRequest,
      assignedAgentId: agent.agentId,
      status: 'assigned'
    };

    // Simulate async work processing
    console.log(`Commission ${assignedCommission.requestId} assigned to agent ${agent.agentId}`);
    
    setTimeout(async () => {
      try {
        // This would normally be handled by the agent's task processing system
        const mockOutput = await createMockOutput(assignedCommission);
        console.log(`Commission ${assignedCommission.requestId} completed with output ${mockOutput.outputId}`);
      } catch (error) {
        console.error(`Commission ${assignedCommission.requestId} failed:`, error);
      }
    }, 5000); // Simulate 5 second processing time

    return NextResponse.json({
      success: true,
      commission: assignedCommission,
      message: 'Commission submitted successfully and assigned to agent'
    });

  } catch (error) {
    console.error('Commission creation failed:', error);
    return NextResponse.json(
      { error: 'Failed to create commission' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const agentType = searchParams.get('agentType');
    const projectId = searchParams.get('projectId');

    // In a real implementation, this would fetch from a CommissionRequest model
    // For now, return empty array as commissions are handled in memory
    const commissions: any[] = [];

    return NextResponse.json({
      commissions,
      total: commissions.length
    });

  } catch (error) {
    console.error('Failed to fetch commissions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch commissions' },
      { status: 500 }
    );
  }
}

// Helper function to create and save actual output to database
async function createMockOutput(commission: any) {
  const outputService = AgentOutputService.getInstance();
  
  const mockOutputs = {
    designer: {
      title: `Design Brief: ${commission.title}`,
      content: `# Design Brief\n\n## Project Overview\n${commission.description}\n\n## Requirements\n${commission.requirements.map((req: string, i: number) => `${i + 1}. ${req}`).join('\n')}\n\n## Design Recommendations\n- Modern, clean aesthetic\n- Mobile-first responsive design\n- Accessibility compliant\n- Brand-consistent color scheme\n\n## Next Steps\n- Create wireframes\n- Develop mood board\n- Design system creation`,
      outputType: 'documentation' as const
    },
    frontenddeveloper: {
      title: `Frontend Implementation: ${commission.title}`,
      content: `// Component implementation for ${commission.title}\n\nimport React from 'react';\n\nconst ${commission.title.replace(/[^a-zA-Z0-9]/g, '')}Component = () => {\n  // Implementation based on requirements:\n  ${commission.requirements.map((req: string) => `  // - ${req}`).join('\n')}\n  \n  return (\n    <div className="container">\n      <h1>${commission.title}</h1>\n      {/* Component implementation */}\n    </div>\n  );\n};\n\nexport default ${commission.title.replace(/[^a-zA-Z0-9]/g, '')}Component;`,
      outputType: 'code' as const
    },
    backenddeveloper: {
      title: `Backend API: ${commission.title}`,
      content: `// API endpoint for ${commission.title}\n\nimport { NextRequest, NextResponse } from 'next/server';\n\n// Requirements implemented:\n${commission.requirements.map((req: string) => `// - ${req}`).join('\n')}\n\nexport async function GET(request: NextRequest) {\n  try {\n    // Implementation logic\n    return NextResponse.json({ success: true });\n  } catch (error) {\n    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });\n  }\n}`,
      outputType: 'code' as const
    },
    research: {
      title: `Research Report: ${commission.title}`,
      content: `# Research Analysis\n\n## Executive Summary\n${commission.description}\n\n## Key Findings\n${commission.requirements.map((req: string, i: number) => `${i + 1}. ${req}`).join('\n')}\n\n## Market Analysis\n- Current market trends\n- Competitive landscape\n- Target audience insights\n\n## Recommendations\n- Strategic approach\n- Implementation timeline\n- Success metrics`,
      outputType: 'report' as const
    }
  };

  const template = mockOutputs[commission.agentType as keyof typeof mockOutputs] || mockOutputs.designer;
  
  // Create the output data
  const outputData = {
    tenantId: commission.tenantId,
    projectId: commission.projectId || 'demo-project',
    taskId: commission.requestId,
    agentId: commission.assignedAgentId,
    agentName: `${commission.agentType.charAt(0).toUpperCase() + commission.agentType.slice(1)} Agent`,
    agentType: commission.agentType,
    title: template.title,
    description: `Generated in response to commission: ${commission.title}`,
    outputType: template.outputType,
    content: template.content,
    tags: ['commissioned', commission.priority, commission.agentType]
  };

  // Actually save to database using AgentOutputService
  const savedOutput = await outputService.createOutput(outputData);
  
  console.log(`✅ Output saved to database with ID: ${savedOutput.outputId}`);
  
  return savedOutput;
}
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { AgentOutputService } from '@/lib/services/AgentOutputService';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tenantId = session.user.tenantId;
    if (!tenantId) {
      return NextResponse.json({ error: 'Tenant context is required' }, { status: 400 });
    }

    const outputId = params.id;
    const outputService = AgentOutputService.getInstance();

    // Get output
    const output = await outputService.getOutput(outputId, tenantId);
    if (!output) {
      return NextResponse.json({ error: 'Output not found' }, { status: 404 });
    }

    // Determine content type and file extension
    let contentType = 'text/plain';
    let fileExtension = 'txt';
    let filename = `${output.title.replace(/[^a-zA-Z0-9]/g, '_')}`;

    switch (output.outputType) {
      case 'code':
        contentType = 'application/zip';
        fileExtension = 'zip';
        break;
      case 'image':
        if (output.content?.startsWith('data:image/')) {
          const mimeMatch = output.content.match(/data:image\/([^;]+)/);
          const imageExtension = mimeMatch?.[1];
          if (imageExtension) {
            contentType = `image/${imageExtension}`;
            fileExtension = imageExtension;
          }
        } else {
          contentType = 'image/png';
          fileExtension = 'png';
        }
        break;
      case 'report':
      case 'analysis':
      case 'documentation':
        contentType = 'text/markdown';
        fileExtension = 'md';
        break;
      case 'data':
        contentType = 'application/json';
        fileExtension = 'json';
        break;
      default:
        contentType = 'text/plain';
        fileExtension = 'txt';
    }

    // Prepare content for download
    let downloadContent: Buffer | string = output.content || '';

    if (output.outputType === 'code') {
      // For code outputs, create a simple zip-like structure (simulated)
      // In a real implementation, you'd use a proper zip library
      downloadContent = JSON.stringify({
        title: output.title,
        description: output.description,
        code: output.content,
        structuredData: output.structuredData,
        metadata: {
          agentType: output.agentType,
          agentName: output.agentName,
          createdAt: output.createdAt,
          version: output.version
        }
      }, null, 2);
      contentType = 'application/json';
      fileExtension = 'json';
    } else if (output.outputType === 'image' && output.content?.startsWith('data:image/')) {
      // Convert base64 image to buffer
      const base64Data = output.content.split(',')[1];
      if (!base64Data) {
        return NextResponse.json({ error: 'Invalid image content' }, { status: 400 });
      }
      downloadContent = Buffer.from(base64Data, 'base64');
    } else if (output.outputType === 'data') {
      downloadContent = JSON.stringify(output.structuredData || {}, null, 2);
    } else {
      // Include metadata for text-based outputs
      const metadata = `---
Title: ${output.title}
Description: ${output.description}
Agent: ${output.agentName} (${output.agentType})
Created: ${new Date(output.createdAt).toLocaleString()}
Version: ${output.version}
Quality Score: ${Math.round(output.qualityMetrics.overallScore * 100)}%
---

${output.content || 'No content available'}
`;
      downloadContent = metadata;
    }

    // Create response with appropriate headers
    const responseBody =
      typeof downloadContent === 'string' ? downloadContent : new Uint8Array(downloadContent);
    const response = new NextResponse(responseBody);
    
    response.headers.set('Content-Type', contentType);
    response.headers.set('Content-Disposition', `attachment; filename="${filename}.${fileExtension}"`);
    
    if (typeof downloadContent === 'string') {
      response.headers.set('Content-Length', Buffer.byteLength(downloadContent, 'utf8').toString());
    } else {
      response.headers.set('Content-Length', downloadContent.length.toString());
    }

    return response;

  } catch (error) {
    console.error('Failed to download output:', error);
    return NextResponse.json(
      { error: 'Failed to download output' },
      { status: 500 }
    );
  }
}

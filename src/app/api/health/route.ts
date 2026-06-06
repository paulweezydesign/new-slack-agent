import { NextResponse } from 'next/server';

export async function GET() {
  const openaiConfigured = Boolean(process.env.OPENAI_API_KEY?.trim());

  const healthCheck = {
    status: 'OK',
    timestamp: new Date().toISOString(),
    service: 'Multi-Agent Dev Firm',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    checks: {
      typescript: '✅ Compiled successfully',
      nextjs: '✅ Server running',
      /** Agents need OPENAI_API_KEY to call models; factory still loads without it */
      agentEngine: openaiConfigured
        ? '✅ OpenAI API key present (agents can run tasks)'
        : '⚠️ OPENAI_API_KEY missing — agent LLM calls will fail until set',
      api: '✅ Responding',
    },
    uptime: process.uptime(),
  };

  return NextResponse.json(healthCheck);
}
// Agent exports for Multi-Agent Development Firm
// Export all agent classes and interfaces

// Base Agent
export { BaseAgent, type AgentCapability, type AgentTask, type AgentContext, type AgentCommunication } from './BaseAgent';

// Specialized Agent Classes
export { ProjectManagerAgent } from './ProjectManagerAgent';
export { FrontendDeveloperAgent } from './FrontendDeveloperAgent';
export { BackendDeveloperAgent } from './BackendDeveloperAgent';
// QAAgent is server-only due to Node.js dependencies - use dynamic import\n// const { QAAgent } = await import('./QAAgent');
export { DesignerAgent } from './DesignerAgent';
// ResearchAgent is server-only due to Node.js dependencies - use dynamic import\n// const { ResearchAgent } = await import('./ResearchAgent');
export { SocialMediaAgent } from './SocialMediaAgent';

// Client-side agent interfaces
export * from './AgentInterfaces';

// QA Agent Interface with proper exports
export { QAAgentClient, type QAAgentStatus, type QAMetrics, type TestCase, type TestResult, type TestSuite, type BugReport, type CodeAnalysisResult, type TestReport } from './QAAgentInterface';

// Agent communication and coordination
export { AgentCommunicationSystem } from './AgentCommunication';
export { AgentCoordinationManager } from './AgentCoordination';
export { MultiAgentWorkflowOrchestrator } from './WorkflowOrchestrator';
export { ClientAgentManager } from './ClientAgentManager';

// Re-export agent types from the main types file
export type { AgentType, AgentStatus } from '@/types/agent';
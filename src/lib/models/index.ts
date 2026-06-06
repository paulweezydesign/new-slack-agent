// MongoDB Models for Multi-Agent Development Firm
// Multi-tenant architecture with proper isolation and indexing

export { Tenant, type ITenant } from './Tenant';
export { TenantEvent, type ITenantEvent } from './TenantEvent';
export { TenantUsage, type ITenantUsage } from './TenantUsage';
export { PlanDefinition, type IPlanDefinition } from './PlanDefinition';
export { Agent, type IAgent } from './Agent';
export { AgentState, type IAgentState } from './AgentState';
export { Project, type IProject } from './Project';
export { Workflow, type IWorkflow } from './Workflow';
export { Task, type ITask } from './Task';
export { Conversation, type IConversation } from './Conversation';
export { User, type IUser, type UserRole } from './User';
export { AuditLog, type IAuditLog } from './AuditLog';

// Re-export database connection
export { default as connectToDatabase } from '../mongodb';
// Client-side agent management (safe for browser environment)
// This manages agent data without importing server-side agent classes

import type { AgentType, AgentStatus } from '@/types/agent';

export interface ClientAgent {
    id: string;
    tenantId?: string;
    name: string;
    type: AgentType;
    status: AgentStatus;
    capabilities: string[];
    configuration: {
        maxConcurrentTasks: number;
        timeoutMinutes: number;
        retryPolicy: {
            maxRetries: number;
            backoffMs: number;
        };
    };
    metadata: {
        version: string;
        lastUpdated: Date;
        createdAt: Date;
        performanceMetrics: {
            tasksCompleted: number;
            averageExecutionTime: number;
            successRate: number;
        };
        projectId?: string;
        teamRole?: string;
    };
}

export interface ClientAgentStatistics {
    totalAgents: number;
    agentsByType: Record<AgentType, number>;
    agentsByTenant: Record<string, number>;
    activeProjects: number;
}

export class ClientAgentManager {
    private static instance: ClientAgentManager;
    private agents: Map<string, ClientAgent> = new Map();

    private constructor() { }

    static getInstance(): ClientAgentManager {
        if (!ClientAgentManager.instance) {
            ClientAgentManager.instance = new ClientAgentManager();
        }
        return ClientAgentManager.instance;
    }

    /**
     * Load agents from server API
     */
    async loadAgents(): Promise<ClientAgent[]> {
        try {
            console.log('🚀 ClientAgentManager: Fetching agents from /api/agents...');
            const response = await fetch('/api/agents');
            console.log('📡 ClientAgentManager: Response status:', response.status);
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('❌ ClientAgentManager: API error:', response.status, errorText);
                throw new Error(`Failed to fetch agents: ${response.status} ${errorText}`);
            }
            
            const data = await response.json();
            console.log('📊 ClientAgentManager: Raw response data:', data);
            
            // Handle multiple possible response formats
            let agentsArray: any[];
            if (Array.isArray(data)) {
                agentsArray = data;
                console.log('✅ ClientAgentManager: Data is array, using directly');
            } else if (data.agents && Array.isArray(data.agents)) {
                agentsArray = data.agents;
                console.log('✅ ClientAgentManager: Using data.agents array');
            } else {
                console.warn('⚠️ ClientAgentManager: Unexpected response format:', data);
                agentsArray = [];
            }
            
            console.log('📊 ClientAgentManager: Processing', agentsArray.length, 'agents');

            // Update local cache
            this.agents.clear();
            agentsArray.forEach((agent: any, index: number) => {
                console.log(`🔄 ClientAgentManager: Caching agent ${index + 1}:`, agent.name || agent.id);
                this.agents.set(agent.id, agent);
            });

            console.log('✅ ClientAgentManager: Successfully loaded', agentsArray.length, 'agents');
            return agentsArray;
        } catch (error) {
            console.error('❌ ClientAgentManager: Failed to load agents:', error);
            return [];
        }
    }

    /**
     * Create a new agent via API
     */
    async createAgent(type: AgentType, options: {
        tenantId: string;
        projectId?: string;
        teamRole?: string;
        name?: string;
        description?: string;
        capabilities?: string[];
    }): Promise<ClientAgent> {
        try {
            const response = await fetch('/api/agents/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ type, ...options }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to create agent');
            }

            const data = await response.json();
            const agent = data.agent;
            this.agents.set(agent.id, agent);
            return agent;
        } catch (error) {
            console.error('Failed to create agent:', error);
            throw error;
        }
    }

    /**
     * Update agent via API
     */
    async updateAgent(agentId: string, updates: Partial<ClientAgent>): Promise<ClientAgent> {
        try {
            const response = await fetch(`/api/agents/agent/${agentId}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(updates),
            });

            if (!response.ok) {
                throw new Error('Failed to update agent');
            }

            const agent = await response.json();
            this.agents.set(agent.id, agent);
            return agent;
        } catch (error) {
            console.error('Failed to update agent:', error);
            throw error;
        }
    }

    /**
     * Remove agent via API
     */
    async removeAgent(agentId: string): Promise<void> {
        try {
            const response = await fetch(`/api/agents/agent/${agentId}`, {
                method: 'DELETE',
            });

            if (!response.ok) {
                throw new Error('Failed to remove agent');
            }

            this.agents.delete(agentId);
        } catch (error) {
            console.error('Failed to remove agent:', error);
            throw error;
        }
    }

    /**
     * Get all agents from cache
     */
    getAllAgents(): ClientAgent[] {
        return Array.from(this.agents.values());
    }

    /**
     * Get agent by ID from cache
     */
    getAgent(agentId: string): ClientAgent | undefined {
        return this.agents.get(agentId);
    }

    /**
     * Get agents by type from cache
     */
    getAgentsByType(type: AgentType): ClientAgent[] {
        return Array.from(this.agents.values()).filter(agent => agent.type === type);
    }

    /**
     * Get agents by tenant from cache
     */
    getAgentsByTenant(tenantId: string): ClientAgent[] {
        return Array.from(this.agents.values()).filter(agent => agent.tenantId === tenantId);
    }

    /**
     * Get agents by project from cache
     */
    getAgentsByProject(projectId: string): ClientAgent[] {
        return Array.from(this.agents.values()).filter(agent => agent.metadata.projectId === projectId);
    }

    /**
     * Get statistics from cached data
     */
    getStatistics(): ClientAgentStatistics {
        const agents = this.getAllAgents();
        const agentsByType: Record<AgentType, number> = {
            'project-manager': 0,
            'frontend': 0,
            'backend': 0,
            'designer': 0,
            'research': 0,
            'social': 0,
            'qa': 0,
        };

        const agentsByTenant: Record<string, number> = {};
        const projectIds = new Set<string>();

        agents.forEach(agent => {
            agentsByType[agent.type]++;

            const tenantId = agent.tenantId;
            if (tenantId) {
                agentsByTenant[tenantId] = (agentsByTenant[tenantId] || 0) + 1;
            }

            if (agent.metadata.projectId) {
                projectIds.add(agent.metadata.projectId);
            }
        });

        return {
            totalAgents: agents.length,
            agentsByType,
            agentsByTenant,
            activeProjects: projectIds.size,
        };
    }

    /**
     * Update local agent data (for real-time updates)
     */
    updateLocalAgent(agentId: string, updates: Partial<ClientAgent>): void {
        const agent = this.agents.get(agentId);
        if (agent) {
            const updatedAgent = { ...agent, ...updates };
            this.agents.set(agentId, updatedAgent);
        }
    }

    /**
     * Add agent to local cache (for real-time updates)
     */
    addLocalAgent(agent: ClientAgent): void {
        this.agents.set(agent.id, agent);
    }
}

// Export a default instance for convenience
export const clientAgentManager = ClientAgentManager.getInstance();

'use client';

import { useState, useEffect } from 'react';

interface Agent {
  id: string;
  name: string;
  type: string;
  status: string;
  currentTask: string;
  progress: number;
  capabilities: string[];
  lastUpdate: string;
  metrics?: {
    tasksCompleted: number;
    tasksInProgress: number;
    successRate: number;
    averageTaskTime: number;
  };
}

export function FunctionalAgentCreator() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState<string | null>(null);
  const [assigningTask, setAssigningTask] = useState(false);
  
  // Form state
  const [agentName, setAgentName] = useState('');
  const [agentType, setAgentType] = useState('frontend');
  const [agentDescription, setAgentDescription] = useState('');
  const [agentPriority, setAgentPriority] = useState('medium');
  
  // Task form state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskPriority, setTaskPriority] = useState('medium');
  const [taskDuration, setTaskDuration] = useState('');

  const agentTypes = [
    { value: 'frontend', label: 'Frontend Developer', description: 'React, UI/UX, Performance' },
    { value: 'backend', label: 'Backend Engineer', description: 'APIs, Database, Security' },
    { value: 'security', label: 'Security Specialist', description: 'Auditing, Penetration Testing' },
    { value: 'qa', label: 'QA Engineer', description: 'Testing, Quality Assurance' },
    { value: 'devops', label: 'DevOps Engineer', description: 'CI/CD, Infrastructure' },
    { value: 'research', label: 'Research Analyst', description: 'Technology Research' }
  ];

  // Fetch agents on component mount
  useEffect(() => {
    fetchAgents();
    // Refresh agents every 10 seconds to show real-time updates
    const interval = setInterval(fetchAgents, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchAgents = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/agents');
      if (response.ok) {
        const data = await response.json();
        // Handle both possible response formats
        const agentsArray = Array.isArray(data) ? data : (data.agents || []);
        setAgents(Array.isArray(agentsArray) ? agentsArray : []);
      } else {
        throw new Error('Failed to fetch agents');
      }
    } catch (err) {
      console.error('Fetch agents error:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setAgents([]); // Ensure agents is always an array
    } finally {
      setLoading(false);
    }
  };

  const createAgent = async () => {
    if (!agentName.trim()) {
      setError('Agent name is required');
      return;
    }

    setCreating(true);
    setError(null);

    try {
      const response = await fetch('/api/agents/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: agentName,
          type: agentType,
          description: agentDescription,
          priority: agentPriority
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('✅ Agent created:', result.agent.name);
        
        // Reset form
        setAgentName('');
        setAgentDescription('');
        setShowCreateForm(false);
        
        // Refresh agents list
        await fetchAgents();
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create agent');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create agent');
    } finally {
      setCreating(false);
    }
  };

  const assignTask = async (agentId: string) => {
    if (!taskTitle.trim() || !taskDescription.trim()) {
      setError('Task title and description are required');
      return;
    }

    setAssigningTask(true);
    setError(null);

    try {
      const response = await fetch(`/api/agents/agent/${agentId}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: taskTitle,
          description: taskDescription,
          priority: taskPriority,
          estimatedDuration: taskDuration || 'Unknown'
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('✅ Task assigned:', result.task.title);
        
        // Reset task form
        setTaskTitle('');
        setTaskDescription('');
        setTaskDuration('');
        setShowTaskForm(null);
        
        // Refresh agents list to show updated status
        await fetchAgents();
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to assign task');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign task');
    } finally {
      setAssigningTask(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'working': return 'bg-blue-600';
      case 'ready': return 'bg-green-600';
      case 'initializing': return 'bg-yellow-600';
      case 'error': return 'bg-red-600';
      default: return 'bg-gray-600';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'working': return 'bg-blue-100 text-blue-800';
      case 'ready': return 'bg-green-100 text-green-800';
      case 'initializing': return 'bg-yellow-100 text-yellow-800';
      case 'error': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Agent Management</h2>
          <p className="text-gray-500 dark:text-gray-400">Create and manage your AI agents</p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={fetchAgents}
            disabled={loading}
            className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50"
          >
            {loading ? '⏳' : '🔄'} Refresh
          </button>
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            {showCreateForm ? '✖️ Cancel' : '➕ Create Agent'}
          </button>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="p-3 border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 rounded-lg">
          <div className="flex items-center space-x-2 text-red-800 dark:text-red-300">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* Create Agent Form */}
      {showCreateForm && (
        <div className="bg-white dark:bg-gray-900 p-6 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Create New Agent</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Agent Name *
              </label>
              <input
                type="text"
                value={agentName}
                onChange={(e) => setAgentName(e.target.value)}
                placeholder="e.g., Frontend Specialist Alex"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Agent Type *
              </label>
              <select
                value={agentType}
                onChange={(e) => setAgentType(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
              >
                {agentTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {agentTypes.find(t => t.value === agentType)?.description}
              </p>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Description (Optional)
              </label>
              <textarea
                value={agentDescription}
                onChange={(e) => setAgentDescription(e.target.value)}
                placeholder="Describe what this agent will focus on..."
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Priority
              </label>
              <select
                value={agentPriority}
                onChange={(e) => setAgentPriority(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
              >
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 mt-6">
            <button
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 text-sm border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              Cancel
            </button>
            <button
              onClick={createAgent}
              disabled={creating || !agentName.trim()}
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {creating ? 'Creating...' : 'Create Agent'}
            </button>
          </div>
        </div>
      )}

      {/* Agents List */}
      <div>
        <h3 className="text-lg font-semibold mb-4">
          Active Agents ({agents.length})
        </h3>
        
        {agents.length === 0 ? (
          <div className="text-center py-12 bg-white border rounded-lg">
            <div className="text-gray-400 text-4xl mb-2">🤖</div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-1">No agents yet</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-4">Create your first agent to get started</p>
            <button
              onClick={() => setShowCreateForm(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Create First Agent
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.isArray(agents) && agents.map((agent) => (
              <div key={agent.id} className="bg-white dark:bg-gray-900 p-6 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-lg text-gray-900 dark:text-white">{agent.name}</h4>
                  <span className={`px-2 py-1 text-xs rounded-full ${getStatusBadge(agent.status)}`}>
                    {agent.status}
                  </span>
                </div>
                
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Type:</span>
                    <span className="font-medium text-gray-900 dark:text-white">{agent.type}</span>
                  </div>
                  
                  <div className="text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Current Task:</span>
                    <p className="text-gray-900 dark:text-white mt-1">{agent.currentTask}</p>
                  </div>

                  {agent.status === 'working' || agent.status === 'initializing' ? (
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600 dark:text-gray-400">Progress:</span>
                        <span className="text-gray-900 dark:text-white">{agent.progress}%</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${getStatusColor(agent.status)}`}
                          style={{ width: `${agent.progress}%` }}
                        />
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>ID: {agent.id.substring(0, 12)}...</span>
                    <span>{new Date(agent.lastUpdate).toLocaleTimeString()}</span>
                  </div>
                  
                  {agent.metrics && (
                    <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
                      <div className="text-center">
                        <div className="font-medium text-gray-900 dark:text-white">{agent.metrics.tasksCompleted}</div>
                        <div className="text-gray-500 dark:text-gray-400">Completed</div>
                      </div>
                      <div className="text-center">
                        <div className="font-medium text-gray-900 dark:text-white">{Math.round(agent.metrics.successRate)}%</div>
                        <div className="text-gray-500 dark:text-gray-400">Success Rate</div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-3">
                  <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Capabilities:</div>
                  <div className="flex flex-wrap gap-1">
                    {agent.capabilities.slice(0, 3).map((capability, index) => (
                      <span key={index} className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded">
                        {capability}
                      </span>
                    ))}
                    {agent.capabilities.length > 3 && (
                      <span className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded">
                        +{agent.capabilities.length - 3} more
                      </span>
                    )}
                  </div>
                </div>

                {/* Task Assignment Section */}
                <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
                  {showTaskForm === agent.id ? (
                    <div className="space-y-3">
                      <h5 className="text-sm font-medium text-gray-900 dark:text-white">Assign New Task</h5>
                      
                      <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Task Title *
                        </label>
                        <input
                          type="text"
                          value={taskTitle}
                          onChange={(e) => setTaskTitle(e.target.value)}
                          placeholder="e.g., Optimize database queries"
                          className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Description *
                        </label>
                        <textarea
                          value={taskDescription}
                          onChange={(e) => setTaskDescription(e.target.value)}
                          placeholder="Describe what needs to be done..."
                          rows={2}
                          className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Priority
                          </label>
                          <select
                            value={taskPriority}
                            onChange={(e) => setTaskPriority(e.target.value)}
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400"
                          >
                            <option value="high">High</option>
                            <option value="medium">Medium</option>
                            <option value="low">Low</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Duration
                          </label>
                          <input
                            type="text"
                            value={taskDuration}
                            onChange={(e) => setTaskDuration(e.target.value)}
                            placeholder="e.g., 2-4 hours"
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:focus:ring-blue-400"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => {
                            setShowTaskForm(null);
                            setTaskTitle('');
                            setTaskDescription('');
                            setTaskDuration('');
                          }}
                          className="px-3 py-1 text-xs border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-50 dark:hover:bg-gray-800"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => assignTask(agent.id)}
                          disabled={assigningTask || !taskTitle.trim() || !taskDescription.trim()}
                          className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                        >
                          {assigningTask ? 'Assigning...' : 'Assign Task'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {agent.status === 'ready' ? 'Ready for tasks' : 'Currently busy'}
                      </div>
                      <button
                        onClick={() => setShowTaskForm(agent.id)}
                        disabled={agent.status === 'error'}
                        className="px-3 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 disabled:bg-gray-400"
                      >
                        📋 Assign Task
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default FunctionalAgentCreator;
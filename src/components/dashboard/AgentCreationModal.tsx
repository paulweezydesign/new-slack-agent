'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { AgentType } from '@/types/agent';

interface AgentCreationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAgentCreated: (agent: any) => void;
  tenantId: string;
  projectId?: string;
}

interface AgentFormData {
  name: string;
  type: AgentType;
  teamRole: string;
  workingDirectory: string;
  customConfig: {
    model: string;
    temperature: number;
    maxTokens: number;
    systemPrompt: string;
  };
}

const AGENT_TYPE_OPTIONS: { value: AgentType; label: string; description: string; icon: string }[] = [
  {
    value: 'project-manager',
    label: 'Project Manager',
    description: 'Manages project lifecycle, coordinates team activities, and ensures deliverables',
    icon: '📋'
  },
  {
    value: 'frontend',
    label: 'Frontend Developer',
    description: 'Builds user interfaces, handles client-side development, and ensures responsive design',
    icon: '🎨'
  },
  {
    value: 'backend',
    label: 'Backend Developer',
    description: 'Develops server-side logic, APIs, databases, and handles system architecture',
    icon: '⚙️'
  },
  {
    value: 'designer',
    label: 'UI/UX Designer',
    description: 'Creates user interface designs, prototypes, and visual assets',
    icon: '🎯'
  },
  {
    value: 'research',
    label: 'Research Analyst',
    description: 'Conducts market research, trend analysis, and competitive intelligence',
    icon: '🔍'
  },
  {
    value: 'social',
    label: 'Social Media Manager',
    description: 'Manages social media content, engagement, and marketing campaigns',
    icon: '📱'
  }
];

const MODEL_OPTIONS = [
  { value: 'gpt-4o', label: 'GPT-4 Optimized (Recommended)' },
  { value: 'gpt-4o-mini', label: 'GPT-4 Mini (Fast & Cost-effective)' },
  { value: 'gpt-4', label: 'GPT-4 (Legacy)' },
  { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo (Budget)' }
];

export function AgentCreationModal({
  isOpen,
  onClose,
  onAgentCreated,
  tenantId,
  projectId
}: AgentCreationModalProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<AgentFormData>({
    name: '',
    type: 'frontend',
    teamRole: '',
    workingDirectory: '',
    customConfig: {
      model: 'gpt-4o-mini',
      temperature: 0.7,
      maxTokens: 2000,
      systemPrompt: ''
    }
  });

  const selectedAgentType = AGENT_TYPE_OPTIONS.find(option => option.value === formData.type);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  const handleTypeChange = (type: AgentType) => {
    setFormData(prev => ({
      ...prev,
      type,
      name: '',
      teamRole: '',
      customConfig: {
        ...prev.customConfig,
        systemPrompt: ''
      }
    }));
  };

  const handleCreateAgent = async () => {
    if (!formData.name.trim()) {
      alert('Please enter an agent name');
      return;
    }

    setIsCreating(true);
    console.log('🚀 Creating agent with data:', {
      name: formData.name.trim(),
      type: formData.type,
      tenantId,
      projectId
    });
    
    try {
      // Create agent via API (bypassing AgentFactory for proper persistence)
      const response = await fetch('/api/agents/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          type: formData.type,
          description: `${formData.type} agent - ${formData.teamRole || 'General Purpose'}`,
          capabilities: getDefaultCapabilities(formData.type),
          tenantId,
          projectId,
          teamRole: formData.teamRole.trim() || undefined,
          workingDirectory: formData.workingDirectory.trim() || undefined,
          customConfig: {
            model: formData.customConfig.model,
            temperature: formData.customConfig.temperature,
            maxTokens: formData.customConfig.maxTokens,
            systemPrompt: formData.customConfig.systemPrompt.trim() || undefined
          }
        }),
      });
      
      console.log('📡 Agent creation response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create agent');
      }

      const data = await response.json();
      console.log('✅ Agent creation response data:', data);
      const agent = data.agent;
      
      if (!agent) {
        throw new Error('No agent data returned from server');
      }
      
      // Transform the agent to match the UI interface
      const uiAgent = {
        id: agent.id,
        name: agent.name,
        type: agent.type,
        status: agent.status,
        capabilities: agent.capabilities,
        configuration: {
          maxConcurrentTasks: 5,
          timeoutMinutes: 30,
          retryPolicy: {
            maxRetries: 3,
            backoffMs: 1000
          }
        },
        metadata: {
          version: agent.metadata?.version || '1.0.0',
          lastUpdated: new Date(agent.lastUpdate || Date.now()),
          createdAt: new Date(agent.createdAt || Date.now()),
          performanceMetrics: {
            tasksCompleted: agent.metrics?.tasksCompleted || 0,
            averageExecutionTime: agent.metrics?.averageTaskTime || 0,
            successRate: agent.metrics?.successRate || 100
          },
          projectId,
          teamRole: formData.teamRole.trim() || undefined
        }
      };

      console.log('🎉 Agent created successfully:', uiAgent.name);
      onAgentCreated(uiAgent);
      
      // Show success message
      alert(`Agent "${uiAgent.name}" created successfully!`);
      onClose();
      
      // Reset form
      setFormData({
        name: '',
        type: 'frontend',
        teamRole: '',
        workingDirectory: '',
        customConfig: {
          model: 'gpt-4o-mini',
          temperature: 0.7,
          maxTokens: 2000,
          systemPrompt: ''
        }
      });
      setCurrentStep(1);
    } catch (error) {
      console.error('❌ Failed to create agent:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      alert(`Failed to create agent: ${errorMessage}`);
    } finally {
      setIsCreating(false);
    }
  };

  const getDefaultCapabilities = (type: string): string[] => {
    const capabilityMap: Record<string, string[]> = {
      'frontend': [
        'React/Next.js development',
        'UI/UX design implementation',
        'Component testing',
        'Performance optimization',
        'Responsive design'
      ],
      'backend': [
        'API development',
        'Database design',
        'Authentication systems',
        'Performance optimization',
        'Security implementation'
      ],
      'designer': [
        'UI/UX design',
        'Prototype creation',
        'Visual design',
        'Design system creation',
        'User research'
      ],
      'research': [
        'Technology research',
        'Best practices analysis',
        'Innovation assessment',
        'Competitive analysis',
        'Strategic planning'
      ],
      'social': [
        'Social media management',
        'Content creation',
        'Community management',
        'Brand strategy',
        'Analytics and reporting'
      ],
      'project-manager': [
        'Project planning',
        'Team coordination',
        'Resource management',
        'Timeline management',
        'Risk assessment'
      ]
    };

    return capabilityMap[type] || ['General development tasks'];
  };

  const nextStep = () => {
    if (currentStep < 3) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  };

  if (!isOpen) return null;

  const modal = (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="agent-creation-title"
        className="my-auto flex max-h-[min(90vh,880px)] w-full max-w-2xl flex-col overflow-hidden rounded-lg bg-white shadow-xl dark:bg-gray-900"
      >
        {/* Header */}
        <div className="shrink-0 border-b border-gray-200 p-6 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h2 id="agent-creation-title" className="text-xl font-semibold text-gray-900 dark:text-white">
              Create New Agent
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          {/* Progress Steps */}
          <div className="flex items-center mt-4">
            {[1, 2, 3].map((step) => (
              <div key={step} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  currentStep >= step 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-300'
                }`}>
                  {step}
                </div>
                {step < 3 && (
                  <div className={`w-12 h-0.5 mx-2 ${
                    currentStep > step ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-600'
                  }`} />
                )}
              </div>
            ))}
          </div>
          
          <div className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            {currentStep === 1 && 'Select Agent Type'}
            {currentStep === 2 && 'Basic Configuration'}
            {currentStep === 3 && 'Advanced Settings'}
          </div>
        </div>

        {/* Content — scrolls; header + footer stay fixed in the card */}
        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          {/* Step 1: Agent Type Selection */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Choose Agent Type</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {AGENT_TYPE_OPTIONS.map((option) => (
                    <div
                      key={option.value}
                      className={`p-4 border rounded-lg cursor-pointer transition-all ${
                        formData.type === option.value
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 ring-2 ring-blue-200 dark:ring-blue-800'
                          : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                      onClick={() => handleTypeChange(option.value)}
                    >
                      <div className="flex items-start space-x-3">
                        <span className="text-2xl">{option.icon}</span>
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900 dark:text-white">{option.label}</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{option.description}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Basic Configuration */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Basic Configuration</h3>
                
                {/* Selected Agent Type Display */}
                <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <span className="text-2xl">{selectedAgentType?.icon}</span>
                    <div>
                      <h4 className="font-medium text-blue-900 dark:text-blue-300">{selectedAgentType?.label}</h4>
                      <p className="text-sm text-blue-700 dark:text-blue-400">{selectedAgentType?.description}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Agent Name *
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      placeholder={`Enter ${selectedAgentType?.label.toLowerCase()} name`}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Team Role
                    </label>
                    <input
                      type="text"
                      value={formData.teamRole}
                      onChange={(e) => setFormData(prev => ({ ...prev, teamRole: e.target.value }))}
                      placeholder="e.g., Senior Frontend Developer, Lead Designer"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Working Directory
                    </label>
                    <input
                      type="text"
                      value={formData.workingDirectory}
                      onChange={(e) => setFormData(prev => ({ ...prev, workingDirectory: e.target.value }))}
                      placeholder="/path/to/project/directory"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Advanced Settings */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Advanced Settings</h3>
                
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      AI Model
                    </label>
                    <select
                      value={formData.customConfig.model}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        customConfig: { ...prev.customConfig, model: e.target.value }
                      }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {MODEL_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Temperature
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="2"
                        step="0.1"
                        value={formData.customConfig.temperature}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          customConfig: { ...prev.customConfig, temperature: parseFloat(e.target.value) }
                        }))}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Controls creativity (0-2)</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Max Tokens
                      </label>
                      <input
                        type="number"
                        min="100"
                        max="8000"
                        step="100"
                        value={formData.customConfig.maxTokens}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          customConfig: { ...prev.customConfig, maxTokens: parseInt(e.target.value) }
                        }))}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Response length limit</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Custom System Prompt
                    </label>
                    <textarea
                      value={formData.customConfig.systemPrompt}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        customConfig: { ...prev.customConfig, systemPrompt: e.target.value }
                      }))}
                      placeholder="Enter custom instructions for this agent (optional)"
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Leave empty to use default system prompt</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 justify-between border-t border-gray-200 p-6 dark:border-gray-700">
          <div>
            {currentStep > 1 && (
              <button
                onClick={prevStep}
                className="px-4 py-2 text-gray-600 dark:text-gray-300 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Previous
              </button>
            )}
          </div>
          
          <div className="flex space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 dark:text-gray-300 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            
            {currentStep < 3 ? (
              <button
                onClick={nextStep}
                className="px-4 py-2 bg-blue-600 dark:bg-blue-700 text-white rounded-md hover:bg-blue-700 dark:hover:bg-blue-800 transition-colors"
              >
                Next
              </button>
            ) : (
              <button
                onClick={handleCreateAgent}
                disabled={isCreating || !formData.name.trim()}
                className="px-4 py-2 bg-blue-600 dark:bg-blue-700 text-white rounded-md hover:bg-blue-700 dark:hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isCreating ? 'Creating...' : 'Create Agent'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') {
    return null;
  }

  return createPortal(modal, document.body);
}
'use client';

import { useState } from 'react';
import { X, Send, Calendar, DollarSign, AlertCircle, User, FileText, Briefcase } from 'lucide-react';

export interface CommissionRequest {
  agentType: string;
  title: string;
  description: string;
  requirements: string[];
  deadline?: Date;
  priority: 'low' | 'medium' | 'high';
  estimatedBudget?: number;
  projectId?: string;
}

export interface CommissionWorkModalProps {
  onClose: () => void;
  onCommissionSubmitted: (request: CommissionRequest) => void;
  projectId?: string;
}

const agentTypes = [
  { 
    id: 'designer', 
    name: 'Designer', 
    description: 'UI/UX design, branding, visual assets',
    capabilities: ['Wireframes', 'Mockups', 'Brand identity', 'Icon design', 'User research']
  },
  { 
    id: 'frontenddeveloper', 
    name: 'Frontend Developer', 
    description: 'React, TypeScript, responsive web development',
    capabilities: ['React components', 'TypeScript', 'CSS/Tailwind', 'Testing', 'Performance optimization']
  },
  { 
    id: 'backenddeveloper', 
    name: 'Backend Developer', 
    description: 'APIs, databases, server-side logic',
    capabilities: ['REST APIs', 'Database design', 'Authentication', 'Server deployment', 'Security']
  },
  { 
    id: 'projectmanager', 
    name: 'Project Manager', 
    description: 'Planning, coordination, timeline management',
    capabilities: ['Project planning', 'Task breakdown', 'Timeline creation', 'Risk assessment', 'Communication']
  },
  { 
    id: 'research', 
    name: 'Research Agent', 
    description: 'Market research, competitive analysis, data gathering',
    capabilities: ['Market analysis', 'Competitor research', 'User surveys', 'Trend analysis', 'Data collection']
  },
  { 
    id: 'socialmedia', 
    name: 'Social Media Agent', 
    description: 'Content creation, social strategy, campaigns',
    capabilities: ['Content creation', 'Social strategy', 'Campaign planning', 'Analytics', 'Community management']
  },
  { 
    id: 'qa', 
    name: 'QA Agent', 
    description: 'Testing, quality assurance, bug detection',
    capabilities: ['Test planning', 'Bug detection', 'Performance testing', 'Security testing', 'User acceptance testing']
  }
];

const priorityLevels = [
  { id: 'low', name: 'Low', description: 'Can wait, flexible timeline', color: 'text-green-600' },
  { id: 'medium', name: 'Medium', description: 'Standard priority, reasonable timeline', color: 'text-yellow-600' },
  { id: 'high', name: 'High', description: 'Urgent, needs quick turnaround', color: 'text-red-600' }
];

export const CommissionWorkModal = ({ onClose, onCommissionSubmitted, projectId }: CommissionWorkModalProps) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<CommissionRequest>({
    agentType: '',
    title: '',
    description: '',
    requirements: [''],
    priority: 'medium',
    projectId
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateStep1 = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.agentType) {
      newErrors.agentType = 'Please select an agent type';
    }
    
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }
    
    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    const newErrors: Record<string, string> = {};
    
    const validRequirements = formData.requirements.filter(req => req.trim());
    if (validRequirements.length === 0) {
      newErrors.requirements = 'At least one requirement is needed';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (currentStep === 1 && validateStep1()) {
      setCurrentStep(2);
    } else if (currentStep === 2 && validateStep2()) {
      setCurrentStep(3);
    }
  };

  const handleBack = () => {
    setCurrentStep(prev => prev - 1);
    setErrors({});
  };

  const handleSubmit = async () => {
    if (!validateStep2()) return;

    setIsSubmitting(true);
    
    try {
      // Clean up requirements
      const cleanedData = {
        ...formData,
        requirements: formData.requirements.filter(req => req.trim())
      };

      const response = await fetch('/api/commission', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(cleanedData),
      });

      if (response.ok) {
        onCommissionSubmitted(cleanedData);
      } else {
        throw new Error('Failed to submit commission');
      }
    } catch (error) {
      console.error('Commission submission failed:', error);
      setErrors({ submit: 'Failed to submit commission. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const addRequirement = () => {
    setFormData(prev => ({
      ...prev,
      requirements: [...prev.requirements, '']
    }));
  };

  const updateRequirement = (index: number, value: string) => {
    setFormData(prev => ({
      ...prev,
      requirements: prev.requirements.map((req, i) => i === index ? value : req)
    }));
  };

  const removeRequirement = (index: number) => {
    setFormData(prev => ({
      ...prev,
      requirements: prev.requirements.filter((_, i) => i !== index)
    }));
  };

  const selectedAgent = agentTypes.find(agent => agent.id === formData.agentType);

  const renderStep1 = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
          Choose Agent & Basic Details
        </h3>
        
        {/* Agent Selection */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
            Select Agent Type
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {agentTypes.map((agent) => (
              <button
                key={agent.id}
                onClick={() => setFormData(prev => ({ ...prev, agentType: agent.id }))}
                className={`p-4 text-left rounded-lg border-2 transition-colors ${
                  formData.agentType === agent.id
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-medium text-gray-900 dark:text-white">{agent.name}</h4>
                  <User className="w-5 h-5 text-gray-400" />
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                  {agent.description}
                </p>
                <div className="flex flex-wrap gap-1">
                  {agent.capabilities.slice(0, 3).map((capability) => (
                    <span 
                      key={capability}
                      className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-xs text-gray-600 dark:text-gray-400 rounded"
                    >
                      {capability}
                    </span>
                  ))}
                  {agent.capabilities.length > 3 && (
                    <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-xs text-gray-600 dark:text-gray-400 rounded">
                      +{agent.capabilities.length - 3}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
          {errors.agentType && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.agentType}</p>
          )}
        </div>

        {/* Title */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Work Title
          </label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            placeholder="e.g., Create design brief for new client website"
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
          {errors.title && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.title}</p>
          )}
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Description
          </label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            placeholder="Describe what you need the agent to accomplish..."
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
          {errors.description && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.description}</p>
          )}
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
          Requirements & Specifications
        </h3>

        {/* Requirements */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
            Specific Requirements
          </label>
          <div className="space-y-2">
            {formData.requirements.map((requirement, index) => (
              <div key={index} className="flex gap-2">
                <input
                  type="text"
                  value={requirement}
                  onChange={(e) => updateRequirement(index, e.target.value)}
                  placeholder={`Requirement ${index + 1}`}
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                {formData.requirements.length > 1 && (
                  <button
                    onClick={() => removeRequirement(index)}
                    className="px-3 py-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
            <button
              onClick={addRequirement}
              className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
            >
              + Add another requirement
            </button>
          </div>
          {errors.requirements && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.requirements}</p>
          )}
        </div>

        {/* Priority */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
            Priority Level
          </label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {priorityLevels.map((level) => (
              <button
                key={level.id}
                onClick={() => setFormData(prev => ({ ...prev, priority: level.id as any }))}
                className={`p-3 text-left rounded-lg border-2 transition-colors ${
                  formData.priority === level.id
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                }`}
              >
                <h4 className={`font-medium ${level.color}`}>{level.name}</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {level.description}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Optional fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Deadline (optional)
            </label>
            <input
              type="datetime-local"
              value={formData.deadline ? formData.deadline.toISOString().slice(0, 16) : ''}
              onChange={(e) => setFormData(prev => ({ 
                ...prev, 
                deadline: e.target.value ? new Date(e.target.value) : undefined 
              }))}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Estimated Budget (optional)
            </label>
            <input
              type="number"
              value={formData.estimatedBudget || ''}
              onChange={(e) => setFormData(prev => ({ 
                ...prev, 
                estimatedBudget: e.target.value ? parseFloat(e.target.value) : undefined 
              }))}
              placeholder="0"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
        </div>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
          Review & Submit
        </h3>

        <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 space-y-4">
          <div>
            <h4 className="font-medium text-gray-900 dark:text-white mb-2">Work Details</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600 dark:text-gray-400">Agent:</span>
                <span className="ml-2 text-gray-900 dark:text-white">{selectedAgent?.name}</span>
              </div>
              <div>
                <span className="text-gray-600 dark:text-gray-400">Priority:</span>
                <span className="ml-2 text-gray-900 dark:text-white capitalize">{formData.priority}</span>
              </div>
              <div className="md:col-span-2">
                <span className="text-gray-600 dark:text-gray-400">Title:</span>
                <span className="ml-2 text-gray-900 dark:text-white">{formData.title}</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-medium text-gray-900 dark:text-white mb-2">Description</h4>
            <p className="text-sm text-gray-700 dark:text-gray-300">{formData.description}</p>
          </div>

          <div>
            <h4 className="font-medium text-gray-900 dark:text-white mb-2">Requirements</h4>
            <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-1">
              {formData.requirements.filter(req => req.trim()).map((req, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-gray-400 mt-0.5">•</span>
                  {req}
                </li>
              ))}
            </ul>
          </div>

          {(formData.deadline || formData.estimatedBudget) && (
            <div>
              <h4 className="font-medium text-gray-900 dark:text-white mb-2">Additional Details</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {formData.deadline && (
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Deadline:</span>
                    <span className="ml-2 text-gray-900 dark:text-white">
                      {formData.deadline.toLocaleString()}
                    </span>
                  </div>
                )}
                {formData.estimatedBudget && (
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Budget:</span>
                    <span className="ml-2 text-gray-900 dark:text-white">
                      ${formData.estimatedBudget}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {errors.submit && (
          <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
            <p className="text-sm text-red-600 dark:text-red-400">{errors.submit}</p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Commission Agent Work
            </h2>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Step {currentStep} of 3
            </p>
          </div>
          
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-red-500 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="px-6 py-4">
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div 
              className="bg-blue-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(currentStep / 3) * 100}%` }}
            />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-gray-200 dark:border-gray-700">
          <div>
            {currentStep > 1 && (
              <button
                onClick={handleBack}
                className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
              >
                Back
              </button>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              Cancel
            </button>
            
            {currentStep < 3 ? (
              <button
                onClick={handleNext}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Next
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Submit Commission
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
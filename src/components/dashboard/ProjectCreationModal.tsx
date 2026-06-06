// @ts-nocheck
'use client';

import { useState, useEffect } from 'react';
import { useDashboardStore } from '@/stores/dashboardStore';
import { WorkflowOrchestrator } from '@/lib/workflow/WorkflowOrchestrator';
import { PROJECT_TEMPLATES, getTemplateById } from '@/lib/templates/ProjectTemplates';
import { ProjectTemplateSelector } from './ProjectTemplateSelector';
import type { WorkflowTemplate } from '@/lib/workflow/types';

interface ProjectCreationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProjectCreated?: (project: any) => void;
}

interface ProjectFormData {
  name: string;
  description: string;
  templateId: string;
  clientName: string;
  clientEmail: string;
  deadline: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  budget: string;
  teamStructure: {
    projectManager: boolean;
    frontend: number;
    backend: number;
    designer: number;
    research: number;
    social: number;
  };
  customRequirements: string;
}

const INITIAL_FORM_DATA: ProjectFormData = {
  name: '',
  description: '',
  templateId: '',
  clientName: '',
  clientEmail: '',
  deadline: '',
  priority: 'medium',
  budget: '',
  teamStructure: {
    projectManager: true,
    frontend: 1,
    backend: 1,
    designer: 1,
    research: 0,
    social: 0,
  },
  customRequirements: '',
};

export function ProjectCreationModal({ isOpen, onClose, onProjectCreated }: ProjectCreationModalProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<ProjectFormData>(INITIAL_FORM_DATA);
  const [templates, setTemplates] = useState<WorkflowTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [orchestrator] = useState(() => new WorkflowOrchestrator());
  const addProject = useDashboardStore((state) => state.addProject);

  useEffect(() => {
    if (isOpen) {
      // Load workflow templates from the centralized library
      setTemplates(PROJECT_TEMPLATES);
    }
  }, [isOpen]);

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleTeamStructureChange = (role: string, value: number | boolean) => {
    setFormData(prev => ({
      ...prev,
      teamStructure: {
        ...prev.teamStructure,
        [role]: value,
      },
    }));
  };

  const handleNext = () => {
    if (currentStep < 4) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      const projectId = `proj-${Date.now()}`;
      const tenantId = 'demo-tenant'; // In a real app, this would come from user context
      
      // Create the project workflow
      const { workflow } = await orchestrator.createProjectWorkflow(projectId, tenantId, {
        name: formData.name,
        description: formData.description,
        template: formData.templateId,
        teamStructure: formData.teamStructure,
        customConfig: {
          priority: formData.priority,
          estimatedDuration: getEstimatedDuration(formData.templateId),
        },
      });

      // Enhance workflow with client information
      const enhancedWorkflow = {
        ...workflow,
        clientInfo: {
          name: formData.clientName,
          email: formData.clientEmail,
        },
        budget: formData.budget,
        customRequirements: formData.customRequirements,
        progress: 0,
      };

      // Add to store
      addProject(enhancedWorkflow);

      // Start the workflow
      await orchestrator.startProjectWorkflow(workflow.id);

      // Callback
      onProjectCreated?.(enhancedWorkflow);

      // Reset and close
      setFormData(INITIAL_FORM_DATA);
      setCurrentStep(1);
      onClose();
    } catch (error) {
      console.error('Failed to create project:', error);
      // In a real app, show error notification
    } finally {
      setIsLoading(false);
    }
  };

  const getEstimatedDuration = (templateId: string): string => {
    const template = getTemplateById(templateId);
    return template?.estimatedDuration || '2-4 weeks';
  };

  const getSelectedTemplate = () => {
    return getTemplateById(formData.templateId);
  };

  const getTotalTeamSize = () => {
    const { teamStructure } = formData;
    return (teamStructure.projectManager ? 1 : 0) +
           teamStructure.frontend +
           teamStructure.backend +
           teamStructure.designer +
           teamStructure.research +
           teamStructure.social;
  };

  const isStepValid = () => {
    switch (currentStep) {
      case 1:
        return formData.name.trim() !== '' && formData.description.trim() !== '';
      case 2:
        return formData.templateId !== '';
      case 3:
        return getTotalTeamSize() > 0;
      case 4:
        return formData.clientName.trim() !== '' && formData.clientEmail.trim() !== '';
      default:
        return false;
    }
  };

  if (!isOpen) return null;

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Project Information</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Project Name
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter project name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Project Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Describe the project goals and requirements"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Priority
                    </label>
                    <select
                      value={formData.priority}
                      onChange={(e) => handleInputChange('priority', e.target.value as any)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Budget (Optional)
                    </label>
                    <input
                      type="text"
                      value={formData.budget}
                      onChange={(e) => handleInputChange('budget', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="$10,000"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <ProjectTemplateSelector
            selectedTemplateId={formData.templateId}
            onTemplateSelect={(templateId) => handleInputChange('templateId', templateId)}
            showDetails={true}
          />
        );

      case 3:
        const selectedTemplate = getSelectedTemplate();
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Configure Team Structure</h3>
              {selectedTemplate && (
                <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <p className="text-sm text-blue-800 dark:text-blue-300">
                    <strong>{selectedTemplate.name}</strong> typically requires: {selectedTemplate.requiredAgentTypes.join(', ')}
                  </p>
                </div>
              )}
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 rounded-lg">
                  <div>
                    <label className="font-medium text-gray-900 dark:text-white">Project Manager</label>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Coordinates project execution and timeline</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.teamStructure.projectManager}
                    onChange={(e) => handleTeamStructureChange('projectManager', e.target.checked)}
                    className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                </div>

                {(['frontend', 'backend', 'designer', 'research', 'social'] as const).map((role) => (
                  <div key={role} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                    <div>
                      <label className="font-medium text-gray-900 dark:text-white capitalize">{role} Developers</label>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {role === 'frontend' && 'UI/UX implementation and client-side development'}
                        {role === 'backend' && 'Server-side logic, APIs, and database management'}
                        {role === 'designer' && 'Visual design, branding, and user experience'}
                        {role === 'research' && 'Market research, user analysis, and data insights'}
                        {role === 'social' && 'Social media, content creation, and marketing'}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => handleTeamStructureChange(role, Math.max(0, formData.teamStructure[role] - 1))}
                        className="w-8 h-8 rounded-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-700"
                      >
                        -
                      </button>
                      <span className="w-8 text-center font-medium">{formData.teamStructure[role]}</span>
                      <button
                        type="button"
                        onClick={() => handleTeamStructureChange(role, Math.min(5, formData.teamStructure[role] + 1))}
                        className="w-8 h-8 rounded-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-700"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}

                <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    <strong>Total Team Size:</strong> {getTotalTeamSize()} agents
                  </p>
                </div>
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Client Information & Final Details</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Client Name
                    </label>
                    <input
                      type="text"
                      value={formData.clientName}
                      onChange={(e) => handleInputChange('clientName', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Client or company name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Client Email
                    </label>
                    <input
                      type="email"
                      value={formData.clientEmail}
                      onChange={(e) => handleInputChange('clientEmail', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="client@example.com"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Deadline (Optional)
                  </label>
                  <input
                    type="date"
                    value={formData.deadline}
                    onChange={(e) => handleInputChange('deadline', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Custom Requirements (Optional)
                  </label>
                  <textarea
                    value={formData.customRequirements}
                    onChange={(e) => handleInputChange('customRequirements', e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Any special requirements or considerations"
                  />
                </div>

                {/* Project Summary */}
                <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <h4 className="font-medium text-gray-900 dark:text-white mb-3">Project Summary</h4>
                  <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                    <div><strong>Project:</strong> {formData.name}</div>
                    <div><strong>Template:</strong> {getSelectedTemplate()?.name}</div>
                    <div><strong>Team Size:</strong> {getTotalTeamSize()} agents</div>
                    <div><strong>Estimated Duration:</strong> {getEstimatedDuration(formData.templateId)}</div>
                    <div><strong>Priority:</strong> {formData.priority}</div>
                    {formData.budget && <div><strong>Budget:</strong> {formData.budget}</div>}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Create New Project</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Step {currentStep} of 4</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Progress Bar */}
        <div className="px-6 py-4 bg-gray-50 dark:bg-gray-800">
          <div className="flex items-center">
            {[1, 2, 3, 4].map((step) => (
              <div key={step} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  step <= currentStep
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-300'
                }`}>
                  {step}
                </div>
                {step < 4 && (
                  <div className={`flex-1 h-1 mx-2 ${
                    step < currentStep ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-600'
                  }`} />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400 mt-2">
            <span>Project Info</span>
            <span>Template</span>
            <span>Team Setup</span>
            <span>Client & Review</span>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {renderStep()}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
          <button
            onClick={handleBack}
            disabled={currentStep === 1}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Back
          </button>
          
          <div className="flex space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Cancel
            </button>
            {currentStep < 4 ? (
              <button
                onClick={handleNext}
                disabled={!isStepValid()}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 dark:bg-blue-700 rounded-md hover:bg-blue-700 dark:hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={!isStepValid() || isLoading}
                className="px-4 py-2 text-sm font-medium text-white bg-green-600 dark:bg-green-700 rounded-md hover:bg-green-700 dark:hover:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Creating Project...' : 'Create Project'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

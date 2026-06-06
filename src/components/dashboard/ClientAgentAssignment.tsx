// @ts-nocheck
'use client';

import { useState, useEffect } from 'react';
import { AgentFactory } from '@/lib/agents/AgentFactory';
import { getTemplateById } from '@/lib/templates/ProjectTemplates';
import type { BaseAgent } from '@/lib/agents/BaseAgent';
import type { WorkflowTemplate } from '@/lib/workflow/types';

interface ClientAgentAssignmentProps {
  projectId: string;
  templateId: string;
  teamStructure: {
    projectManager: boolean;
    frontend: number;
    backend: number;
    designer: number;
    research: number;
    social: number;
  };
  clientRequirements?: string;
  onAssignmentComplete?: (assignments: AgentAssignment[]) => void;
}

interface AgentAssignment {
  agentId: string;
  agentType: string;
  agentName: string;
  role: string;
  skills: string[];
  experience: number;
  availability: number;
  matchScore: number;
  reasoning: string;
}

interface ClientProfile {
  industry: string;
  projectSize: 'small' | 'medium' | 'large';
  urgency: 'low' | 'medium' | 'high';
  budget: 'budget' | 'standard' | 'premium';
  technicalComplexity: 'simple' | 'moderate' | 'complex';
  specialRequirements: string[];
}

const INDUSTRIES = [
  'Technology', 'Healthcare', 'Finance', 'Education', 'E-commerce', 
  'Manufacturing', 'Real Estate', 'Entertainment', 'Non-profit', 'Government'
];

const SPECIAL_REQUIREMENTS = [
  'HIPAA Compliance', 'GDPR Compliance', 'PCI DSS', 'SOX Compliance',
  'High Performance', 'Real-time Features', 'Mobile First', 'Accessibility',
  'Multi-language Support', 'Third-party Integrations', 'Legacy System Integration'
];

export function ClientAgentAssignment({ 
  projectId, 
  templateId, 
  teamStructure, 
  clientRequirements,
  onAssignmentComplete 
}: ClientAgentAssignmentProps) {
  const [template, setTemplate] = useState<WorkflowTemplate | null>(null);
  const [availableAgents, setAvailableAgents] = useState<BaseAgent[]>([]);
  const [clientProfile, setClientProfile] = useState<ClientProfile>({
    industry: 'Technology',
    projectSize: 'medium',
    urgency: 'medium',
    budget: 'standard',
    technicalComplexity: 'moderate',
    specialRequirements: [],
  });
  const [assignments, setAssignments] = useState<AgentAssignment[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [agentFactory] = useState(() => AgentFactory.getInstance());

  useEffect(() => {
    loadTemplateAndAgents();
  }, [templateId]);

  useEffect(() => {
    if (template && availableAgents.length > 0) {
      generateRecommendations();
    }
  }, [template, availableAgents, clientProfile, teamStructure]);

  const loadTemplateAndAgents = () => {
    // Load template
    const templateData = getTemplateById(templateId);
    setTemplate(templateData || null);

    // Load available agents
    const agents = agentFactory.getAllAgents();
    setAvailableAgents(agents);
  };

  const generateRecommendations = async () => {
    if (!template) return;

    setIsAnalyzing(true);
    
    try {
      const recommendations: AgentAssignment[] = [];
      
      // Generate assignments for each required role
      const requiredRoles = [
        ...(teamStructure.projectManager ? ['project-manager'] : []),
        ...Array(teamStructure.frontend).fill('frontend'),
        ...Array(teamStructure.backend).fill('backend'),
        ...Array(teamStructure.designer).fill('designer'),
        ...Array(teamStructure.research).fill('research'),
        ...Array(teamStructure.social).fill('social'),
      ];

      for (const role of requiredRoles) {
        const roleAgents = availableAgents.filter(agent => agent.type === role);
        const bestMatch = findBestAgentMatch(roleAgents, role);
        
        if (bestMatch) {
          recommendations.push(bestMatch);
        }
      }

      setAssignments(recommendations);
    } catch (error) {
      console.error('Failed to generate recommendations:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const findBestAgentMatch = (agents: BaseAgent[], role: string): AgentAssignment | null => {
    if (agents.length === 0) return null;

    const scored = agents.map(agent => {
      const score = calculateAgentScore(agent, role);
      return {
        agentId: agent.id,
        agentType: agent.type,
        agentName: agent.name || `${agent.type.charAt(0).toUpperCase() + agent.type.slice(1)} Agent`,
        role: role,
        skills: (agent.capabilities ?? []).map((c) => c.name),
        experience: getAgentExperience(agent),
        availability: getAgentAvailability(agent),
        matchScore: score,
        reasoning: generateMatchReasoning(agent, role, score),
      };
    });

    // Sort by score and return the best match
    scored.sort((a, b) => b.matchScore - a.matchScore);
    return scored[0];
  };

  const calculateAgentScore = (agent: BaseAgent, role: string): number => {
    let score = 0;

    // Base score for agent type match
    if (agent.type === role) score += 40;

    // Experience bonus
    const experience = getAgentExperience(agent);
    score += Math.min(experience * 2, 20);

    // Availability bonus
    const availability = getAgentAvailability(agent);
    score += availability * 0.2;

    // Industry specialization bonus
    if (hasIndustryExperience(agent, clientProfile.industry)) {
      score += 15;
    }

    // Technical complexity match
    const complexityBonus = getComplexityBonus(agent, clientProfile.technicalComplexity);
    score += complexityBonus;

    // Special requirements match
    const requirementsBonus = getRequirementsBonus(agent, clientProfile.specialRequirements);
    score += requirementsBonus;

    // Project size bonus
    const sizeBonus = getProjectSizeBonus(agent, clientProfile.projectSize);
    score += sizeBonus;

    return Math.min(score, 100);
  };

  const getAgentExperience = (agent: BaseAgent): number => {
    // Mock experience calculation based on agent ID or other factors
    const hash = agent.id.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
    return (hash % 8) + 2; // 2-10 years experience
  };

  const getAgentAvailability = (agent: BaseAgent): number => {
    // Mock availability (0-100%)
    if (agent.status === 'active') return 100;
    if (agent.status === 'busy') return 30;
    return 0;
  };

  const hasIndustryExperience = (agent: BaseAgent, industry: string): boolean => {
    // Mock industry experience check
    const industryMap: Record<string, string[]> = {
      'Technology': ['frontend', 'backend'],
      'Healthcare': ['backend', 'research'],
      'Finance': ['backend', 'research'],
      'E-commerce': ['frontend', 'designer', 'social'],
      'Education': ['designer', 'research'],
    };
    
    return industryMap[industry]?.includes(agent.type) || false;
  };

  const getComplexityBonus = (agent: BaseAgent, complexity: string): number => {
    const complexityMap: Record<string, Record<string, number>> = {
      'simple': { 'frontend': 5, 'backend': 3, 'designer': 5 },
      'moderate': { 'frontend': 8, 'backend': 8, 'designer': 6, 'research': 5 },
      'complex': { 'backend': 12, 'research': 10, 'frontend': 6 },
    };
    
    return complexityMap[complexity]?.[agent.type] || 0;
  };

  const getRequirementsBonus = (agent: BaseAgent, requirements: string[]): number => {
    let bonus = 0;
    requirements.forEach(req => {
      const reqMap: Record<string, string[]> = {
        'HIPAA Compliance': ['backend'],
        'GDPR Compliance': ['backend'],
        'High Performance': ['backend', 'frontend'],
        'Real-time Features': ['backend'],
        'Mobile First': ['frontend', 'designer'],
        'Accessibility': ['frontend', 'designer'],
        'Multi-language Support': ['frontend'],
      };
      
      if (reqMap[req]?.includes(agent.type)) {
        bonus += 5;
      }
    });
    
    return Math.min(bonus, 15);
  };

  const getProjectSizeBonus = (agent: BaseAgent, size: string): number => {
    const sizeMap: Record<string, Record<string, number>> = {
      'small': { 'project-manager': 3, 'frontend': 2, 'backend': 2 },
      'medium': { 'project-manager': 5, 'frontend': 4, 'backend': 4, 'designer': 3 },
      'large': { 'project-manager': 8, 'research': 6, 'backend': 5 },
    };
    
    return sizeMap[size]?.[agent.type] || 0;
  };

  const generateMatchReasoning = (agent: BaseAgent, role: string, score: number): string => {
    const reasons = [];
    
    if (score >= 80) {
      reasons.push("Excellent match for project requirements");
    } else if (score >= 60) {
      reasons.push("Good fit with relevant experience");
    } else {
      reasons.push("Available but may need support");
    }

    if (hasIndustryExperience(agent, clientProfile.industry)) {
      reasons.push(`${clientProfile.industry} industry experience`);
    }

    if (getAgentAvailability(agent) === 100) {
      reasons.push("Fully available");
    }

    const experience = getAgentExperience(agent);
    if (experience >= 7) {
      reasons.push("Senior-level experience");
    } else if (experience >= 4) {
      reasons.push("Mid-level experience");
    }

    return reasons.join(" • ");
  };

  const handleProfileChange = (field: keyof ClientProfile, value: any) => {
    setClientProfile(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleRequirementToggle = (requirement: string) => {
    setClientProfile(prev => ({
      ...prev,
      specialRequirements: prev.specialRequirements.includes(requirement)
        ? prev.specialRequirements.filter(r => r !== requirement)
        : [...prev.specialRequirements, requirement],
    }));
  };

  const handleAssignmentConfirm = () => {
    onAssignmentComplete?.(assignments);
  };

  const getMatchScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-100';
    if (score >= 60) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const getExperienceLevel = (years: number) => {
    if (years >= 7) return 'Senior';
    if (years >= 4) return 'Mid-level';
    return 'Junior';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Smart Agent Assignment</h3>
          <p className="text-sm text-gray-600">
            AI-powered matching based on client requirements and agent capabilities
          </p>
        </div>
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="text-sm text-blue-600 hover:text-blue-700"
        >
          {showAdvanced ? 'Hide' : 'Show'} Advanced Options
        </button>
      </div>

      {/* Client Profile Configuration */}
      {showAdvanced && (
        <div className="bg-gray-50 rounded-lg p-4 space-y-4">
          <h4 className="font-medium text-gray-900">Client Profile</h4>
          
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Industry</label>
              <select
                value={clientProfile.industry}
                onChange={(e) => handleProfileChange('industry', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {INDUSTRIES.map(industry => (
                  <option key={industry} value={industry}>{industry}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Project Size</label>
              <select
                value={clientProfile.projectSize}
                onChange={(e) => handleProfileChange('projectSize', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="small">Small</option>
                <option value="medium">Medium</option>
                <option value="large">Large</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Urgency</label>
              <select
                value={clientProfile.urgency}
                onChange={(e) => handleProfileChange('urgency', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Budget Tier</label>
              <select
                value={clientProfile.budget}
                onChange={(e) => handleProfileChange('budget', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="budget">Budget</option>
                <option value="standard">Standard</option>
                <option value="premium">Premium</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Technical Complexity</label>
              <select
                value={clientProfile.technicalComplexity}
                onChange={(e) => handleProfileChange('technicalComplexity', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="simple">Simple</option>
                <option value="moderate">Moderate</option>
                <option value="complex">Complex</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Special Requirements</label>
            <div className="flex flex-wrap gap-2">
              {SPECIAL_REQUIREMENTS.map(req => (
                <button
                  key={req}
                  onClick={() => handleRequirementToggle(req)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border ${
                    clientProfile.specialRequirements.includes(req)
                      ? 'bg-blue-100 text-blue-800 border-blue-300'
                      : 'bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200'
                  }`}
                >
                  {req}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Agent Assignments */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-medium text-gray-900">Recommended Agent Assignments</h4>
          {isAnalyzing && (
            <div className="text-sm text-gray-500">Analyzing best matches...</div>
          )}
        </div>

        {assignments.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <svg className="mx-auto h-8 w-8 text-gray-400 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
            </svg>
            No agent assignments available yet
          </div>
        ) : (
          <div className="space-y-3">
            {assignments.map((assignment, index) => (
              <div key={`${assignment.agentId}-${index}`} className="bg-white border border-gray-200 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h5 className="font-medium text-gray-900">{assignment.agentName}</h5>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {assignment.role}
                      </span>
                      <span className="text-sm text-gray-500">
                        {getExperienceLevel(assignment.experience)} • {assignment.experience} years
                      </span>
                    </div>
                    
                    <p className="text-sm text-gray-600 mb-2">{assignment.reasoning}</p>
                    
                    {assignment.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {assignment.skills.slice(0, 3).map((skill, i) => (
                          <span key={i} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                            {skill}
                          </span>
                        ))}
                        {assignment.skills.length > 3 && (
                          <span className="text-xs text-gray-500">+{assignment.skills.length - 3} more</span>
                        )}
                      </div>
                    )}
                  </div>
                  
                  <div className="text-right ml-4">
                    <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getMatchScoreColor(assignment.matchScore)}`}>
                      {assignment.matchScore}% match
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {assignment.availability}% available
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Actions */}
      {assignments.length > 0 && (
        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
          <div className="text-sm text-gray-600">
            {assignments.length} agents assigned • Average match: {Math.round(assignments.reduce((sum, a) => sum + a.matchScore, 0) / assignments.length)}%
          </div>
          <div className="flex space-x-3">
            <button
              onClick={generateRecommendations}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Regenerate
            </button>
            <button
              onClick={handleAssignmentConfirm}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
            >
              Confirm Assignments
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Workflow Methodology Templates
 * 
 * Different project management methodologies with their specific
 * phase structures, automation rules, and best practices
 */

import type { 
  WorkflowTemplate, 
  WorkflowPhaseDefinition, 
  TaskTemplate,
  WorkflowAutomationRule 
} from './types';

// Agile/Scrum Methodology
export const AGILE_METHODOLOGY: WorkflowTemplate = {
  id: 'agile-scrum',
  name: 'Agile Scrum Development',
  description: 'Iterative development with 2-week sprints, daily standups, and continuous delivery',
  category: 'agile',
  complexity: 3,
  estimatedDuration: '8-16 weeks',
  requiredAgentTypes: ['project-manager', 'frontend', 'backend', 'designer'],
  phases: [
    {
      phase: 'research-discovery',
      name: 'Product Discovery',
      description: 'Define product vision, create user stories, and establish sprint backlog',
      requiredAgentTypes: ['project-manager', 'research', 'designer'],
      estimatedDuration: '1 week',
      deliverables: [
        'Product Vision Document',
        'User Story Backlog',
        'Sprint Planning',
        'Definition of Done'
      ],
      successCriteria: [
        'Product backlog prioritized',
        'Sprint 1 planned',
        'Team capacity defined'
      ],
      qualityGates: [
        'Stakeholder approval on product vision',
        'User stories meet INVEST criteria'
      ]
    },
    {
      phase: 'design',
      name: 'Sprint Design',
      description: 'Create wireframes, prototypes, and user experience designs for current sprint',
      requiredAgentTypes: ['designer', 'frontend'],
      estimatedDuration: '1-2 weeks per sprint',
      deliverables: [
        'Sprint wireframes',
        'Interactive prototypes',
        'Design system components',
        'User acceptance criteria'
      ],
      successCriteria: [
        'Designs approved by product owner',
        'Technical feasibility confirmed'
      ],
      qualityGates: [
        'Design review passed',
        'Accessibility standards met'
      ]
    },
    {
      phase: 'development',
      name: 'Sprint Development',
      description: 'Develop features in 2-week sprints with daily standups and continuous integration',
      requiredAgentTypes: ['frontend', 'backend', 'project-manager'],
      estimatedDuration: '2-week sprints',
      deliverables: [
        'Working software increment',
        'Automated tests',
        'Sprint demo',
        'Sprint retrospective'
      ],
      successCriteria: [
        'Sprint goals achieved',
        'All tests passing',
        'Code reviewed and approved'
      ],
      qualityGates: [
        'Code quality metrics met',
        'Security scan passed',
        'Performance benchmarks achieved'
      ]
    },
    {
      phase: 'integration-testing',
      name: 'Sprint Review & Integration',
      description: 'Sprint review, testing, and integration with continuous feedback',
      requiredAgentTypes: ['frontend', 'backend', 'project-manager'],
      estimatedDuration: '2-3 days per sprint',
      deliverables: [
        'Sprint review demo',
        'Integration test results',
        'Stakeholder feedback',
        'Next sprint planning'
      ],
      successCriteria: [
        'Sprint demo successful',
        'Stakeholder feedback collected',
        'Next sprint planned'
      ],
      qualityGates: [
        'Integration tests passed',
        'User acceptance criteria met'
      ]
    },
    {
      phase: 'launch',
      name: 'Release & Retrospective',
      description: 'Deploy to production, monitor, and conduct retrospective',
      requiredAgentTypes: ['backend', 'project-manager'],
      estimatedDuration: '1 week',
      deliverables: [
        'Production deployment',
        'Monitoring setup',
        'Sprint retrospective',
        'Release notes'
      ],
      successCriteria: [
        'Successful deployment',
        'Monitoring active',
        'Retrospective completed'
      ],
      qualityGates: [
        'Production health checks passed',
        'Performance metrics within SLA'
      ]
    }
  ],
  defaultTaskTemplates: [
    {
      title: 'Create User Story',
      description: 'Define user story with acceptance criteria',
      phase: 'research-discovery',
      agentType: 'project-manager',
      priority: 'high',
      estimatedHours: 2,
      dependencies: [],
      template: true
    },
    {
      title: 'Sprint Planning',
      description: 'Plan sprint backlog and estimate effort',
      phase: 'research-discovery',
      agentType: 'project-manager',
      priority: 'high',
      estimatedHours: 4,
      dependencies: ['create-user-story'],
      template: true
    },
    {
      title: 'Design Sprint Stories',
      description: 'Create wireframes and prototypes for sprint stories',
      phase: 'design',
      agentType: 'designer',
      priority: 'high',
      estimatedHours: 16,
      dependencies: ['sprint-planning'],
      template: true
    },
    {
      title: 'Develop Feature',
      description: 'Implement feature according to user story',
      phase: 'development',
      agentType: 'frontend',
      priority: 'high',
      estimatedHours: 20,
      dependencies: ['design-sprint-stories'],
      template: true
    },
    {
      title: 'Sprint Demo',
      description: 'Demonstrate completed features to stakeholders',
      phase: 'integration-testing',
      agentType: 'project-manager',
      priority: 'medium',
      estimatedHours: 2,
      dependencies: ['develop-feature'],
      template: true
    }
  ]
};

// Waterfall Methodology
export const WATERFALL_METHODOLOGY: WorkflowTemplate = {
  id: 'waterfall',
  name: 'Waterfall Development',
  description: 'Sequential development phases with detailed documentation and formal reviews',
  category: 'traditional',
  complexity: 2,
  estimatedDuration: '12-24 weeks',
  requiredAgentTypes: ['project-manager', 'research', 'designer', 'frontend', 'backend'],
  phases: [
    {
      phase: 'research-discovery',
      name: 'Requirements Analysis',
      description: 'Comprehensive requirements gathering and system analysis',
      requiredAgentTypes: ['project-manager', 'research'],
      estimatedDuration: '3-4 weeks',
      deliverables: [
        'Business Requirements Document',
        'Functional Requirements Specification',
        'System Architecture Document',
        'Project Plan'
      ],
      successCriteria: [
        'All requirements documented',
        'Stakeholder sign-off obtained',
        'Technical architecture approved'
      ],
      qualityGates: [
        'Requirements review board approval',
        'Technical feasibility confirmed'
      ]
    },
    {
      phase: 'design',
      name: 'System Design',
      description: 'Detailed system design, UI/UX design, and technical specifications',
      requiredAgentTypes: ['designer', 'backend'],
      estimatedDuration: '4-6 weeks',
      deliverables: [
        'System Design Document',
        'Database Design',
        'UI/UX Design Specifications',
        'API Specifications'
      ],
      successCriteria: [
        'Design review completed',
        'All interfaces defined',
        'Technical specifications approved'
      ],
      qualityGates: [
        'Design review board approval',
        'Security review passed'
      ]
    },
    {
      phase: 'development',
      name: 'Implementation',
      description: 'Code development following design specifications',
      requiredAgentTypes: ['frontend', 'backend'],
      estimatedDuration: '8-12 weeks',
      deliverables: [
        'Source Code',
        'Unit Tests',
        'Code Documentation',
        'Build Scripts'
      ],
      successCriteria: [
        'All features implemented',
        'Code review completed',
        'Unit tests passing'
      ],
      qualityGates: [
        'Code quality standards met',
        'Security scan passed',
        'Performance requirements met'
      ]
    },
    {
      phase: 'integration-testing',
      name: 'Testing & Integration',
      description: 'System testing, integration testing, and user acceptance testing',
      requiredAgentTypes: ['frontend', 'backend', 'project-manager'],
      estimatedDuration: '3-4 weeks',
      deliverables: [
        'Test Plans',
        'Test Results',
        'Bug Reports',
        'User Acceptance Test Results'
      ],
      successCriteria: [
        'All tests executed',
        'Critical bugs resolved',
        'User acceptance criteria met'
      ],
      qualityGates: [
        'Test completion criteria met',
        'No critical or high-priority bugs remaining'
      ]
    },
    {
      phase: 'launch',
      name: 'Deployment & Maintenance',
      description: 'Production deployment and post-launch support',
      requiredAgentTypes: ['backend', 'project-manager'],
      estimatedDuration: '2-3 weeks',
      deliverables: [
        'Deployment Guide',
        'User Manual',
        'Training Materials',
        'Maintenance Plan'
      ],
      successCriteria: [
        'Successful production deployment',
        'User training completed',
        'Support processes established'
      ],
      qualityGates: [
        'Production acceptance criteria met',
        'Disaster recovery tested'
      ]
    }
  ],
  defaultTaskTemplates: [
    {
      title: 'Requirements Gathering',
      description: 'Collect and document business requirements',
      phase: 'research-discovery',
      agentType: 'research',
      priority: 'high',
      estimatedHours: 40,
      dependencies: [],
      template: true
    },
    {
      title: 'System Architecture',
      description: 'Design overall system architecture',
      phase: 'design',
      agentType: 'backend',
      priority: 'high',
      estimatedHours: 32,
      dependencies: ['requirements-gathering'],
      template: true
    },
    {
      title: 'Database Design',
      description: 'Design database schema and relationships',
      phase: 'design',
      agentType: 'backend',
      priority: 'high',
      estimatedHours: 24,
      dependencies: ['system-architecture'],
      template: true
    },
    {
      title: 'Backend Implementation',
      description: 'Implement backend services and APIs',
      phase: 'development',
      agentType: 'backend',
      priority: 'high',
      estimatedHours: 120,
      dependencies: ['database-design'],
      template: true
    },
    {
      title: 'Frontend Implementation',
      description: 'Implement user interface and frontend logic',
      phase: 'development',
      agentType: 'frontend',
      priority: 'high',
      estimatedHours: 100,
      dependencies: ['backend-implementation'],
      template: true
    }
  ]
};

// DevOps Methodology
export const DEVOPS_METHODOLOGY: WorkflowTemplate = {
  id: 'devops-cicd',
  name: 'DevOps CI/CD Pipeline',
  description: 'Continuous integration and deployment with infrastructure as code',
  category: 'devops',
  complexity: 4,
  estimatedDuration: '6-12 weeks',
  requiredAgentTypes: ['backend', 'frontend', 'project-manager'],
  phases: [
    {
      phase: 'research-discovery',
      name: 'Infrastructure Planning',
      description: 'Plan infrastructure, CI/CD pipeline, and deployment strategy',
      requiredAgentTypes: ['backend', 'project-manager'],
      estimatedDuration: '1-2 weeks',
      deliverables: [
        'Infrastructure Architecture',
        'CI/CD Pipeline Design',
        'Deployment Strategy',
        'Monitoring Plan'
      ],
      successCriteria: [
        'Infrastructure planned',
        'Pipeline design approved',
        'Security considerations addressed'
      ],
      qualityGates: [
        'Security review passed',
        'Cost optimization reviewed'
      ]
    },
    {
      phase: 'design',
      name: 'Pipeline Design',
      description: 'Design CI/CD pipelines, infrastructure as code, and monitoring',
      requiredAgentTypes: ['backend'],
      estimatedDuration: '2-3 weeks',
      deliverables: [
        'CI/CD Pipeline Scripts',
        'Infrastructure as Code',
        'Docker Configurations',
        'Monitoring Configurations'
      ],
      successCriteria: [
        'Pipeline scripts created',
        'Infrastructure code written',
        'Monitoring configured'
      ],
      qualityGates: [
        'Pipeline security review',
        'Infrastructure code review'
      ]
    },
    {
      phase: 'development',
      name: 'Implementation & Automation',
      description: 'Implement features with automated testing and deployment',
      requiredAgentTypes: ['frontend', 'backend'],
      estimatedDuration: '4-6 weeks',
      deliverables: [
        'Application Code',
        'Automated Tests',
        'Deployment Scripts',
        'Documentation'
      ],
      successCriteria: [
        'Features implemented',
        'Tests automated',
        'Pipeline working'
      ],
      qualityGates: [
        'Code quality gates passed',
        'Security scans passed',
        'Performance tests passed'
      ]
    },
    {
      phase: 'integration-testing',
      name: 'Pipeline Testing',
      description: 'Test CI/CD pipeline, infrastructure, and end-to-end workflows',
      requiredAgentTypes: ['backend', 'frontend'],
      estimatedDuration: '1-2 weeks',
      deliverables: [
        'Pipeline Test Results',
        'Infrastructure Tests',
        'End-to-End Test Results',
        'Performance Benchmarks'
      ],
      successCriteria: [
        'Pipeline tests passed',
        'Infrastructure validated',
        'Performance benchmarks met'
      ],
      qualityGates: [
        'All pipeline stages tested',
        'Rollback procedures verified'
      ]
    },
    {
      phase: 'launch',
      name: 'Production Deployment',
      description: 'Deploy to production with monitoring and continuous delivery',
      requiredAgentTypes: ['backend', 'project-manager'],
      estimatedDuration: '1 week',
      deliverables: [
        'Production Deployment',
        'Monitoring Dashboard',
        'Incident Response Plan',
        'Continuous Delivery Setup'
      ],
      successCriteria: [
        'Production deployment successful',
        'Monitoring active',
        'Continuous delivery operational'
      ],
      qualityGates: [
        'Production health checks passed',
        'Incident response tested'
      ]
    }
  ],
  defaultTaskTemplates: [
    {
      title: 'Setup CI/CD Pipeline',
      description: 'Configure automated build and deployment pipeline',
      phase: 'design',
      agentType: 'backend',
      priority: 'high',
      estimatedHours: 24,
      dependencies: [],
      template: true
    },
    {
      title: 'Infrastructure as Code',
      description: 'Create infrastructure deployment scripts',
      phase: 'design',
      agentType: 'backend',
      priority: 'high',
      estimatedHours: 32,
      dependencies: ['setup-cicd-pipeline'],
      template: true
    },
    {
      title: 'Automated Testing',
      description: 'Implement comprehensive automated test suite',
      phase: 'development',
      agentType: 'backend',
      priority: 'high',
      estimatedHours: 40,
      dependencies: ['infrastructure-as-code'],
      template: true
    },
    {
      title: 'Container Configuration',
      description: 'Setup Docker containers and orchestration',
      phase: 'development',
      agentType: 'backend',
      priority: 'medium',
      estimatedHours: 16,
      dependencies: ['automated-testing'],
      template: true
    },
    {
      title: 'Production Monitoring',
      description: 'Setup production monitoring and alerting',
      phase: 'launch',
      agentType: 'backend',
      priority: 'high',
      estimatedHours: 20,
      dependencies: ['container-configuration'],
      template: true
    }
  ]
};

// Export all methodologies
export const WORKFLOW_METHODOLOGIES = {
  'agile-scrum': AGILE_METHODOLOGY,
  'waterfall': WATERFALL_METHODOLOGY,
  'devops-cicd': DEVOPS_METHODOLOGY
};

// Get methodology by ID
export function getMethodologyById(id: string): WorkflowTemplate | undefined {
  return WORKFLOW_METHODOLOGIES[id as keyof typeof WORKFLOW_METHODOLOGIES];
}

// Get all methodologies
export function getAllMethodologies(): WorkflowTemplate[] {
  return Object.values(WORKFLOW_METHODOLOGIES);
}
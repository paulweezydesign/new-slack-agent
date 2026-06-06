// @ts-nocheck
/**
 * Enhanced Project Templates
 * 
 * Comprehensive project templates with detailed phase definitions,
 * task templates, and team configurations
 */

import type { 
  WorkflowTemplate, 
  WorkflowPhaseDefinition, 
  TaskTemplate, 
  WorkflowPhase 
} from '../workflow/types';

// Default phase definitions that can be used across templates
export const DEFAULT_PHASES: WorkflowPhaseDefinition[] = [
  {
    phase: 'research-discovery',
    name: 'Research & Discovery',
    description: 'Gather requirements, analyze market, define scope and objectives',
    requiredAgentTypes: ['project-manager', 'research'],
    estimatedDuration: '1-2 weeks',
    deliverables: [
      'Project Requirements Document',
      'Market Research Report',
      'Technical Feasibility Study',
      'Project Scope & Timeline',
    ],
    successCriteria: [
      'Complete requirements gathering',
      'Stakeholder alignment achieved',
      'Technical architecture defined',
      'Project roadmap approved',
    ],
    dependencies: [],
  },
  {
    phase: 'design',
    name: 'Design & Planning',
    description: 'Create wireframes, prototypes, and detailed technical specifications',
    requiredAgentTypes: ['designer', 'project-manager'],
    estimatedDuration: '1-3 weeks',
    deliverables: [
      'UI/UX Wireframes',
      'Interactive Prototypes',
      'Design System & Style Guide',
      'Technical Specifications',
      'Database Schema',
    ],
    successCriteria: [
      'Design approval from stakeholders',
      'Technical architecture finalized',
      'Development tasks clearly defined',
      'Resource allocation confirmed',
    ],
    dependencies: ['research-discovery'],
  },
  {
    phase: 'development',
    name: 'Development & Implementation',
    description: 'Build the core functionality and integrate all components',
    requiredAgentTypes: ['frontend', 'backend', 'project-manager'],
    estimatedDuration: '3-8 weeks',
    deliverables: [
      'Core Application Features',
      'API Endpoints & Documentation',
      'Database Implementation',
      'Frontend User Interface',
      'Integration Components',
    ],
    successCriteria: [
      'All features developed according to specs',
      'Code quality standards met',
      'Unit tests passing',
      'API endpoints functional',
    ],
    dependencies: ['design'],
  },
  {
    phase: 'integration-testing',
    name: 'Integration & Testing',
    description: 'Comprehensive testing, bug fixes, and performance optimization',
    requiredAgentTypes: ['frontend', 'backend', 'project-manager'],
    estimatedDuration: '1-2 weeks',
    deliverables: [
      'Comprehensive Test Suite',
      'Bug Fixes & Optimizations',
      'Performance Tuning',
      'Security Audit',
      'Documentation Updates',
    ],
    successCriteria: [
      'All tests passing',
      'Performance benchmarks met',
      'Security vulnerabilities addressed',
      'User acceptance testing completed',
    ],
    dependencies: ['development'],
  },
  {
    phase: 'launch',
    name: 'Launch & Deployment',
    description: 'Deploy to production, monitor, and provide initial support',
    requiredAgentTypes: ['project-manager', 'backend'],
    estimatedDuration: '1 week',
    deliverables: [
      'Production Deployment',
      'Monitoring & Analytics Setup',
      'User Training Materials',
      'Support Documentation',
      'Project Handover',
    ],
    successCriteria: [
      'Successful production deployment',
      'Monitoring systems active',
      'User training completed',
      'Support processes established',
    ],
    dependencies: ['integration-testing'],
  },
];

// Enhanced project templates with detailed configurations
export const PROJECT_TEMPLATES: WorkflowTemplate[] = [
  {
    id: 'web-application',
    name: 'Web Application',
    description: 'Full-stack web application with modern frameworks and responsive design',
    category: 'web-development',
    phases: DEFAULT_PHASES,
    defaultTaskTemplates: [
      // Research & Discovery Tasks
      {
        title: 'Conduct Stakeholder Interviews',
        description: 'Interview key stakeholders to gather requirements and expectations',
        phase: 'research-discovery',
        agentType: 'project-manager',
        priority: 'high',
        estimatedHours: 8,
        dependencies: [],
        template: true,
      },
      {
        title: 'Market Research & Competitor Analysis',
        description: 'Analyze market trends and competitor features',
        phase: 'research-discovery',
        agentType: 'research',
        priority: 'medium',
        estimatedHours: 16,
        dependencies: [],
        template: true,
      },
      {
        title: 'Technical Architecture Planning',
        description: 'Define technical stack, architecture, and infrastructure requirements',
        phase: 'research-discovery',
        agentType: 'backend',
        priority: 'high',
        estimatedHours: 12,
        dependencies: [],
        template: true,
      },
      
      // Design Tasks
      {
        title: 'Create User Journey Maps',
        description: 'Map out user flows and interaction patterns',
        phase: 'design',
        agentType: 'designer',
        priority: 'high',
        estimatedHours: 16,
        dependencies: [],
        template: true,
      },
      {
        title: 'Design System & Component Library',
        description: 'Create reusable design components and style guide',
        phase: 'design',
        agentType: 'designer',
        priority: 'medium',
        estimatedHours: 24,
        dependencies: [],
        template: true,
      },
      {
        title: 'Responsive Wireframes & Prototypes',
        description: 'Create interactive prototypes for desktop and mobile',
        phase: 'design',
        agentType: 'designer',
        priority: 'high',
        estimatedHours: 32,
        dependencies: [],
        template: true,
      },
      
      // Development Tasks
      {
        title: 'Database Schema & API Design',
        description: 'Implement database structure and RESTful API endpoints',
        phase: 'development',
        agentType: 'backend',
        priority: 'critical',
        estimatedHours: 40,
        dependencies: [],
        template: true,
      },
      {
        title: 'Frontend Framework Setup',
        description: 'Initialize frontend project with build tools and dependencies',
        phase: 'development',
        agentType: 'frontend',
        priority: 'high',
        estimatedHours: 8,
        dependencies: [],
        template: true,
      },
      {
        title: 'User Interface Implementation',
        description: 'Build responsive UI components and pages',
        phase: 'development',
        agentType: 'frontend',
        priority: 'high',
        estimatedHours: 60,
        dependencies: [],
        template: true,
      },
      {
        title: 'API Integration & State Management',
        description: 'Connect frontend to backend APIs and implement state management',
        phase: 'development',
        agentType: 'frontend',
        priority: 'high',
        estimatedHours: 32,
        dependencies: [],
        template: true,
      },
    ],
    requiredAgentTypes: ['project-manager', 'frontend', 'backend', 'designer'],
    estimatedDuration: '6-12 weeks',
    complexity: 7,
  },
  
  {
    id: 'mobile-app',
    name: 'Mobile Application',
    description: 'Cross-platform mobile app with native features and offline capabilities',
    category: 'mobile-development',
    phases: DEFAULT_PHASES,
    defaultTaskTemplates: [
      // Research & Discovery
      {
        title: 'Mobile Platform Analysis',
        description: 'Analyze iOS/Android requirements and cross-platform options',
        phase: 'research-discovery',
        agentType: 'research',
        priority: 'high',
        estimatedHours: 12,
        dependencies: [],
        template: true,
      },
      {
        title: 'App Store Requirements Research',
        description: 'Research app store guidelines and submission requirements',
        phase: 'research-discovery',
        agentType: 'research',
        priority: 'medium',
        estimatedHours: 8,
        dependencies: [],
        template: true,
      },
      
      // Design
      {
        title: 'Mobile UI/UX Design',
        description: 'Create mobile-first designs following platform guidelines',
        phase: 'design',
        agentType: 'designer',
        priority: 'critical',
        estimatedHours: 40,
        dependencies: [],
        template: true,
      },
      {
        title: 'Icon & Asset Creation',
        description: 'Design app icons, launch screens, and marketing assets',
        phase: 'design',
        agentType: 'designer',
        priority: 'medium',
        estimatedHours: 16,
        dependencies: [],
        template: true,
      },
      
      // Development
      {
        title: 'Mobile Framework Setup',
        description: 'Initialize React Native/Flutter project with necessary dependencies',
        phase: 'development',
        agentType: 'frontend',
        priority: 'critical',
        estimatedHours: 12,
        dependencies: [],
        template: true,
      },
      {
        title: 'Native Feature Integration',
        description: 'Implement camera, GPS, push notifications, and other native features',
        phase: 'development',
        agentType: 'frontend',
        priority: 'high',
        estimatedHours: 48,
        dependencies: [],
        template: true,
      },
      {
        title: 'Offline Data Synchronization',
        description: 'Implement offline storage and data sync capabilities',
        phase: 'development',
        agentType: 'backend',
        priority: 'high',
        estimatedHours: 32,
        dependencies: [],
        template: true,
      },
    ],
    requiredAgentTypes: ['project-manager', 'frontend', 'backend', 'designer', 'research'],
    estimatedDuration: '8-16 weeks',
    complexity: 9,
  },
  
  {
    id: 'api-service',
    name: 'API Service',
    description: 'Scalable RESTful API with authentication, documentation, and monitoring',
    category: 'backend-development',
    phases: DEFAULT_PHASES.filter(p => !['design'].includes(p.phase)), // Skip design phase
    defaultTaskTemplates: [
      // Research & Discovery
      {
        title: 'API Requirements Specification',
        description: 'Define API endpoints, data models, and integration requirements',
        phase: 'research-discovery',
        agentType: 'project-manager',
        priority: 'critical',
        estimatedHours: 16,
        dependencies: [],
        template: true,
      },
      {
        title: 'Database Design & Optimization',
        description: 'Design database schema with performance and scalability in mind',
        phase: 'research-discovery',
        agentType: 'backend',
        priority: 'high',
        estimatedHours: 20,
        dependencies: [],
        template: true,
      },
      
      // Development
      {
        title: 'API Framework & Middleware Setup',
        description: 'Initialize API project with authentication, logging, and rate limiting',
        phase: 'development',
        agentType: 'backend',
        priority: 'critical',
        estimatedHours: 16,
        dependencies: [],
        template: true,
      },
      {
        title: 'Core API Endpoints',
        description: 'Implement CRUD operations and business logic endpoints',
        phase: 'development',
        agentType: 'backend',
        priority: 'high',
        estimatedHours: 48,
        dependencies: [],
        template: true,
      },
      {
        title: 'Authentication & Authorization',
        description: 'Implement JWT tokens, role-based access control, and security measures',
        phase: 'development',
        agentType: 'backend',
        priority: 'critical',
        estimatedHours: 24,
        dependencies: [],
        template: true,
      },
      {
        title: 'API Documentation & Testing',
        description: 'Create comprehensive API docs with Swagger/OpenAPI and test suites',
        phase: 'development',
        agentType: 'backend',
        priority: 'medium',
        estimatedHours: 16,
        dependencies: [],
        template: true,
      },
    ],
    requiredAgentTypes: ['project-manager', 'backend'],
    estimatedDuration: '4-8 weeks',
    complexity: 6,
  },
  
  {
    id: 'e-commerce-platform',
    name: 'E-commerce Platform',
    description: 'Full-featured online store with payment processing and inventory management',
    category: 'web-development',
    phases: DEFAULT_PHASES,
    defaultTaskTemplates: [
      // Research & Discovery
      {
        title: 'E-commerce Requirements Analysis',
        description: 'Analyze product catalog, payment, and shipping requirements',
        phase: 'research-discovery',
        agentType: 'project-manager',
        priority: 'critical',
        estimatedHours: 20,
        dependencies: [],
        template: true,
      },
      {
        title: 'Payment Gateway Integration Research',
        description: 'Research and select payment processors and gateway options',
        phase: 'research-discovery',
        agentType: 'research',
        priority: 'high',
        estimatedHours: 12,
        dependencies: [],
        template: true,
      },
      
      // Design
      {
        title: 'E-commerce UI/UX Design',
        description: 'Design product pages, shopping cart, and checkout flow',
        phase: 'design',
        agentType: 'designer',
        priority: 'critical',
        estimatedHours: 48,
        dependencies: [],
        template: true,
      },
      {
        title: 'Product Photography & Assets',
        description: 'Create or optimize product images and marketing materials',
        phase: 'design',
        agentType: 'designer',
        priority: 'medium',
        estimatedHours: 24,
        dependencies: [],
        template: true,
      },
      
      // Development
      {
        title: 'Product Catalog System',
        description: 'Build product management, categories, and search functionality',
        phase: 'development',
        agentType: 'backend',
        priority: 'critical',
        estimatedHours: 40,
        dependencies: [],
        template: true,
      },
      {
        title: 'Shopping Cart & Checkout',
        description: 'Implement cart functionality and secure checkout process',
        phase: 'development',
        agentType: 'frontend',
        priority: 'critical',
        estimatedHours: 32,
        dependencies: [],
        template: true,
      },
      {
        title: 'Payment Processing Integration',
        description: 'Integrate payment gateways and handle transaction processing',
        phase: 'development',
        agentType: 'backend',
        priority: 'critical',
        estimatedHours: 24,
        dependencies: [],
        template: true,
      },
      {
        title: 'Inventory Management System',
        description: 'Build stock tracking, low inventory alerts, and supplier management',
        phase: 'development',
        agentType: 'backend',
        priority: 'high',
        estimatedHours: 32,
        dependencies: [],
        template: true,
      },
      {
        title: 'Order Management & Fulfillment',
        description: 'Create order processing, shipping, and tracking systems',
        phase: 'development',
        agentType: 'backend',
        priority: 'high',
        estimatedHours: 28,
        dependencies: [],
        template: true,
      },
    ],
    requiredAgentTypes: ['project-manager', 'frontend', 'backend', 'designer', 'research'],
    estimatedDuration: '10-20 weeks',
    complexity: 9,
  },
  
  {
    id: 'marketing-campaign',
    name: 'Digital Marketing Campaign',
    description: 'Comprehensive digital marketing campaign with content creation and analytics',
    category: 'marketing',
    phases: [
      {
        phase: 'research-discovery',
        name: 'Market Research & Strategy',
        description: 'Analyze target audience, competitors, and develop marketing strategy',
        requiredAgentTypes: ['project-manager', 'research', 'social'],
        estimatedDuration: '1-2 weeks',
        deliverables: [
          'Target Audience Analysis',
          'Competitor Research Report',
          'Marketing Strategy Document',
          'Campaign Goals & KPIs',
        ],
        successCriteria: [
          'Target audience clearly defined',
          'Marketing strategy approved',
          'Success metrics established',
          'Budget allocation confirmed',
        ],
        dependencies: [],
      },
      {
        phase: 'design',
        name: 'Creative Development',
        description: 'Create visual assets, content, and marketing materials',
        requiredAgentTypes: ['designer', 'social'],
        estimatedDuration: '2-3 weeks',
        deliverables: [
          'Brand Visual Identity',
          'Marketing Collateral',
          'Social Media Templates',
          'Content Calendar',
        ],
        successCriteria: [
          'Brand guidelines established',
          'All creative assets approved',
          'Content strategy finalized',
          'Publishing schedule confirmed',
        ],
        dependencies: ['research-discovery'],
      },
      {
        phase: 'development',
        name: 'Campaign Implementation',
        description: 'Deploy marketing campaigns across all channels',
        requiredAgentTypes: ['social', 'project-manager'],
        estimatedDuration: '2-4 weeks',
        deliverables: [
          'Social Media Campaigns',
          'Email Marketing Sequences',
          'Advertising Campaigns',
          'Content Publishing',
        ],
        successCriteria: [
          'All campaigns launched successfully',
          'Content published on schedule',
          'Tracking systems active',
          'Initial engagement metrics positive',
        ],
        dependencies: ['design'],
      },
      {
        phase: 'integration-testing',
        name: 'Performance Monitoring',
        description: 'Monitor campaign performance and optimize based on data',
        requiredAgentTypes: ['social', 'research'],
        estimatedDuration: '1-2 weeks',
        deliverables: [
          'Performance Analytics Reports',
          'Campaign Optimizations',
          'A/B Test Results',
          'ROI Analysis',
        ],
        successCriteria: [
          'Performance metrics tracked',
          'Optimization opportunities identified',
          'ROI targets met or exceeded',
          'Insights documented',
        ],
        dependencies: ['development'],
      },
      {
        phase: 'launch',
        name: 'Campaign Completion',
        description: 'Complete campaign analysis and deliver final results',
        requiredAgentTypes: ['project-manager', 'research'],
        estimatedDuration: '1 week',
        deliverables: [
          'Final Campaign Report',
          'Lessons Learned Document',
          'Future Recommendations',
          'Asset Handover',
        ],
        successCriteria: [
          'Campaign successfully completed',
          'Final report delivered',
          'Results meet expectations',
          'Knowledge transfer completed',
        ],
        dependencies: ['integration-testing'],
      },
    ],
    defaultTaskTemplates: [
      {
        title: 'Audience Research & Personas',
        description: 'Research target demographics and create detailed buyer personas',
        phase: 'research-discovery',
        agentType: 'research',
        priority: 'critical',
        estimatedHours: 16,
        dependencies: [],
        template: true,
      },
      {
        title: 'Competitive Analysis',
        description: 'Analyze competitor marketing strategies and identify opportunities',
        phase: 'research-discovery',
        agentType: 'research',
        priority: 'high',
        estimatedHours: 12,
        dependencies: [],
        template: true,
      },
      {
        title: 'Content Strategy Development',
        description: 'Create comprehensive content strategy and editorial calendar',
        phase: 'research-discovery',
        agentType: 'social',
        priority: 'high',
        estimatedHours: 20,
        dependencies: [],
        template: true,
      },
      {
        title: 'Visual Brand Identity',
        description: 'Develop brand colors, typography, and visual style guide',
        phase: 'design',
        agentType: 'designer',
        priority: 'critical',
        estimatedHours: 24,
        dependencies: [],
        template: true,
      },
      {
        title: 'Marketing Collateral Design',
        description: 'Create brochures, flyers, banners, and promotional materials',
        phase: 'design',
        agentType: 'designer',
        priority: 'medium',
        estimatedHours: 32,
        dependencies: [],
        template: true,
      },
      {
        title: 'Social Media Campaign Launch',
        description: 'Launch and manage social media campaigns across platforms',
        phase: 'development',
        agentType: 'social',
        priority: 'critical',
        estimatedHours: 40,
        dependencies: [],
        template: true,
      },
      {
        title: 'Email Marketing Automation',
        description: 'Set up automated email sequences and drip campaigns',
        phase: 'development',
        agentType: 'social',
        priority: 'high',
        estimatedHours: 16,
        dependencies: [],
        template: true,
      },
    ],
    requiredAgentTypes: ['project-manager', 'designer', 'social', 'research'],
    estimatedDuration: '6-12 weeks',
    complexity: 6,
  },
  
  {
    id: 'data-analytics-platform',
    name: 'Data Analytics Platform',
    description: 'Business intelligence platform with dashboards, reporting, and data visualization',
    category: 'data-analytics',
    phases: DEFAULT_PHASES,
    defaultTaskTemplates: [
      {
        title: 'Data Source Integration Analysis',
        description: 'Analyze data sources, APIs, and integration requirements',
        phase: 'research-discovery',
        agentType: 'research',
        priority: 'critical',
        estimatedHours: 20,
        dependencies: [],
        template: true,
      },
      {
        title: 'Data Pipeline Architecture',
        description: 'Design ETL processes and data pipeline architecture',
        phase: 'research-discovery',
        agentType: 'backend',
        priority: 'critical',
        estimatedHours: 24,
        dependencies: [],
        template: true,
      },
      {
        title: 'Dashboard & Visualization Design',
        description: 'Create intuitive dashboards and data visualization interfaces',
        phase: 'design',
        agentType: 'designer',
        priority: 'high',
        estimatedHours: 32,
        dependencies: [],
        template: true,
      },
      {
        title: 'Data Processing Engine',
        description: 'Build data processing and transformation engine',
        phase: 'development',
        agentType: 'backend',
        priority: 'critical',
        estimatedHours: 48,
        dependencies: [],
        template: true,
      },
      {
        title: 'Interactive Dashboard Implementation',
        description: 'Build responsive dashboards with real-time data updates',
        phase: 'development',
        agentType: 'frontend',
        priority: 'high',
        estimatedHours: 40,
        dependencies: [],
        template: true,
      },
    ],
    requiredAgentTypes: ['project-manager', 'frontend', 'backend', 'designer', 'research'],
    estimatedDuration: '8-16 weeks',
    complexity: 8,
  },
];

// Utility functions for working with templates
export const getTemplateById = (templateId: string): WorkflowTemplate | undefined => {
  return PROJECT_TEMPLATES.find(template => template.id === templateId);
};

export const getTemplatesByCategory = (category: string): WorkflowTemplate[] => {
  return PROJECT_TEMPLATES.filter(template => template.category === category);
};

export const getTemplateCategories = (): string[] => {
  const categories = new Set(PROJECT_TEMPLATES.map(template => template.category));
  return Array.from(categories);
};

export const getTaskTemplatesForPhase = (templateId: string, phase: WorkflowPhase): TaskTemplate[] => {
  const template = getTemplateById(templateId);
  if (!template) return [];
  
  return template.defaultTaskTemplates.filter(task => task.phase === phase);
};

export const getEstimatedProjectDuration = (templateId: string): string => {
  const template = getTemplateById(templateId);
  return template?.estimatedDuration || '2-4 weeks';
};

export const getProjectComplexity = (templateId: string): number => {
  const template = getTemplateById(templateId);
  return template?.complexity || 5;
};

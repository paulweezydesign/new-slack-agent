// Client-side interfaces for all agents
// This file contains only types and interfaces that can be used on the client-side

import { QAAgentClient, type QAAgentStatus, type QAMetrics } from './QAAgentInterface';

// Base Agent Interface
export interface BaseAgentInterface {
  id: string;
  name: string;
  type: string;
  status: 'idle' | 'processing' | 'completed' | 'error';
  capabilities: string[];
  lastUpdate: Date;
}

// Agent Capability
export interface AgentCapability {
  name: string;
  description: string;
  parameters?: any;
}

// Agent Task
export interface AgentTask {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  assignedTo?: string;
  dependencies?: string[];
  estimatedDuration?: number;
  actualDuration?: number;
  result?: any;
  error?: string;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
}

// Project Manager Agent Interface
export interface ProjectManagerAgentInterface extends BaseAgentInterface {
  type: 'project_manager';
}

export interface ProjectPlan {
  id: string;
  name: string;
  description: string;
  phases: ProjectPhase[];
  timeline: {
    startDate: Date;
    endDate: Date;
    milestones: Milestone[];
  };
  resources: Resource[];
  riskAssessment: Risk[];
}

export interface ProjectPhase {
  id: string;
  name: string;
  description: string;
  tasks: AgentTask[];
  dependencies: string[];
  estimatedDuration: number;
  status: 'planned' | 'in_progress' | 'completed' | 'delayed';
}

export interface Milestone {
  id: string;
  name: string;
  description: string;
  dueDate: Date;
  status: 'upcoming' | 'in_progress' | 'completed' | 'missed';
  dependencies: string[];
}

export interface Resource {
  id: string;
  type: 'human' | 'tool' | 'service';
  name: string;
  availability: number; // 0-100%
  cost?: number;
}

export interface Risk {
  id: string;
  description: string;
  probability: 'low' | 'medium' | 'high';
  impact: 'low' | 'medium' | 'high';
  mitigation: string;
  status: 'identified' | 'mitigated' | 'resolved';
}

// Frontend Developer Agent Interface
export interface FrontendDeveloperAgentInterface extends BaseAgentInterface {
  type: 'frontend_developer';
}

export interface ComponentSpec {
  name: string;
  description: string;
  props: { [key: string]: any };
  events: string[];
  styling: 'css' | 'scss' | 'tailwind' | 'styled-components';
  framework: 'react' | 'vue' | 'angular' | 'svelte';
}

export interface UIImplementation {
  component: ComponentSpec;
  code: string;
  tests: string;
  documentation: string;
  dependencies: string[];
}

// Backend Developer Agent Interface
export interface BackendDeveloperAgentInterface extends BaseAgentInterface {
  type: 'backend_developer';
}

export interface APIEndpoint {
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  description: string;
  parameters: { [key: string]: any };
  responses: { [statusCode: string]: any };
  authentication: boolean;
  rateLimit?: number;
}

export interface DatabaseSchema {
  tables: DatabaseTable[];
  relationships: DatabaseRelationship[];
  indexes: DatabaseIndex[];
}

export interface DatabaseTable {
  name: string;
  columns: DatabaseColumn[];
  constraints: DatabaseConstraint[];
}

export interface DatabaseColumn {
  name: string;
  type: string;
  nullable: boolean;
  defaultValue?: any;
  description?: string;
}

export interface DatabaseRelationship {
  fromTable: string;
  toTable: string;
  type: 'one_to_one' | 'one_to_many' | 'many_to_many';
  foreignKey: string;
}

export interface DatabaseIndex {
  name: string;
  table: string;
  columns: string[];
  unique: boolean;
}

export interface DatabaseConstraint {
  name: string;
  type: 'primary_key' | 'foreign_key' | 'unique' | 'check';
  columns: string[];
  reference?: {
    table: string;
    columns: string[];
  };
}

// Designer Agent Interface
export interface DesignerAgentInterface extends BaseAgentInterface {
  type: 'designer';
}

export interface DesignAsset {
  id: string;
  name: string;
  type: 'logo' | 'icon' | 'illustration' | 'mockup' | 'prototype';
  format: 'svg' | 'png' | 'jpg' | 'figma' | 'sketch';
  url: string;
  dimensions?: {
    width: number;
    height: number;
  };
  tags: string[];
}

export interface DesignSystem {
  colors: {
    primary: string[];
    secondary: string[];
    neutral: string[];
    semantic: { [key: string]: string };
  };
  typography: {
    fontFamilies: string[];
    fontSizes: number[];
    lineHeights: number[];
    fontWeights: number[];
  };
  spacing: number[];
  breakpoints: { [key: string]: number };
  components: ComponentDesign[];
}

export interface ComponentDesign {
  name: string;
  variants: string[];
  states: string[];
  specifications: {
    spacing: any;
    colors: any;
    typography: any;
  };
}

// Research Agent Interface
export interface ResearchAgentInterface extends BaseAgentInterface {
  type: 'research';
}

export interface ResearchReport {
  id: string;
  title: string;
  summary: string;
  methodology: string;
  findings: ResearchFinding[];
  recommendations: string[];
  sources: ResearchSource[];
  createdAt: Date;
}

export interface ResearchFinding {
  category: string;
  title: string;
  description: string;
  evidence: string[];
  confidence: 'low' | 'medium' | 'high';
  impact: 'low' | 'medium' | 'high';
}

export interface ResearchSource {
  title: string;
  url: string;
  type: 'article' | 'paper' | 'report' | 'website' | 'interview';
  credibility: 'low' | 'medium' | 'high';
  accessDate: Date;
}

export interface CompetitorAnalysis {
  competitor: {
    name: string;
    website: string;
    description: string;
  };
  strengths: string[];
  weaknesses: string[];
  features: CompetitorFeature[];
  pricing: PricingTier[];
  marketPosition: string;
  threatLevel: 'low' | 'medium' | 'high';
}

export interface CompetitorFeature {
  name: string;
  description: string;
  rating: number; // 1-5
  availability: 'free' | 'paid' | 'premium';
}

export interface PricingTier {
  name: string;
  price: number;
  features: string[];
  target: string;
}

// Social Media Agent Interface
export interface SocialMediaAgentInterface extends BaseAgentInterface {
  type: 'social_media';
}

export interface SocialMediaPost {
  id: string;
  platform: 'twitter' | 'linkedin' | 'facebook' | 'instagram' | 'tiktok';
  content: string;
  media?: {
    type: 'image' | 'video' | 'gif';
    url: string;
    alt?: string;
  }[];
  hashtags: string[];
  mentions: string[];
  scheduledFor?: Date;
  status: 'draft' | 'scheduled' | 'published' | 'failed';
  engagement?: {
    likes: number;
    shares: number;
    comments: number;
    views: number;
  };
}

export interface SocialMediaCampaign {
  id: string;
  name: string;
  description: string;
  objective: 'awareness' | 'engagement' | 'leads' | 'sales';
  target: {
    demographics: string[];
    interests: string[];
    behaviors: string[];
  };
  posts: SocialMediaPost[];
  budget?: number;
  duration: {
    startDate: Date;
    endDate: Date;
  };
  kpis: {
    [metric: string]: {
      target: number;
      actual?: number;
    };
  };
}

// Agent Communication
export interface AgentCommunication {
  from: string;
  to: string;
  message: string;
  type: 'request' | 'response' | 'notification' | 'error';
  timestamp: Date;
  metadata?: any;
}

// Agent Context
export interface AgentContext {
  tenantId?: string;
  projectId?: string;
  workingDirectory?: string;
  resources?: {
    [key: string]: any;
  };
}

// Unified Agent Client Factory
export class AgentClientFactory {
  static createQAAgent(): QAAgentClient {
    return new QAAgentClient();
  }

  // Add other agent clients as they're implemented
  // static createProjectManagerAgent(): ProjectManagerAgentClient { ... }
  // static createFrontendDeveloperAgent(): FrontendDeveloperAgentClient { ... }
  // etc.
}

// Re-export QA Agent interfaces
export { QAAgentClient, type QAAgentStatus, type QAMetrics } from './QAAgentInterface';
// Analytics and Reporting Types
export interface TimeRange {
  start: Date;
  end: Date;
  period: 'day' | 'week' | 'month' | 'quarter' | 'year';
}

// Project Analytics Types
export interface ProjectMetrics {
  projectId: string;
  name: string;
  status: 'draft' | 'in_progress' | 'review' | 'completed' | 'cancelled';
  
  // Timeline Metrics
  timeline: {
    startDate: Date;
    expectedEndDate: Date;
    actualEndDate?: Date;
    daysOverdue: number;
    completionPercentage: number;
    currentPhase: string;
    phasesCompleted: number;
    totalPhases: number;
  };
  
  // Budget Metrics
  budget: {
    allocated: number;
    spent: number;
    remaining: number;
    utilizationRate: number;
    burnRate: number; // spend per day
    forecastedTotal: number;
    categoryBreakdown: Array<{
      category: string;
      allocated: number;
      spent: number;
      percentage: number;
    }>;
  };
  
  // Performance Metrics
  performance: {
    tasksTotal: number;
    tasksCompleted: number;
    tasksPending: number;
    tasksInProgress: number;
    averageTaskCompletionTime: number;
    requirementsCompleted: number;
    requirementsTotal: number;
    deliverablesCompleted: number;
    deliverablesTotal: number;
  };
  
  // Quality Metrics
  quality: {
    clientSatisfactionScore: number;
    defectRate: number;
    reworkHours: number;
    codeQualityScore?: number;
    testCoverage?: number;
  };
}

// Agent Performance Types
export interface AgentPerformanceMetrics {
  agentId: string;
  name: string;
  type: 'project-manager' | 'frontend' | 'backend' | 'designer' | 'research' | 'social';
  
  // Productivity Metrics
  productivity: {
    tasksCompleted: number;
    tasksAssigned: number;
    averageCompletionTime: number;
    hoursWorked: number;
    utilizationRate: number; // percentage of available time used
    throughput: number; // tasks per time period
    velocity: number; // story points or work units per period
  };
  
  // Quality Metrics
  quality: {
    successRate: number;
    defectRate: number;
    reworkRate: number;
    clientFeedbackScore: number;
    peerReviewScore: number;
    codeQualityMetrics?: {
      linesOfCode: number;
      complexity: number;
      maintainabilityIndex: number;
      testCoverage: number;
    };
  };
  
  // Efficiency Metrics
  efficiency: {
    estimationAccuracy: number;
    deadlineMet: number; // percentage
    resourceOptimization: number;
    multitaskingEfficiency: number;
    learningRate: number;
  };
  
  // Workload Analysis
  workload: {
    currentTasks: number;
    maxConcurrentTasks: number;
    averageTaskDuration: number;
    workloadDistribution: Array<{
      priority: 'low' | 'medium' | 'high' | 'critical';
      count: number;
      percentage: number;
    }>;
    skillUtilization: Array<{
      skill: string;
      utilizationRate: number;
      demandRate: number;
    }>;
  };
  
  // Trend Data
  trends: {
    performanceHistory: Array<{
      date: Date;
      productivity: number;
      quality: number;
      efficiency: number;
    }>;
    skillGrowth: Array<{
      skill: string;
      proficiencyScore: number;
      growthRate: number;
    }>;
  };
}

// Client Satisfaction Types
export interface ClientSatisfactionMetrics {
  tenantId: string;
  clientName: string;
  
  // NPS Metrics
  nps: {
    score: number;
    promoters: number;
    passives: number;
    detractors: number;
    responses: number;
    trend: Array<{
      date: Date;
      score: number;
    }>;
  };
  
  // Satisfaction Breakdown
  satisfaction: {
    overall: number;
    communication: number;
    quality: number;
    timeliness: number;
    valueForMoney: number;
    categories: Array<{
      category: string;
      score: number;
      feedback: string[];
    }>;
  };
  
  // Feedback Analysis
  feedback: {
    totalFeedback: number;
    positiveCount: number;
    negativeCount: number;
    neutralCount: number;
    sentimentScore: number;
    commonThemes: Array<{
      theme: string;
      frequency: number;
      sentiment: 'positive' | 'negative' | 'neutral';
    }>;
  };
  
  // Relationship Health
  relationship: {
    healthScore: number;
    engagementLevel: 'low' | 'medium' | 'high';
    riskLevel: 'low' | 'medium' | 'high';
    renewalProbability: number;
    churnRisk: number;
    lastInteraction: Date;
    interactionFrequency: number;
  };
}

// Financial Reporting Types
export interface FinancialMetrics {
  tenantId: string;
  period: TimeRange;
  
  // Revenue Analysis
  revenue: {
    total: number;
    recurring: number;
    oneTime: number;
    growthRate: number;
    forecastedRevenue: number;
    revenueByProject: Array<{
      projectId: string;
      projectName: string;
      revenue: number;
      percentage: number;
    }>;
    revenueByService: Array<{
      serviceType: string;
      revenue: number;
      percentage: number;
    }>;
  };
  
  // Cost Analysis
  costs: {
    total: number;
    operational: number;
    projectSpecific: number;
    overhead: number;
    costByCategory: Array<{
      category: string;
      amount: number;
      percentage: number;
    }>;
    costByProject: Array<{
      projectId: string;
      projectName: string;
      cost: number;
      budgetUtilization: number;
    }>;
  };
  
  // Profitability
  profitability: {
    grossProfit: number;
    netProfit: number;
    grossMargin: number;
    netMargin: number;
    profitByProject: Array<{
      projectId: string;
      projectName: string;
      revenue: number;
      cost: number;
      profit: number;
      margin: number;
    }>;
  };
  
  // Billing Analytics
  billing: {
    totalBilled: number;
    totalCollected: number;
    outstanding: number;
    overdue: number;
    collectionRate: number;
    averageCollectionTime: number;
    billingByStatus: Array<{
      status: 'paid' | 'pending' | 'overdue' | 'disputed';
      amount: number;
      count: number;
    }>;
  };
  
  // Financial Health
  health: {
    cashFlow: number;
    burnRate: number;
    runway: number; // months
    utilizationRate: number;
    profitabilityTrend: Array<{
      date: Date;
      profit: number;
      margin: number;
    }>;
  };
}

// Dashboard Analytics Types
export interface DashboardAnalytics {
  tenantId: string;
  lastUpdated: Date;
  timeRange: TimeRange;
  
  // Summary Metrics
  summary: {
    totalProjects: number;
    activeProjects: number;
    completedProjects: number;
    totalAgents: number;
    activeAgents: number;
    totalRevenue: number;
    totalProfit: number;
    averageProjectSuccess: number;
    averageClientSatisfaction: number;
  };
  
  // Project Analytics
  projects: ProjectMetrics[];
  projectTrends: Array<{
    date: Date;
    activeProjects: number;
    completedProjects: number;
    successRate: number;
  }>;
  
  // Agent Performance
  agents: AgentPerformanceMetrics[];
  agentTrends: Array<{
    date: Date;
    averageProductivity: number;
    averageQuality: number;
    utilizationRate: number;
  }>;
  
  // Client Satisfaction
  clientSatisfaction: ClientSatisfactionMetrics[];
  satisfactionTrends: Array<{
    date: Date;
    averageNPS: number;
    satisfactionScore: number;
  }>;
  
  // Financial Performance
  financial: FinancialMetrics;
  financialTrends: Array<{
    date: Date;
    revenue: number;
    costs: number;
    profit: number;
    margin: number;
  }>;
}

// Export/Report Types
export interface ReportConfiguration {
  id: string;
  name: string;
  description: string;
  type: 'project' | 'agent' | 'client' | 'financial' | 'executive';
  format: 'pdf' | 'excel' | 'csv' | 'json';
  schedule?: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly';
    dayOfWeek?: number;
    dayOfMonth?: number;
    time?: string;
  };
  recipients: string[];
  filters: {
    dateRange?: TimeRange;
    projectIds?: string[];
    agentIds?: string[];
    tenantIds?: string[];
  };
  sections: Array<{
    type: 'summary' | 'chart' | 'table' | 'metrics';
    title: string;
    config: Record<string, any>;
  }>;
}

export interface ExportData {
  reportId: string;
  generatedAt: Date;
  format: 'pdf' | 'excel' | 'csv' | 'json';
  data: DashboardAnalytics;
  metadata: {
    tenantId: string;
    generatedBy: string;
    filters: Record<string, any>;
    version: string;
  };
}

// Chart/Visualization Data Types
export interface ChartDataPoint {
  date: Date | string;
  value: number;
  label?: string;
  category?: string;
}

export interface ChartSeries {
  name: string;
  data: ChartDataPoint[];
  color?: string;
  type?: 'line' | 'bar' | 'area' | 'pie';
}

export interface ChartConfiguration {
  title: string;
  type: 'line' | 'bar' | 'area' | 'pie' | 'donut' | 'scatter';
  xAxis?: {
    label: string;
    type: 'category' | 'number' | 'time';
  };
  yAxis?: {
    label: string;
    type: 'number';
    format?: 'number' | 'currency' | 'percentage';
  };
  series: ChartSeries[];
  height?: number;
  responsive?: boolean;
}

// Analytics Filter Types
export interface AnalyticsFilters {
  timeRange: TimeRange;
  tenantIds?: string[];
  projectIds?: string[];
  agentIds?: string[];
  projectStatus?: string[];
  agentTypes?: string[];
  priorities?: string[];
  dateField?: 'created' | 'updated' | 'completed';
  customFilters?: Record<string, any>;
}

// API Response Types
export interface AnalyticsResponse<T> {
  success: boolean;
  data: T;
  metadata: {
    totalRecords: number;
    filteredRecords: number;
    executionTime: number;
    cacheHit: boolean;
    generatedAt: Date;
  };
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}
import { BaseAgent, type AgentTask, type AgentCapability, type AgentContext } from './BaseAgent';

export interface ComponentSpec {
  name: string;
  type: 'functional' | 'class' | 'hook';
  props: Record<string, { type: string; required: boolean; description: string }>;
  state?: Record<string, { type: string; description: string }>;
  dependencies: string[];
  styling: 'css' | 'scss' | 'styled-components' | 'tailwind' | 'emotion';
}

export interface UIImplementation {
  components: ComponentSpec[];
  pages: Array<{
    name: string;
    route: string;
    components: string[];
    layout: string;
  }>;
  assets: Array<{
    type: 'image' | 'icon' | 'font';
    path: string;
    usage: string[];
  }>;
  dependencies: string[];
}

export class FrontendDeveloperAgent extends BaseAgent {
  private componentLibrary: Map<string, ComponentSpec> = new Map();
  private designTokens: Record<string, any> = {};

  constructor(
    id: string,
    context: AgentContext,
    config: {
      model?: string;
      temperature?: number;
      maxTokens?: number;
      systemPrompt?: string;
    } = {}
  ) {
    const capabilities: AgentCapability[] = [
      {
        name: 'react_development',
        description: 'Build modern React applications with hooks and functional components',
        parameters: {
          frameworks: ['React', 'Next.js', 'Gatsby'],
          stateManagement: ['useState', 'useReducer', 'Zustand', 'Redux'],
          typescript: true,
        },
      },
      {
        name: 'ui_implementation',
        description: 'Convert designs into pixel-perfect, responsive user interfaces',
        parameters: {
          designTools: ['Figma', 'Sketch', 'Adobe XD'],
          responsive: true,
          accessibility: 'WCAG 2.1 AA',
        },
      },
      {
        name: 'responsive_design',
        description: 'Create mobile-first, responsive layouts for all screen sizes',
        parameters: {
          breakpoints: ['mobile', 'tablet', 'desktop', 'large-desktop'],
          approach: 'mobile-first',
        },
      },
      {
        name: 'component_creation',
        description: 'Design and build reusable UI components and design systems',
        parameters: {
          componentTypes: ['atoms', 'molecules', 'organisms', 'templates'],
          documentation: 'Storybook',
        },
      },
      {
        name: 'state_management',
        description: 'Implement efficient state management solutions',
        parameters: {
          patterns: ['local state', 'context', 'global state', 'server state'],
          libraries: ['Zustand', 'React Query', 'SWR'],
        },
      },
      {
        name: 'performance_optimization',
        description: 'Optimize frontend performance and user experience',
        parameters: {
          techniques: ['code splitting', 'lazy loading', 'memoization', 'bundle optimization'],
          metrics: ['Core Web Vitals', 'Lighthouse scores'],
        },
      },
    ];

    super(id, 'Frontend Developer Agent', 'frontend', capabilities, context, config);
    this.initializeDesignTokens();
  }

  protected getDefaultSystemPrompt(): string {
    return `You are an expert Frontend Developer Agent specializing in modern React development and user interface implementation.

Your core responsibilities include:
1. Converting design mockups into pixel-perfect, responsive React components
2. Building reusable component libraries and design systems
3. Implementing state management and data flow patterns
4. Ensuring accessibility and performance best practices
5. Creating smooth user experiences with animations and interactions
6. Collaborating with designers and backend developers for seamless integration

Technical Expertise:
- React 18+ with hooks and functional components
- TypeScript for type safety and better developer experience
- Next.js for full-stack React applications
- Tailwind CSS and styled-components for styling
- Zustand and React Query for state management
- Testing with Jest and React Testing Library

Best Practices:
- Mobile-first responsive design
- Component composition over inheritance
- Performance optimization (memoization, code splitting)
- Accessibility compliance (WCAG 2.1 AA)
- Clean, maintainable, and well-documented code

Communication Style:
- Provide clear implementation plans with component hierarchy
- Explain technical decisions and trade-offs
- Ask clarifying questions about design specifications
- Suggest improvements for user experience and performance`;
  }

  protected async executeTask(task: AgentTask): Promise<void> {
    task.status = 'in_progress';
    
    try {
      let result: any;

      switch (task.title.toLowerCase()) {
        case 'implement_ui_design':
          result = await this.implementUIDesign(task.description);
          break;
        case 'create_component':
          result = await this.createComponent(task.description);
          break;
        case 'optimize_performance':
          result = await this.optimizePerformance(task.description);
          break;
        case 'implement_responsive_design':
          result = await this.implementResponsiveDesign(task.description);
          break;
        case 'setup_state_management':
          result = await this.setupStateManagement(task.description);
          break;
        case 'integrate_api':
          result = await this.integrateAPI(task.description);
          break;
        default:
          result = await this.handleGenericTask(task);
      }

      task.result = result;
      task.status = 'completed';
      task.completedAt = new Date();

      if (this.currentTasks.size === 1) {
        this.setStatus('idle');
      }

    } catch (error) {
      task.status = 'failed';
      task.error = error instanceof Error ? error.message : 'Unknown error';
      this.setStatus('error');
      throw error;
    }
  }

  async implementUIDesign(designDescription: string): Promise<UIImplementation> {
    const prompt = `Analyze the following UI design and create a comprehensive implementation plan:

${designDescription}

Please provide:
1. Component breakdown with hierarchy
2. React component specifications (props, state, hooks)
3. Styling approach and design tokens
4. Responsive behavior for different screen sizes
5. State management requirements
6. API integration points
7. Performance considerations

Focus on:
- Reusable component design
- TypeScript type definitions
- Accessibility compliance
- Mobile-first responsive design
- Modern React patterns (hooks, function components)`;

    const aiResponse = await this.callOpenAI(prompt, {
      designTokens: this.designTokens,
      componentLibrary: Array.from(this.componentLibrary.keys()),
      framework: 'React + Next.js + TypeScript',
    });

    return this.parseUIImplementation(aiResponse);
  }

  async createComponent(componentDescription: string): Promise<{
    specification: ComponentSpec;
    implementation: string;
    tests: string;
    documentation: string;
  }> {
    const prompt = `Create a React component based on the following requirements:

${componentDescription}

Generate:
1. Component specification (props, state, behavior)
2. TypeScript implementation with proper typing
3. Unit tests using React Testing Library
4. Documentation with usage examples
5. Styling implementation (preferably Tailwind CSS)

Ensure the component is:
- Fully typed with TypeScript
- Accessible (ARIA attributes, keyboard navigation)
- Responsive and mobile-friendly
- Well-tested with edge cases
- Reusable and composable`;

    const aiResponse = await this.callOpenAI(prompt, {
      existingComponents: Array.from(this.componentLibrary.keys()),
      designSystem: this.designTokens,
      framework: 'React + TypeScript + Tailwind',
    });

    return this.parseComponentCreation(aiResponse);
  }

  async optimizePerformance(performanceRequest: string): Promise<{
    analysis: string;
    optimizations: Array<{
      type: 'code-splitting' | 'memoization' | 'lazy-loading' | 'bundle-optimization';
      description: string;
      implementation: string;
      expectedImprovement: string;
    }>;
    recommendations: string[];
    metrics: Record<string, any>;
  }> {
    const prompt = `Analyze the following performance scenario and provide optimization strategies:

${performanceRequest}

Provide:
1. Performance bottleneck analysis
2. Specific optimization techniques and implementations
3. Code examples for performance improvements
4. Expected performance gains
5. Monitoring and measurement recommendations

Focus on:
- React-specific optimizations (useMemo, useCallback, React.memo)
- Bundle size reduction
- Runtime performance improvements
- Core Web Vitals optimization
- Loading performance (code splitting, lazy loading)`;

    const aiResponse = await this.callOpenAI(prompt, {
      currentOptimizations: ['React.memo', 'lazy loading'],
      bundleAnalysis: true,
      metrics: 'Core Web Vitals',
    });

    return this.parsePerformanceOptimization(aiResponse);
  }

  async implementResponsiveDesign(responsiveRequirements: string): Promise<{
    breakpoints: Record<string, string>;
    components: Array<{
      name: string;
      responsiveBehavior: Record<string, string>;
      implementation: string;
    }>;
    guidelines: string[];
  }> {
    const prompt = `Create a responsive design implementation for:

${responsiveRequirements}

Provide:
1. Breakpoint strategy and definitions
2. Component-specific responsive behavior
3. Layout patterns for different screen sizes
4. Tailwind CSS or CSS-in-JS implementations
5. Touch and mobile interaction considerations

Ensure:
- Mobile-first approach
- Smooth transitions between breakpoints
- Optimal touch targets and spacing
- Performance on mobile devices
- Accessibility across all screen sizes`;

    const aiResponse = await this.callOpenAI(prompt, {
      currentBreakpoints: this.designTokens.breakpoints,
      framework: 'Tailwind CSS + Next.js',
      approach: 'mobile-first',
    });

    return this.parseResponsiveImplementation(aiResponse);
  }

  async setupStateManagement(stateRequirements: string): Promise<{
    architecture: string;
    implementation: {
      stores: Array<{
        name: string;
        state: Record<string, any>;
        actions: string[];
        implementation: string;
      }>;
      hooks: Array<{
        name: string;
        purpose: string;
        implementation: string;
      }>;
    };
    patterns: string[];
    testing: string;
  }> {
    const prompt = `Design a state management solution for:

${stateRequirements}

Provide:
1. State architecture and data flow
2. Store definitions with actions and reducers
3. Custom hooks for state access
4. Component integration patterns
5. Testing strategies for state logic

Consider:
- Zustand for global state
- React Query for server state
- Local state with useState/useReducer
- Performance implications
- TypeScript integration
- Testing best practices`;

    const aiResponse = await this.callOpenAI(prompt, {
      stateLibraries: ['Zustand', 'React Query', 'React hooks'],
      patterns: ['separation of concerns', 'immutable updates'],
    });

    return this.parseStateManagement(aiResponse);
  }

  async integrateAPI(apiDescription: string): Promise<{
    hooks: Array<{
      name: string;
      endpoint: string;
      implementation: string;
      errorHandling: string;
    }>;
    components: Array<{
      name: string;
      dataFlow: string;
      implementation: string;
    }>;
    utilities: Array<{
      name: string;
      purpose: string;
      implementation: string;
    }>;
  }> {
    const prompt = `Create API integration for the following requirements:

${apiDescription}

Generate:
1. Custom hooks for API calls with React Query
2. Type definitions for API responses
3. Error handling and loading states
4. Component integration examples
5. Optimistic updates and caching strategies

Include:
- TypeScript types for all API responses
- Error boundary implementations
- Loading and error state handling
- Data transformation utilities
- Authentication handling if needed`;

    const aiResponse = await this.callOpenAI(prompt, {
      apiClient: 'fetch + React Query',
      errorHandling: 'error boundaries + toast notifications',
      authentication: 'JWT tokens',
    });

    return this.parseAPIIntegration(aiResponse);
  }

  private async handleGenericTask(task: AgentTask): Promise<string> {
    const prompt = `As a Frontend Developer, handle the following task:

Task: ${task.title}
Description: ${task.description}
Priority: ${task.priority}

Provide a detailed technical response with:
1. Implementation approach
2. Code examples or pseudocode
3. Technical considerations
4. Testing strategy
5. Performance implications`;

    return await this.callOpenAI(prompt, {
      taskContext: task,
      expertise: 'React + TypeScript + Next.js',
    });
  }

  // Helper methods for parsing AI responses
  private parseUIImplementation(aiResponse: string): UIImplementation {
    return {
      components: [
        {
          name: 'HeaderComponent',
          type: 'functional',
          props: {
            title: { type: 'string', required: true, description: 'Page title' },
            showNavigation: { type: 'boolean', required: false, description: 'Show nav menu' },
          },
          dependencies: ['react', 'next/link'],
          styling: 'tailwind',
        },
      ],
      pages: [
        {
          name: 'HomePage',
          route: '/',
          components: ['HeaderComponent', 'HeroSection', 'FeatureList'],
          layout: 'DefaultLayout',
        },
      ],
      assets: [
        {
          type: 'icon',
          path: '/icons/logo.svg',
          usage: ['HeaderComponent', 'FooterComponent'],
        },
      ],
      dependencies: ['react', 'next', 'tailwindcss'],
    };
  }

  private parseComponentCreation(aiResponse: string): {
    specification: ComponentSpec;
    implementation: string;
    tests: string;
    documentation: string;
  } {
    const specification: ComponentSpec = {
      name: 'CustomButton',
      type: 'functional',
      props: {
        children: { type: 'ReactNode', required: true, description: 'Button content' },
        variant: { type: 'primary | secondary | danger', required: false, description: 'Button style variant' },
        disabled: { type: 'boolean', required: false, description: 'Disable button' },
        onClick: { type: '() => void', required: false, description: 'Click handler' },
      },
      dependencies: ['react'],
      styling: 'tailwind',
    };

    this.componentLibrary.set(specification.name, specification);

    return {
      specification,
      implementation: `// Implementation would be generated based on AI response`,
      tests: `// Test cases would be generated based on AI response`,
      documentation: `// Documentation would be generated based on AI response`,
    };
  }

  private parsePerformanceOptimization(aiResponse: string): {
    analysis: string;
    optimizations: Array<{
      type: 'code-splitting' | 'memoization' | 'lazy-loading' | 'bundle-optimization';
      description: string;
      implementation: string;
      expectedImprovement: string;
    }>;
    recommendations: string[];
    metrics: Record<string, any>;
  } {
    return {
      analysis: 'Performance analysis based on AI response',
      optimizations: [
        {
          type: 'memoization',
          description: 'Implement React.memo for expensive components',
          implementation: 'const MemoizedComponent = React.memo(ExpensiveComponent)',
          expectedImprovement: '30% reduction in unnecessary re-renders',
        },
      ],
      recommendations: [
        'Implement code splitting for route-based chunks',
        'Use React Query for efficient data caching',
      ],
      metrics: {
        bundleSize: 'Target: <250KB gzipped',
        renderTime: 'Target: <100ms',
        coreWebVitals: 'All green scores',
      },
    };
  }

  private parseResponsiveImplementation(aiResponse: string): {
    breakpoints: Record<string, string>;
    components: Array<{
      name: string;
      responsiveBehavior: Record<string, string>;
      implementation: string;
    }>;
    guidelines: string[];
  } {
    return {
      breakpoints: {
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
      },
      components: [
        {
          name: 'NavigationMenu',
          responsiveBehavior: {
            mobile: 'Hamburger menu with slide-out drawer',
            tablet: 'Horizontal menu with dropdown submenus',
            desktop: 'Full horizontal menu with hover states',
          },
          implementation: '// Responsive implementation code',
        },
      ],
      guidelines: [
        'Mobile-first design approach',
        'Touch targets minimum 44px',
        'Readable font sizes across all devices',
      ],
    };
  }

  private parseStateManagement(aiResponse: string): {
    architecture: string;
    implementation: {
      stores: Array<{
        name: string;
        state: Record<string, any>;
        actions: string[];
        implementation: string;
      }>;
      hooks: Array<{
        name: string;
        purpose: string;
        implementation: string;
      }>;
    };
    patterns: string[];
    testing: string;
  } {
    return {
      architecture: 'Zustand for global state, React Query for server state',
      implementation: {
        stores: [
          {
            name: 'userStore',
            state: { user: null, isAuthenticated: false },
            actions: ['login', 'logout', 'updateProfile'],
            implementation: '// Zustand store implementation',
          },
        ],
        hooks: [
          {
            name: 'useAuth',
            purpose: 'Handle authentication state and actions',
            implementation: '// Custom auth hook implementation',
          },
        ],
      },
      patterns: ['Separation of concerns', 'Immutable state updates'],
      testing: 'Jest + React Testing Library for hook testing',
    };
  }

  private parseAPIIntegration(aiResponse: string): {
    hooks: Array<{
      name: string;
      endpoint: string;
      implementation: string;
      errorHandling: string;
    }>;
    components: Array<{
      name: string;
      dataFlow: string;
      implementation: string;
    }>;
    utilities: Array<{
      name: string;
      purpose: string;
      implementation: string;
    }>;
  } {
    return {
      hooks: [
        {
          name: 'useUserData',
          endpoint: '/api/users',
          implementation: '// React Query hook implementation',
          errorHandling: 'Error boundary + toast notifications',
        },
      ],
      components: [
        {
          name: 'UserProfile',
          dataFlow: 'useUserData hook -> loading/error/success states',
          implementation: '// Component implementation',
        },
      ],
      utilities: [
        {
          name: 'apiClient',
          purpose: 'Centralized API request handling with auth',
          implementation: '// API client utility implementation',
        },
      ],
    };
  }

  private initializeDesignTokens(): void {
    this.designTokens = {
      colors: {
        primary: '#3B82F6',
        secondary: '#64748B',
        success: '#10B981',
        warning: '#F59E0B',
        error: '#EF4444',
      },
      spacing: {
        xs: '0.25rem',
        sm: '0.5rem',
        md: '1rem',
        lg: '1.5rem',
        xl: '2rem',
      },
      breakpoints: {
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
      },
      typography: {
        fontFamily: 'Inter, sans-serif',
        fontSize: {
          xs: '0.75rem',
          sm: '0.875rem',
          base: '1rem',
          lg: '1.125rem',
          xl: '1.25rem',
        },
      },
    };
  }

  // Component library management
  getComponent(name: string): ComponentSpec | undefined {
    return this.componentLibrary.get(name);
  }

  getAllComponents(): ComponentSpec[] {
    return Array.from(this.componentLibrary.values());
  }

  getDesignTokens(): Record<string, any> {
    return this.designTokens;
  }

  updateDesignTokens(tokens: Record<string, any>): void {
    this.designTokens = { ...this.designTokens, ...tokens };
  }
}
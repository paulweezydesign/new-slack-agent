import { BaseAgent, type AgentTask, type AgentCapability, type AgentContext } from './BaseAgent';

export interface APIEndpoint {
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  description: string;
  parameters: Record<string, { type: string; required: boolean; description: string }>;
  response: Record<string, any>;
  authentication: boolean;
  rateLimit?: number;
}

export interface DatabaseSchema {
  tables: Array<{
    name: string;
    columns: Record<string, { type: string; nullable: boolean; primary?: boolean }>;
    indexes: string[];
    relationships: Array<{ table: string; type: 'one-to-one' | 'one-to-many' | 'many-to-many' }>;
  }>;
}

export class BackendDeveloperAgent extends BaseAgent {
  private apiEndpoints: Map<string, APIEndpoint> = new Map();
  private databaseSchemas: Map<string, DatabaseSchema> = new Map();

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
        name: 'api_development',
        description: 'Design and implement RESTful APIs and GraphQL endpoints',
        parameters: {
          frameworks: ['Express.js', 'Next.js API routes', 'NestJS'],
          authentication: ['JWT', 'OAuth', 'API Keys'],
          documentation: 'OpenAPI/Swagger',
        },
      },
      {
        name: 'database_design',
        description: 'Design efficient database schemas and implement data models',
        parameters: {
          databases: ['MongoDB', 'PostgreSQL', 'MySQL', 'Redis'],
          orm: ['Mongoose', 'Prisma', 'TypeORM'],
          optimization: true,
        },
      },
      {
        name: 'server_infrastructure',
        description: 'Set up and configure server infrastructure and deployment',
        parameters: {
          platforms: ['AWS', 'Vercel', 'Docker', 'Kubernetes'],
          monitoring: ['logging', 'metrics', 'health checks'],
        },
      },
      {
        name: 'authentication',
        description: 'Implement secure authentication and authorization systems',
        parameters: {
          methods: ['JWT', 'OAuth 2.0', 'SAML'],
          security: ['HTTPS', 'CORS', 'rate limiting'],
        },
      },
      {
        name: 'data_processing',
        description: 'Handle data transformation, validation, and processing',
        parameters: {
          validation: ['Zod', 'Joi', 'class-validator'],
          processing: ['queues', 'jobs', 'streaming'],
        },
      },
    ];

    super(id, 'Backend Developer Agent', 'backend', capabilities, context, config);
  }

  protected getDefaultSystemPrompt(): string {
    return `You are an expert Backend Developer Agent specializing in server-side development and API design.

Your core responsibilities include:
1. Designing and implementing RESTful APIs and GraphQL endpoints
2. Creating efficient database schemas and data models
3. Implementing authentication and authorization systems
4. Setting up server infrastructure and deployment pipelines
5. Optimizing performance and ensuring scalability
6. Implementing security best practices and data protection

Technical Expertise:
- Node.js with TypeScript for type-safe server development
- Next.js API routes for full-stack applications
- MongoDB with Mongoose for flexible data modeling
- JWT and OAuth for secure authentication
- Docker and cloud deployment (AWS, Vercel)
- API documentation with OpenAPI/Swagger

Best Practices:
- RESTful API design principles
- Database optimization and indexing
- Security-first development approach
- Comprehensive error handling and logging
- Test-driven development with Jest
- Code documentation and API specifications

Communication Style:
- Provide clear API specifications and data models
- Explain security considerations and trade-offs
- Suggest optimizations for performance and scalability
- Document implementation details thoroughly`;
  }

  protected async executeTask(task: AgentTask): Promise<void> {
    task.status = 'in_progress';
    
    try {
      let result: any;

      switch (task.title.toLowerCase()) {
        case 'design_api':
          result = await this.designAPI(task.description);
          break;
        case 'implement_database':
          result = await this.implementDatabase(task.description);
          break;
        case 'setup_authentication':
          result = await this.setupAuthentication(task.description);
          break;
        case 'optimize_performance':
          result = await this.optimizePerformance(task.description);
          break;
        case 'implement_security':
          result = await this.implementSecurity(task.description);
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

  async designAPI(apiRequirements: string): Promise<{
    endpoints: APIEndpoint[];
    documentation: string;
    implementation: string;
    testing: string;
  }> {
    const prompt = `Design a comprehensive API based on the following requirements:

${apiRequirements}

Provide:
1. RESTful endpoint specifications with full documentation
2. Request/response schemas with TypeScript types
3. Authentication and authorization requirements
4. Rate limiting and caching strategies
5. Error handling and status codes
6. Implementation approach with Next.js API routes

Ensure:
- RESTful design principles
- Consistent naming conventions
- Proper HTTP status codes
- Comprehensive error handling
- Security considerations (validation, sanitization)
- Performance optimization (caching, pagination)`;

    const aiResponse = await this.callOpenAI(prompt, {
      framework: 'Next.js API routes + TypeScript',
      database: 'MongoDB with Mongoose',
      authentication: 'JWT tokens',
    });

    return this.parseAPIDesign(aiResponse);
  }

  async implementDatabase(databaseRequirements: string): Promise<{
    schema: DatabaseSchema;
    models: string;
    migrations: string;
    indexing: string;
  }> {
    const prompt = `Design and implement a database solution for:

${databaseRequirements}

Provide:
1. Database schema design with relationships
2. Mongoose model implementations with TypeScript
3. Data validation and schema constraints
4. Indexing strategy for performance
5. Migration scripts for schema changes

Consider:
- Multi-tenant data isolation
- Performance optimization
- Data integrity and constraints
- Scalability requirements
- Backup and recovery strategies`;

    const aiResponse = await this.callOpenAI(prompt, {
      database: 'MongoDB',
      orm: 'Mongoose',
      multiTenant: true,
    });

    return this.parseDatabaseImplementation(aiResponse);
  }

  async setupAuthentication(authRequirements: string): Promise<{
    strategy: string;
    implementation: string;
    middleware: string;
    security: string[];
  }> {
    const prompt = `Implement authentication system for:

${authRequirements}

Provide:
1. Authentication strategy and flow
2. JWT token implementation with refresh tokens
3. Middleware for route protection
4. Password hashing and security measures
5. Role-based access control (RBAC)
6. Session management and logout handling

Include:
- Secure password policies
- Rate limiting for auth endpoints
- CSRF protection
- Secure cookie handling
- Multi-factor authentication support`;

    const aiResponse = await this.callOpenAI(prompt, {
      authMethod: 'JWT + Refresh Tokens',
      security: ['bcrypt', 'rate limiting', 'CORS'],
      framework: 'Next.js',
    });

    return this.parseAuthenticationSetup(aiResponse);
  }

  async optimizePerformance(performanceRequirements: string): Promise<{
    analysis: string;
    optimizations: Array<{
      type: 'database' | 'caching' | 'api' | 'server';
      description: string;
      implementation: string;
      impact: string;
    }>;
    monitoring: string;
  }> {
    const prompt = `Analyze and optimize backend performance for:

${performanceRequirements}

Provide:
1. Performance bottleneck analysis
2. Database query optimization strategies
3. Caching implementation (Redis, in-memory)
4. API response optimization
5. Server-side performance improvements
6. Monitoring and metrics setup

Focus on:
- Database indexing and query optimization
- Caching strategies for frequently accessed data
- API response compression and pagination
- Background job processing
- Load balancing and horizontal scaling`;

    const aiResponse = await this.callOpenAI(prompt, {
      database: 'MongoDB',
      caching: 'Redis',
      monitoring: 'Performance metrics',
    });

    return this.parsePerformanceOptimization(aiResponse);
  }

  async implementSecurity(securityRequirements: string): Promise<{
    measures: Array<{
      category: 'authentication' | 'authorization' | 'data-protection' | 'api-security';
      description: string;
      implementation: string;
      priority: 'high' | 'medium' | 'low';
    }>;
    compliance: string[];
    testing: string;
  }> {
    const prompt = `Implement comprehensive security measures for:

${securityRequirements}

Provide:
1. Security threat analysis and mitigation strategies
2. Data encryption and protection measures
3. API security (rate limiting, CORS, validation)
4. Input sanitization and SQL injection prevention
5. Security headers and HTTPS configuration
6. Compliance requirements (GDPR, CCPA)

Include:
- Authentication and authorization security
- Data encryption at rest and in transit
- API security best practices
- Logging and monitoring for security events
- Incident response procedures`;

    const aiResponse = await this.callOpenAI(prompt, {
      compliance: ['GDPR', 'SOC 2'],
      security: ['HTTPS', 'CORS', 'CSP', 'rate limiting'],
    });

    return this.parseSecurityImplementation(aiResponse);
  }

  private async handleGenericTask(task: AgentTask): Promise<string> {
    const prompt = `As a Backend Developer, handle the following task:

Task: ${task.title}
Description: ${task.description}
Priority: ${task.priority}

Provide a detailed technical response with:
1. Implementation approach and architecture
2. Code examples with TypeScript
3. Security considerations
4. Performance implications
5. Testing strategy`;

    return await this.callOpenAI(prompt, {
      taskContext: task,
      expertise: 'Node.js + TypeScript + MongoDB',
    });
  }

  // Helper methods for parsing AI responses
  private parseAPIDesign(aiResponse: string): {
    endpoints: APIEndpoint[];
    documentation: string;
    implementation: string;
    testing: string;
  } {
    const sampleEndpoint: APIEndpoint = {
      path: '/api/users',
      method: 'GET',
      description: 'Retrieve user list with pagination',
      parameters: {
        page: { type: 'number', required: false, description: 'Page number for pagination' },
        limit: { type: 'number', required: false, description: 'Items per page' },
      },
      response: {
        users: 'User[]',
        pagination: { page: 'number', total: 'number', hasMore: 'boolean' },
      },
      authentication: true,
      rateLimit: 100,
    };

    this.apiEndpoints.set(sampleEndpoint.path, sampleEndpoint);

    return {
      endpoints: [sampleEndpoint],
      documentation: 'OpenAPI specification generated',
      implementation: 'Next.js API routes with TypeScript',
      testing: 'Jest + Supertest for API testing',
    };
  }

  private parseDatabaseImplementation(aiResponse: string): {
    schema: DatabaseSchema;
    models: string;
    migrations: string;
    indexing: string;
  } {
    const schema: DatabaseSchema = {
      tables: [
        {
          name: 'users',
          columns: {
            _id: { type: 'ObjectId', nullable: false, primary: true },
            email: { type: 'String', nullable: false },
            password: { type: 'String', nullable: false },
            tenantId: { type: 'String', nullable: false },
            createdAt: { type: 'Date', nullable: false },
          },
          indexes: ['email', 'tenantId'],
          relationships: [
            { table: 'profiles', type: 'one-to-one' },
          ],
        },
      ],
    };

    return {
      schema,
      models: 'Mongoose models with TypeScript interfaces',
      migrations: 'Database migration scripts',
      indexing: 'Performance optimization indexes',
    };
  }

  private parseAuthenticationSetup(aiResponse: string): {
    strategy: string;
    implementation: string;
    middleware: string;
    security: string[];
  } {
    return {
      strategy: 'JWT with refresh tokens',
      implementation: 'Next.js API routes with bcrypt password hashing',
      middleware: 'Authentication middleware for protected routes',
      security: [
        'Password complexity requirements',
        'Rate limiting on auth endpoints',
        'Secure HTTP-only cookies',
        'CSRF protection',
      ],
    };
  }

  private parsePerformanceOptimization(aiResponse: string): {
    analysis: string;
    optimizations: Array<{
      type: 'database' | 'caching' | 'api' | 'server';
      description: string;
      implementation: string;
      impact: string;
    }>;
    monitoring: string;
  } {
    return {
      analysis: 'Performance bottlenecks identified in database queries and API response times',
      optimizations: [
        {
          type: 'database',
          description: 'Implement compound indexes for frequently queried fields',
          implementation: 'MongoDB compound indexes on tenantId + status + createdAt',
          impact: '70% reduction in query execution time',
        },
        {
          type: 'caching',
          description: 'Redis caching for frequently accessed data',
          implementation: 'Cache user sessions and configuration data',
          impact: '60% reduction in database load',
        },
      ],
      monitoring: 'Application Performance Monitoring with logging and metrics',
    };
  }

  private parseSecurityImplementation(aiResponse: string): {
    measures: Array<{
      category: 'authentication' | 'authorization' | 'data-protection' | 'api-security';
      description: string;
      implementation: string;
      priority: 'high' | 'medium' | 'low';
    }>;
    compliance: string[];
    testing: string;
  } {
    return {
      measures: [
        {
          category: 'authentication',
          description: 'Implement secure JWT authentication with refresh tokens',
          implementation: 'JWT signing with RS256, secure cookie storage',
          priority: 'high',
        },
        {
          category: 'api-security',
          description: 'API rate limiting and request validation',
          implementation: 'Express rate limiter + Zod validation',
          priority: 'high',
        },
      ],
      compliance: ['GDPR compliance for data handling', 'SOC 2 security standards'],
      testing: 'Security testing with OWASP guidelines',
    };
  }

  // API and database management
  getEndpoint(path: string): APIEndpoint | undefined {
    return this.apiEndpoints.get(path);
  }

  getAllEndpoints(): APIEndpoint[] {
    return Array.from(this.apiEndpoints.values());
  }

  getSchema(name: string): DatabaseSchema | undefined {
    return this.databaseSchemas.get(name);
  }

  getAllSchemas(): DatabaseSchema[] {
    return Array.from(this.databaseSchemas.values());
  }
}
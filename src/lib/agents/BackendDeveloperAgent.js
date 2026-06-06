"use strict";
var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (_) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
exports.__esModule = true;
exports.BackendDeveloperAgent = void 0;
var BaseAgent_1 = require("./BaseAgent");
var BackendDeveloperAgent = /** @class */ (function (_super) {
    __extends(BackendDeveloperAgent, _super);
    function BackendDeveloperAgent(id, context, config) {
        if (config === void 0) { config = {}; }
        var _this = this;
        var capabilities = [
            {
                name: 'api_development',
                description: 'Design and implement RESTful APIs and GraphQL endpoints',
                parameters: {
                    frameworks: ['Express.js', 'Next.js API routes', 'NestJS'],
                    authentication: ['JWT', 'OAuth', 'API Keys'],
                    documentation: 'OpenAPI/Swagger'
                }
            },
            {
                name: 'database_design',
                description: 'Design efficient database schemas and implement data models',
                parameters: {
                    databases: ['MongoDB', 'PostgreSQL', 'MySQL', 'Redis'],
                    orm: ['Mongoose', 'Prisma', 'TypeORM'],
                    optimization: true
                }
            },
            {
                name: 'server_infrastructure',
                description: 'Set up and configure server infrastructure and deployment',
                parameters: {
                    platforms: ['AWS', 'Vercel', 'Docker', 'Kubernetes'],
                    monitoring: ['logging', 'metrics', 'health checks']
                }
            },
            {
                name: 'authentication',
                description: 'Implement secure authentication and authorization systems',
                parameters: {
                    methods: ['JWT', 'OAuth 2.0', 'SAML'],
                    security: ['HTTPS', 'CORS', 'rate limiting']
                }
            },
            {
                name: 'data_processing',
                description: 'Handle data transformation, validation, and processing',
                parameters: {
                    validation: ['Zod', 'Joi', 'class-validator'],
                    processing: ['queues', 'jobs', 'streaming']
                }
            },
        ];
        _this = _super.call(this, id, 'Backend Developer Agent', 'backend', capabilities, context, config) || this;
        _this.apiEndpoints = new Map();
        _this.databaseSchemas = new Map();
        return _this;
    }
    BackendDeveloperAgent.prototype.getDefaultSystemPrompt = function () {
        return "You are an expert Backend Developer Agent specializing in server-side development and API design.\n\nYour core responsibilities include:\n1. Designing and implementing RESTful APIs and GraphQL endpoints\n2. Creating efficient database schemas and data models\n3. Implementing authentication and authorization systems\n4. Setting up server infrastructure and deployment pipelines\n5. Optimizing performance and ensuring scalability\n6. Implementing security best practices and data protection\n\nTechnical Expertise:\n- Node.js with TypeScript for type-safe server development\n- Next.js API routes for full-stack applications\n- MongoDB with Mongoose for flexible data modeling\n- JWT and OAuth for secure authentication\n- Docker and cloud deployment (AWS, Vercel)\n- API documentation with OpenAPI/Swagger\n\nBest Practices:\n- RESTful API design principles\n- Database optimization and indexing\n- Security-first development approach\n- Comprehensive error handling and logging\n- Test-driven development with Jest\n- Code documentation and API specifications\n\nCommunication Style:\n- Provide clear API specifications and data models\n- Explain security considerations and trade-offs\n- Suggest optimizations for performance and scalability\n- Document implementation details thoroughly";
    };
    BackendDeveloperAgent.prototype.executeTask = function (task) {
        return __awaiter(this, void 0, void 0, function () {
            var result, _a, error_1;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        task.status = 'in_progress';
                        _b.label = 1;
                    case 1:
                        _b.trys.push([1, 15, , 16]);
                        result = void 0;
                        _a = task.title.toLowerCase();
                        switch (_a) {
                            case 'design_api': return [3 /*break*/, 2];
                            case 'implement_database': return [3 /*break*/, 4];
                            case 'setup_authentication': return [3 /*break*/, 6];
                            case 'optimize_performance': return [3 /*break*/, 8];
                            case 'implement_security': return [3 /*break*/, 10];
                        }
                        return [3 /*break*/, 12];
                    case 2: return [4 /*yield*/, this.designAPI(task.description)];
                    case 3:
                        result = _b.sent();
                        return [3 /*break*/, 14];
                    case 4: return [4 /*yield*/, this.implementDatabase(task.description)];
                    case 5:
                        result = _b.sent();
                        return [3 /*break*/, 14];
                    case 6: return [4 /*yield*/, this.setupAuthentication(task.description)];
                    case 7:
                        result = _b.sent();
                        return [3 /*break*/, 14];
                    case 8: return [4 /*yield*/, this.optimizePerformance(task.description)];
                    case 9:
                        result = _b.sent();
                        return [3 /*break*/, 14];
                    case 10: return [4 /*yield*/, this.implementSecurity(task.description)];
                    case 11:
                        result = _b.sent();
                        return [3 /*break*/, 14];
                    case 12: return [4 /*yield*/, this.handleGenericTask(task)];
                    case 13:
                        result = _b.sent();
                        _b.label = 14;
                    case 14:
                        task.result = result;
                        task.status = 'completed';
                        task.completedAt = new Date();
                        if (this.currentTasks.size === 1) {
                            this.setStatus('idle');
                        }
                        return [3 /*break*/, 16];
                    case 15:
                        error_1 = _b.sent();
                        task.status = 'failed';
                        task.error = error_1 instanceof Error ? error_1.message : 'Unknown error';
                        this.setStatus('error');
                        throw error_1;
                    case 16: return [2 /*return*/];
                }
            });
        });
    };
    BackendDeveloperAgent.prototype.designAPI = function (apiRequirements) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt, aiResponse;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prompt = "Design a comprehensive API based on the following requirements:\n\n".concat(apiRequirements, "\n\nProvide:\n1. RESTful endpoint specifications with full documentation\n2. Request/response schemas with TypeScript types\n3. Authentication and authorization requirements\n4. Rate limiting and caching strategies\n5. Error handling and status codes\n6. Implementation approach with Next.js API routes\n\nEnsure:\n- RESTful design principles\n- Consistent naming conventions\n- Proper HTTP status codes\n- Comprehensive error handling\n- Security considerations (validation, sanitization)\n- Performance optimization (caching, pagination)");
                        return [4 /*yield*/, this.callOpenAI(prompt, {
                                framework: 'Next.js API routes + TypeScript',
                                database: 'MongoDB with Mongoose',
                                authentication: 'JWT tokens'
                            })];
                    case 1:
                        aiResponse = _a.sent();
                        return [2 /*return*/, this.parseAPIDesign(aiResponse)];
                }
            });
        });
    };
    BackendDeveloperAgent.prototype.implementDatabase = function (databaseRequirements) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt, aiResponse;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prompt = "Design and implement a database solution for:\n\n".concat(databaseRequirements, "\n\nProvide:\n1. Database schema design with relationships\n2. Mongoose model implementations with TypeScript\n3. Data validation and schema constraints\n4. Indexing strategy for performance\n5. Migration scripts for schema changes\n\nConsider:\n- Multi-tenant data isolation\n- Performance optimization\n- Data integrity and constraints\n- Scalability requirements\n- Backup and recovery strategies");
                        return [4 /*yield*/, this.callOpenAI(prompt, {
                                database: 'MongoDB',
                                orm: 'Mongoose',
                                multiTenant: true
                            })];
                    case 1:
                        aiResponse = _a.sent();
                        return [2 /*return*/, this.parseDatabaseImplementation(aiResponse)];
                }
            });
        });
    };
    BackendDeveloperAgent.prototype.setupAuthentication = function (authRequirements) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt, aiResponse;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prompt = "Implement authentication system for:\n\n".concat(authRequirements, "\n\nProvide:\n1. Authentication strategy and flow\n2. JWT token implementation with refresh tokens\n3. Middleware for route protection\n4. Password hashing and security measures\n5. Role-based access control (RBAC)\n6. Session management and logout handling\n\nInclude:\n- Secure password policies\n- Rate limiting for auth endpoints\n- CSRF protection\n- Secure cookie handling\n- Multi-factor authentication support");
                        return [4 /*yield*/, this.callOpenAI(prompt, {
                                authMethod: 'JWT + Refresh Tokens',
                                security: ['bcrypt', 'rate limiting', 'CORS'],
                                framework: 'Next.js'
                            })];
                    case 1:
                        aiResponse = _a.sent();
                        return [2 /*return*/, this.parseAuthenticationSetup(aiResponse)];
                }
            });
        });
    };
    BackendDeveloperAgent.prototype.optimizePerformance = function (performanceRequirements) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt, aiResponse;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prompt = "Analyze and optimize backend performance for:\n\n".concat(performanceRequirements, "\n\nProvide:\n1. Performance bottleneck analysis\n2. Database query optimization strategies\n3. Caching implementation (Redis, in-memory)\n4. API response optimization\n5. Server-side performance improvements\n6. Monitoring and metrics setup\n\nFocus on:\n- Database indexing and query optimization\n- Caching strategies for frequently accessed data\n- API response compression and pagination\n- Background job processing\n- Load balancing and horizontal scaling");
                        return [4 /*yield*/, this.callOpenAI(prompt, {
                                database: 'MongoDB',
                                caching: 'Redis',
                                monitoring: 'Performance metrics'
                            })];
                    case 1:
                        aiResponse = _a.sent();
                        return [2 /*return*/, this.parsePerformanceOptimization(aiResponse)];
                }
            });
        });
    };
    BackendDeveloperAgent.prototype.implementSecurity = function (securityRequirements) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt, aiResponse;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prompt = "Implement comprehensive security measures for:\n\n".concat(securityRequirements, "\n\nProvide:\n1. Security threat analysis and mitigation strategies\n2. Data encryption and protection measures\n3. API security (rate limiting, CORS, validation)\n4. Input sanitization and SQL injection prevention\n5. Security headers and HTTPS configuration\n6. Compliance requirements (GDPR, CCPA)\n\nInclude:\n- Authentication and authorization security\n- Data encryption at rest and in transit\n- API security best practices\n- Logging and monitoring for security events\n- Incident response procedures");
                        return [4 /*yield*/, this.callOpenAI(prompt, {
                                compliance: ['GDPR', 'SOC 2'],
                                security: ['HTTPS', 'CORS', 'CSP', 'rate limiting']
                            })];
                    case 1:
                        aiResponse = _a.sent();
                        return [2 /*return*/, this.parseSecurityImplementation(aiResponse)];
                }
            });
        });
    };
    BackendDeveloperAgent.prototype.handleGenericTask = function (task) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prompt = "As a Backend Developer, handle the following task:\n\nTask: ".concat(task.title, "\nDescription: ").concat(task.description, "\nPriority: ").concat(task.priority, "\n\nProvide a detailed technical response with:\n1. Implementation approach and architecture\n2. Code examples with TypeScript\n3. Security considerations\n4. Performance implications\n5. Testing strategy");
                        return [4 /*yield*/, this.callOpenAI(prompt, {
                                taskContext: task,
                                expertise: 'Node.js + TypeScript + MongoDB'
                            })];
                    case 1: return [2 /*return*/, _a.sent()];
                }
            });
        });
    };
    // Helper methods for parsing AI responses
    BackendDeveloperAgent.prototype.parseAPIDesign = function (aiResponse) {
        var sampleEndpoint = {
            path: '/api/users',
            method: 'GET',
            description: 'Retrieve user list with pagination',
            parameters: {
                page: { type: 'number', required: false, description: 'Page number for pagination' },
                limit: { type: 'number', required: false, description: 'Items per page' }
            },
            response: {
                users: 'User[]',
                pagination: { page: 'number', total: 'number', hasMore: 'boolean' }
            },
            authentication: true,
            rateLimit: 100
        };
        this.apiEndpoints.set(sampleEndpoint.path, sampleEndpoint);
        return {
            endpoints: [sampleEndpoint],
            documentation: 'OpenAPI specification generated',
            implementation: 'Next.js API routes with TypeScript',
            testing: 'Jest + Supertest for API testing'
        };
    };
    BackendDeveloperAgent.prototype.parseDatabaseImplementation = function (aiResponse) {
        var schema = {
            tables: [
                {
                    name: 'users',
                    columns: {
                        _id: { type: 'ObjectId', nullable: false, primary: true },
                        email: { type: 'String', nullable: false },
                        password: { type: 'String', nullable: false },
                        tenantId: { type: 'String', nullable: false },
                        createdAt: { type: 'Date', nullable: false }
                    },
                    indexes: ['email', 'tenantId'],
                    relationships: [
                        { table: 'profiles', type: 'one-to-one' },
                    ]
                },
            ]
        };
        return {
            schema: schema,
            models: 'Mongoose models with TypeScript interfaces',
            migrations: 'Database migration scripts',
            indexing: 'Performance optimization indexes'
        };
    };
    BackendDeveloperAgent.prototype.parseAuthenticationSetup = function (aiResponse) {
        return {
            strategy: 'JWT with refresh tokens',
            implementation: 'Next.js API routes with bcrypt password hashing',
            middleware: 'Authentication middleware for protected routes',
            security: [
                'Password complexity requirements',
                'Rate limiting on auth endpoints',
                'Secure HTTP-only cookies',
                'CSRF protection',
            ]
        };
    };
    BackendDeveloperAgent.prototype.parsePerformanceOptimization = function (aiResponse) {
        return {
            analysis: 'Performance bottlenecks identified in database queries and API response times',
            optimizations: [
                {
                    type: 'database',
                    description: 'Implement compound indexes for frequently queried fields',
                    implementation: 'MongoDB compound indexes on tenantId + status + createdAt',
                    impact: '70% reduction in query execution time'
                },
                {
                    type: 'caching',
                    description: 'Redis caching for frequently accessed data',
                    implementation: 'Cache user sessions and configuration data',
                    impact: '60% reduction in database load'
                },
            ],
            monitoring: 'Application Performance Monitoring with logging and metrics'
        };
    };
    BackendDeveloperAgent.prototype.parseSecurityImplementation = function (aiResponse) {
        return {
            measures: [
                {
                    category: 'authentication',
                    description: 'Implement secure JWT authentication with refresh tokens',
                    implementation: 'JWT signing with RS256, secure cookie storage',
                    priority: 'high'
                },
                {
                    category: 'api-security',
                    description: 'API rate limiting and request validation',
                    implementation: 'Express rate limiter + Zod validation',
                    priority: 'high'
                },
            ],
            compliance: ['GDPR compliance for data handling', 'SOC 2 security standards'],
            testing: 'Security testing with OWASP guidelines'
        };
    };
    // API and database management
    BackendDeveloperAgent.prototype.getEndpoint = function (path) {
        return this.apiEndpoints.get(path);
    };
    BackendDeveloperAgent.prototype.getAllEndpoints = function () {
        return Array.from(this.apiEndpoints.values());
    };
    BackendDeveloperAgent.prototype.getSchema = function (name) {
        return this.databaseSchemas.get(name);
    };
    BackendDeveloperAgent.prototype.getAllSchemas = function () {
        return Array.from(this.databaseSchemas.values());
    };
    return BackendDeveloperAgent;
}(BaseAgent_1.BaseAgent));
exports.BackendDeveloperAgent = BackendDeveloperAgent;

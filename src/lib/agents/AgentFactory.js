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
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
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
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
exports.__esModule = true;
exports.agentFactory = exports.AgentFactory = void 0;
var index_1 = require("./index");
var AgentFactory = /** @class */ (function () {
    function AgentFactory(config) {
        if (config === void 0) { config = {}; }
        this.activeAgents = new Map();
        this.agentCounter = 0;
        this.config = __assign({ model: 'gpt-4o-mini', temperature: 0.7, maxTokens: 2000, enableLogging: true, enableMetrics: true }, config);
        if (this.config.enableLogging) {
            console.log('🏭 AgentFactory initialized with OpenAI Agent SDK integration');
        }
    }
    /**
     * Get singleton instance of AgentFactory
     */
    AgentFactory.getInstance = function (config) {
        if (!AgentFactory.instance) {
            AgentFactory.instance = new AgentFactory(config);
        }
        return AgentFactory.instance;
    };
    /**
     * Create a specialized agent with OpenAI Agent SDK integration
     */
    AgentFactory.prototype.createAgent = function (type, options) {
        var _a, _b, _c, _d;
        return __awaiter(this, void 0, void 0, function () {
            var agentId, context, agentConfig, agent, _e, ResearchAgent, QAAgent, error_1;
            return __generator(this, function (_f) {
                switch (_f.label) {
                    case 0:
                        agentId = this.generateAgentId(type);
                        context = {
                            tenantId: options.tenantId,
                            projectId: options.projectId,
                            teamRole: options.teamRole,
                            workingDirectory: options.workingDirectory,
                            resources: options.resources
                        };
                        agentConfig = {
                            model: ((_a = options.customConfig) === null || _a === void 0 ? void 0 : _a.model) || this.config.model,
                            temperature: ((_b = options.customConfig) === null || _b === void 0 ? void 0 : _b.temperature) || this.config.temperature,
                            maxTokens: ((_c = options.customConfig) === null || _c === void 0 ? void 0 : _c.maxTokens) || this.config.maxTokens,
                            systemPrompt: (_d = options.customConfig) === null || _d === void 0 ? void 0 : _d.systemPrompt
                        };
                        _f.label = 1;
                    case 1:
                        _f.trys.push([1, 16, , 17]);
                        _e = type;
                        switch (_e) {
                            case 'project-manager': return [3 /*break*/, 2];
                            case 'frontend': return [3 /*break*/, 3];
                            case 'backend': return [3 /*break*/, 4];
                            case 'designer': return [3 /*break*/, 5];
                            case 'research': return [3 /*break*/, 7];
                            case 'social': return [3 /*break*/, 9];
                            case 'qa': return [3 /*break*/, 11];
                        }
                        return [3 /*break*/, 13];
                    case 2:
                        agent = new index_1.ProjectManagerAgent(agentId, context, agentConfig);
                        return [3 /*break*/, 14];
                    case 3:
                        agent = new index_1.FrontendDeveloperAgent(agentId, context, agentConfig);
                        return [3 /*break*/, 14];
                    case 4:
                        agent = new index_1.BackendDeveloperAgent(agentId, context, agentConfig);
                        return [3 /*break*/, 14];
                    case 5: return [4 /*yield*/, this.createStubAgent(agentId, 'designer', context, agentConfig)];
                    case 6:
                        // Stub implementation - will be created in the next phase
                        agent = _f.sent();
                        return [3 /*break*/, 14];
                    case 7: return [4 /*yield*/, Promise.resolve().then(function () { return require('./ResearchAgent'); })];
                    case 8:
                        ResearchAgent = (_f.sent()).ResearchAgent;
                        agent = new ResearchAgent(agentId, context, agentConfig);
                        return [3 /*break*/, 14];
                    case 9: return [4 /*yield*/, this.createStubAgent(agentId, 'social', context, agentConfig)];
                    case 10:
                        // Stub implementation - will be created in the next phase
                        agent = _f.sent();
                        return [3 /*break*/, 14];
                    case 11: return [4 /*yield*/, Promise.resolve().then(function () { return require('./QAAgent'); })];
                    case 12:
                        QAAgent = (_f.sent()).QAAgent;
                        agent = new QAAgent(agentId, 'QA Agent', [], context, agentConfig);
                        return [3 /*break*/, 14];
                    case 13: throw new Error("Unsupported agent type: ".concat(type));
                    case 14: 
                    // Initialize the agent
                    return [4 /*yield*/, agent.initialize()];
                    case 15:
                        // Initialize the agent
                        _f.sent();
                        // Store in active agents registry
                        this.activeAgents.set(agentId, agent);
                        if (this.config.enableLogging) {
                            console.log("\u2705 Created ".concat(type, " agent: ").concat(agentId, " for tenant: ").concat(options.tenantId));
                        }
                        if (this.config.enableMetrics) {
                            this.recordAgentCreation(type, options.tenantId);
                        }
                        return [2 /*return*/, agent];
                    case 16:
                        error_1 = _f.sent();
                        console.error("\u274C Failed to create ".concat(type, " agent:"), error_1);
                        throw new Error("Agent creation failed: ".concat(error_1 instanceof Error ? error_1.message : 'Unknown error'));
                    case 17: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Create a complete agent team for a project
     */
    AgentFactory.prototype.createAgentTeam = function (teamConfig) {
        return __awaiter(this, void 0, void 0, function () {
            var teamId, team, baseOptions, _a, i, agent, i, agent, i, agent, i, agent, i, agent, i, agent, totalAgents, error_2;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        teamId = "team_".concat(teamConfig.projectId, "_").concat(Date.now());
                        team = {
                            frontend: [],
                            backend: [],
                            designer: [],
                            research: [],
                            social: [],
                            qa: [],
                            teamId: teamId
                        };
                        _b.label = 1;
                    case 1:
                        _b.trys.push([1, 30, , 31]);
                        baseOptions = {
                            tenantId: teamConfig.tenantId,
                            projectId: teamConfig.projectId,
                            resources: teamConfig.sharedResources
                        };
                        if (!teamConfig.teamStructure.projectManager) return [3 /*break*/, 3];
                        _a = team;
                        return [4 /*yield*/, this.createAgent('project-manager', __assign(__assign({}, baseOptions), { teamRole: 'team-lead' }))];
                    case 2:
                        _a.projectManager = _b.sent();
                        _b.label = 3;
                    case 3:
                        i = 0;
                        _b.label = 4;
                    case 4:
                        if (!(i < teamConfig.teamStructure.frontend)) return [3 /*break*/, 7];
                        return [4 /*yield*/, this.createAgent('frontend', __assign(__assign({}, baseOptions), { teamRole: "frontend-dev-".concat(i + 1) }))];
                    case 5:
                        agent = _b.sent();
                        team.frontend.push(agent);
                        _b.label = 6;
                    case 6:
                        i++;
                        return [3 /*break*/, 4];
                    case 7:
                        i = 0;
                        _b.label = 8;
                    case 8:
                        if (!(i < teamConfig.teamStructure.backend)) return [3 /*break*/, 11];
                        return [4 /*yield*/, this.createAgent('backend', __assign(__assign({}, baseOptions), { teamRole: "backend-dev-".concat(i + 1) }))];
                    case 9:
                        agent = _b.sent();
                        team.backend.push(agent);
                        _b.label = 10;
                    case 10:
                        i++;
                        return [3 /*break*/, 8];
                    case 11:
                        i = 0;
                        _b.label = 12;
                    case 12:
                        if (!(i < teamConfig.teamStructure.designer)) return [3 /*break*/, 15];
                        return [4 /*yield*/, this.createAgent('designer', __assign(__assign({}, baseOptions), { teamRole: "designer-".concat(i + 1) }))];
                    case 13:
                        agent = _b.sent();
                        team.designer.push(agent);
                        _b.label = 14;
                    case 14:
                        i++;
                        return [3 /*break*/, 12];
                    case 15:
                        i = 0;
                        _b.label = 16;
                    case 16:
                        if (!(i < teamConfig.teamStructure.research)) return [3 /*break*/, 19];
                        return [4 /*yield*/, this.createAgent('research', __assign(__assign({}, baseOptions), { teamRole: "researcher-".concat(i + 1) }))];
                    case 17:
                        agent = _b.sent();
                        team.research.push(agent);
                        _b.label = 18;
                    case 18:
                        i++;
                        return [3 /*break*/, 16];
                    case 19:
                        i = 0;
                        _b.label = 20;
                    case 20:
                        if (!(i < teamConfig.teamStructure.social)) return [3 /*break*/, 23];
                        return [4 /*yield*/, this.createAgent('social', __assign(__assign({}, baseOptions), { teamRole: "social-manager-".concat(i + 1) }))];
                    case 21:
                        agent = _b.sent();
                        team.social.push(agent);
                        _b.label = 22;
                    case 22:
                        i++;
                        return [3 /*break*/, 20];
                    case 23:
                        i = 0;
                        _b.label = 24;
                    case 24:
                        if (!(i < teamConfig.teamStructure.qa)) return [3 /*break*/, 27];
                        return [4 /*yield*/, this.createAgent('qa', __assign(__assign({}, baseOptions), { teamRole: "qa-engineer-".concat(i + 1) }))];
                    case 25:
                        agent = _b.sent();
                        team.qa.push(agent);
                        _b.label = 26;
                    case 26:
                        i++;
                        return [3 /*break*/, 24];
                    case 27:
                        if (!team.projectManager) return [3 /*break*/, 29];
                        return [4 /*yield*/, this.setupTeamCommunication(team)];
                    case 28:
                        _b.sent();
                        _b.label = 29;
                    case 29:
                        if (this.config.enableLogging) {
                            totalAgents = Object.values(team).flat().length - 1;
                            console.log("\uD83D\uDE80 Created agent team ".concat(teamId, " with ").concat(totalAgents, " agents for project ").concat(teamConfig.projectId));
                        }
                        return [2 /*return*/, team];
                    case 30:
                        error_2 = _b.sent();
                        console.error("\u274C Failed to create agent team:", error_2);
                        throw new Error("Team creation failed: ".concat(error_2 instanceof Error ? error_2.message : 'Unknown error'));
                    case 31: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Get an active agent by ID
     */
    AgentFactory.prototype.getAgent = function (agentId) {
        return this.activeAgents.get(agentId);
    };
    /**
     * Get all active agents
     */
    AgentFactory.prototype.getAllAgents = function () {
        return Array.from(this.activeAgents.values());
    };
    /**
     * Get agents by type
     */
    AgentFactory.prototype.getAgentsByType = function (type) {
        return Array.from(this.activeAgents.values()).filter(function (agent) { return agent.type === type; });
    };
    /**
     * Get agents by tenant
     */
    AgentFactory.prototype.getAgentsByTenant = function (tenantId) {
        return Array.from(this.activeAgents.values()).filter(function (agent) { return agent.context.tenantId === tenantId; });
    };
    /**
     * Get agents by project
     */
    AgentFactory.prototype.getAgentsByProject = function (projectId) {
        return Array.from(this.activeAgents.values()).filter(function (agent) { return agent.context.projectId === projectId; });
    };
    /**
     * Shutdown and remove an agent
     */
    AgentFactory.prototype.removeAgent = function (agentId) {
        return __awaiter(this, void 0, void 0, function () {
            var agent;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        agent = this.activeAgents.get(agentId);
                        if (!agent) return [3 /*break*/, 2];
                        return [4 /*yield*/, agent.shutdown()];
                    case 1:
                        _a.sent();
                        this.activeAgents["delete"](agentId);
                        if (this.config.enableLogging) {
                            console.log("\uD83D\uDD25 Removed agent: ".concat(agentId));
                        }
                        _a.label = 2;
                    case 2: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Shutdown all agents for a tenant
     */
    AgentFactory.prototype.removeAgentsByTenant = function (tenantId) {
        return __awaiter(this, void 0, void 0, function () {
            var tenantAgents;
            var _this = this;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        tenantAgents = this.getAgentsByTenant(tenantId);
                        return [4 /*yield*/, Promise.all(tenantAgents.map(function (agent) { return _this.removeAgent(agent.id); }))];
                    case 1:
                        _a.sent();
                        if (this.config.enableLogging) {
                            console.log("\uD83D\uDD25 Removed ".concat(tenantAgents.length, " agents for tenant: ").concat(tenantId));
                        }
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Get factory statistics
     */
    AgentFactory.prototype.getStatistics = function () {
        var agents = this.getAllAgents();
        var agentsByType = {
            'project-manager': 0,
            'frontend': 0,
            'backend': 0,
            'designer': 0,
            'research': 0,
            'social': 0,
            'qa': 0
        };
        var agentsByTenant = {};
        var projectIds = new Set();
        agents.forEach(function (agent) {
            agentsByType[agent.type]++;
            var tenantId = agent.context.tenantId;
            agentsByTenant[tenantId] = (agentsByTenant[tenantId] || 0) + 1;
            if (agent.context.projectId) {
                projectIds.add(agent.context.projectId);
            }
        });
        return {
            totalAgents: agents.length,
            agentsByType: agentsByType,
            agentsByTenant: agentsByTenant,
            activeProjects: projectIds.size
        };
    };
    /**
     * Health check for all agents
     */
    AgentFactory.prototype.performHealthCheck = function () {
        return __awaiter(this, void 0, void 0, function () {
            var agents, healthChecks, healthy, unhealthy;
            var _this = this;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        agents = this.getAllAgents();
                        return [4 /*yield*/, Promise.all(agents.map(function (agent) { return __awaiter(_this, void 0, void 0, function () {
                                var health, error_3;
                                return __generator(this, function (_a) {
                                    switch (_a.label) {
                                        case 0:
                                            _a.trys.push([0, 2, , 3]);
                                            return [4 /*yield*/, agent.healthCheck()];
                                        case 1:
                                            health = _a.sent();
                                            return [2 /*return*/, {
                                                    agentId: agent.id,
                                                    type: agent.type,
                                                    status: health.status,
                                                    lastActivity: health.lastActivity,
                                                    healthy: health.status === 'active' || health.status === 'idle'
                                                }];
                                        case 2:
                                            error_3 = _a.sent();
                                            return [2 /*return*/, {
                                                    agentId: agent.id,
                                                    type: agent.type,
                                                    status: 'error',
                                                    lastActivity: new Date(),
                                                    healthy: false
                                                }];
                                        case 3: return [2 /*return*/];
                                    }
                                });
                            }); }))];
                    case 1:
                        healthChecks = _a.sent();
                        healthy = healthChecks.filter(function (check) { return check.healthy; }).length;
                        unhealthy = healthChecks.length - healthy;
                        return [2 /*return*/, {
                                healthy: healthy,
                                unhealthy: unhealthy,
                                details: healthChecks.map(function (check) { return ({
                                    agentId: check.agentId,
                                    type: check.type,
                                    status: check.status,
                                    lastActivity: check.lastActivity
                                }); })
                            }];
                }
            });
        });
    };
    // Private helper methods
    AgentFactory.prototype.generateAgentId = function (type) {
        return "agent_".concat(type, "_").concat(String(++this.agentCounter).padStart(3, '0'), "_").concat(Date.now());
    };
    AgentFactory.prototype.createStubAgent = function (id, type, context, config) {
        return __awaiter(this, void 0, void 0, function () {
            var StubAgent, stubCapabilities;
            return __generator(this, function (_a) {
                StubAgent = /** @class */ (function (_super) {
                    __extends(StubAgent, _super);
                    // Create a basic stub agent that extends BaseAgent
                    // This will be replaced with full implementations in future tasks
                    function StubAgent() {
                        return _super !== null && _super.apply(this, arguments) || this;
                    }
                    StubAgent.prototype.getDefaultSystemPrompt = function () {
                        return "You are a ".concat(type, " agent. This is a stub implementation that will be enhanced with full capabilities in future development phases.");
                    };
                    StubAgent.prototype.executeTask = function (task) {
                        return __awaiter(this, void 0, void 0, function () {
                            return __generator(this, function (_a) {
                                switch (_a.label) {
                                    case 0:
                                        task.status = 'in_progress';
                                        // Simulate some work
                                        return [4 /*yield*/, new Promise(function (resolve) { return setTimeout(resolve, 1000); })];
                                    case 1:
                                        // Simulate some work
                                        _a.sent();
                                        task.result = "Stub implementation completed for ".concat(type, " agent task: ").concat(task.title);
                                        task.status = 'completed';
                                        task.completedAt = new Date();
                                        if (this.currentTasks.size === 1) {
                                            this.setStatus('idle');
                                        }
                                        return [2 /*return*/];
                                }
                            });
                        });
                    };
                    return StubAgent;
                }(index_1.BaseAgent));
                stubCapabilities = this.getStubCapabilities(type);
                return [2 /*return*/, new StubAgent(id, "".concat(type.charAt(0).toUpperCase() + type.slice(1), " Agent (Stub)"), type, stubCapabilities, context, config)];
            });
        });
    };
    AgentFactory.prototype.getStubCapabilities = function (type) {
        var capabilityMap = {
            'designer': [
                { name: 'ui_design', description: 'Create user interface designs and mockups' },
                { name: 'prototyping', description: 'Build interactive prototypes' },
                { name: 'visual_assets', description: 'Create visual assets and graphics' },
            ],
            'research': [
                { name: 'market_analysis', description: 'Conduct market research and analysis' },
                { name: 'trend_analysis', description: 'Analyze industry trends and patterns' },
                { name: 'competitive_research', description: 'Research competitors and market positioning' },
            ],
            'social': [
                { name: 'content_creation', description: 'Create social media content' },
                { name: 'social_scheduling', description: 'Schedule and manage social media posts' },
                { name: 'engagement_monitoring', description: 'Monitor social media engagement' },
            ],
            'project-manager': [],
            'frontend': [],
            'backend': []
        };
        return capabilityMap[type];
    };
    AgentFactory.prototype.setupTeamCommunication = function (team) {
        return __awaiter(this, void 0, void 0, function () {
            var allAgents, allTeamAgents;
            return __generator(this, function (_a) {
                // Set up communication channels between team members
                // In a real implementation, this would establish message routing
                if (team.projectManager) {
                    allAgents = __spreadArray(__spreadArray(__spreadArray(__spreadArray(__spreadArray([], team.frontend, true), team.backend, true), team.designer, true), team.research, true), team.social, true);
                    allTeamAgents = __spreadArray(__spreadArray(__spreadArray(__spreadArray(__spreadArray(__spreadArray([], team.frontend, true), team.backend, true), team.designer, true), team.research, true), team.social, true), team.qa, true);
                    allTeamAgents.forEach(function (agent) {
                        if (team.projectManager && 'addTeamMember' in team.projectManager) {
                            team.projectManager.addTeamMember(agent.id);
                        }
                    });
                }
                return [2 /*return*/];
            });
        });
    };
    AgentFactory.prototype.recordAgentCreation = function (type, tenantId) {
        // In a real implementation, this would send metrics to a monitoring service
        if (this.config.enableMetrics) {
            console.log("\uD83D\uDCCA Metric: Agent created - Type: ".concat(type, ", Tenant: ").concat(tenantId, ", Timestamp: ").concat(new Date().toISOString()));
        }
    };
    return AgentFactory;
}());
exports.AgentFactory = AgentFactory;
// Export a default instance for convenience
exports.agentFactory = AgentFactory.getInstance();

"use strict";
// Client-side agent management (safe for browser environment)
// This manages agent data without importing server-side agent classes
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
exports.__esModule = true;
exports.clientAgentManager = exports.ClientAgentManager = void 0;
var ClientAgentManager = /** @class */ (function () {
    function ClientAgentManager() {
        this.agents = new Map();
    }
    ClientAgentManager.getInstance = function () {
        if (!ClientAgentManager.instance) {
            ClientAgentManager.instance = new ClientAgentManager();
        }
        return ClientAgentManager.instance;
    };
    /**
     * Load agents from server API
     */
    ClientAgentManager.prototype.loadAgents = function () {
        return __awaiter(this, void 0, void 0, function () {
            var response, errorText, data, agentsArray, error_1;
            var _this = this;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 5, , 6]);
                        console.log('🚀 ClientAgentManager: Fetching agents from /api/agents...');
                        return [4 /*yield*/, fetch('/api/agents')];
                    case 1:
                        response = _a.sent();
                        console.log('📡 ClientAgentManager: Response status:', response.status);
                        if (!!response.ok) return [3 /*break*/, 3];
                        return [4 /*yield*/, response.text()];
                    case 2:
                        errorText = _a.sent();
                        console.error('❌ ClientAgentManager: API error:', response.status, errorText);
                        throw new Error("Failed to fetch agents: ".concat(response.status, " ").concat(errorText));
                    case 3: return [4 /*yield*/, response.json()];
                    case 4:
                        data = _a.sent();
                        console.log('📊 ClientAgentManager: Raw response data:', data);
                        agentsArray = void 0;
                        if (Array.isArray(data)) {
                            agentsArray = data;
                            console.log('✅ ClientAgentManager: Data is array, using directly');
                        }
                        else if (data.agents && Array.isArray(data.agents)) {
                            agentsArray = data.agents;
                            console.log('✅ ClientAgentManager: Using data.agents array');
                        }
                        else {
                            console.warn('⚠️ ClientAgentManager: Unexpected response format:', data);
                            agentsArray = [];
                        }
                        console.log('📊 ClientAgentManager: Processing', agentsArray.length, 'agents');
                        // Update local cache
                        this.agents.clear();
                        agentsArray.forEach(function (agent, index) {
                            console.log("\uD83D\uDD04 ClientAgentManager: Caching agent ".concat(index + 1, ":"), agent.name || agent.id);
                            _this.agents.set(agent.id, agent);
                        });
                        console.log('✅ ClientAgentManager: Successfully loaded', agentsArray.length, 'agents');
                        return [2 /*return*/, agentsArray];
                    case 5:
                        error_1 = _a.sent();
                        console.error('❌ ClientAgentManager: Failed to load agents:', error_1);
                        return [2 /*return*/, []];
                    case 6: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Create a new agent via API
     */
    ClientAgentManager.prototype.createAgent = function (type, options) {
        return __awaiter(this, void 0, void 0, function () {
            var response, errorData, data, agent, error_2;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 5, , 6]);
                        return [4 /*yield*/, fetch('/api/agents/create', {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json'
                                },
                                body: JSON.stringify(__assign({ type: type }, options))
                            })];
                    case 1:
                        response = _a.sent();
                        if (!!response.ok) return [3 /*break*/, 3];
                        return [4 /*yield*/, response.json()];
                    case 2:
                        errorData = _a.sent();
                        throw new Error(errorData.error || 'Failed to create agent');
                    case 3: return [4 /*yield*/, response.json()];
                    case 4:
                        data = _a.sent();
                        agent = data.agent;
                        this.agents.set(agent.id, agent);
                        return [2 /*return*/, agent];
                    case 5:
                        error_2 = _a.sent();
                        console.error('Failed to create agent:', error_2);
                        throw error_2;
                    case 6: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Update agent via API
     */
    ClientAgentManager.prototype.updateAgent = function (agentId, updates) {
        return __awaiter(this, void 0, void 0, function () {
            var response, agent, error_3;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 3, , 4]);
                        return [4 /*yield*/, fetch("/api/agents/agent/".concat(agentId), {
                                method: 'PATCH',
                                headers: {
                                    'Content-Type': 'application/json'
                                },
                                body: JSON.stringify(updates)
                            })];
                    case 1:
                        response = _a.sent();
                        if (!response.ok) {
                            throw new Error('Failed to update agent');
                        }
                        return [4 /*yield*/, response.json()];
                    case 2:
                        agent = _a.sent();
                        this.agents.set(agent.id, agent);
                        return [2 /*return*/, agent];
                    case 3:
                        error_3 = _a.sent();
                        console.error('Failed to update agent:', error_3);
                        throw error_3;
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Remove agent via API
     */
    ClientAgentManager.prototype.removeAgent = function (agentId) {
        return __awaiter(this, void 0, void 0, function () {
            var response, error_4;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, fetch("/api/agents/agent/".concat(agentId), {
                                method: 'DELETE'
                            })];
                    case 1:
                        response = _a.sent();
                        if (!response.ok) {
                            throw new Error('Failed to remove agent');
                        }
                        this.agents["delete"](agentId);
                        return [3 /*break*/, 3];
                    case 2:
                        error_4 = _a.sent();
                        console.error('Failed to remove agent:', error_4);
                        throw error_4;
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Get all agents from cache
     */
    ClientAgentManager.prototype.getAllAgents = function () {
        return Array.from(this.agents.values());
    };
    /**
     * Get agent by ID from cache
     */
    ClientAgentManager.prototype.getAgent = function (agentId) {
        return this.agents.get(agentId);
    };
    /**
     * Get agents by type from cache
     */
    ClientAgentManager.prototype.getAgentsByType = function (type) {
        return Array.from(this.agents.values()).filter(function (agent) { return agent.type === type; });
    };
    /**
     * Get agents by tenant from cache
     */
    ClientAgentManager.prototype.getAgentsByTenant = function (tenantId) {
        return Array.from(this.agents.values()).filter(function (agent) { return agent.tenantId === tenantId; });
    };
    /**
     * Get agents by project from cache
     */
    ClientAgentManager.prototype.getAgentsByProject = function (projectId) {
        return Array.from(this.agents.values()).filter(function (agent) { return agent.metadata.projectId === projectId; });
    };
    /**
     * Get statistics from cached data
     */
    ClientAgentManager.prototype.getStatistics = function () {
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
            var tenantId = agent.tenantId;
            if (tenantId) {
                agentsByTenant[tenantId] = (agentsByTenant[tenantId] || 0) + 1;
            }
            if (agent.metadata.projectId) {
                projectIds.add(agent.metadata.projectId);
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
     * Update local agent data (for real-time updates)
     */
    ClientAgentManager.prototype.updateLocalAgent = function (agentId, updates) {
        var agent = this.agents.get(agentId);
        if (agent) {
            var updatedAgent = __assign(__assign({}, agent), updates);
            this.agents.set(agentId, updatedAgent);
        }
    };
    /**
     * Add agent to local cache (for real-time updates)
     */
    ClientAgentManager.prototype.addLocalAgent = function (agent) {
        this.agents.set(agent.id, agent);
    };
    return ClientAgentManager;
}());
exports.ClientAgentManager = ClientAgentManager;
// Export a default instance for convenience
exports.clientAgentManager = ClientAgentManager.getInstance();

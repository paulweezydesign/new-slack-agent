"use strict";
/**
 * Basic Agent System Usage Examples
 *
 * This file demonstrates the fundamental operations of the Agent System.
 * Run with: npx tsx examples/basic-usage.ts
 */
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
exports.example6_MultiTenant = exports.example5_HealthMonitoring = exports.example4_AgentCommunication = exports.example3_TeamCreation = exports.example2_TaskExecution = exports.example1_SingleAgent = void 0;
var AgentFactory_1 = require("../src/lib/agents/AgentFactory");
// Example 1: Creating and using a single agent
function example1_SingleAgent() {
    return __awaiter(this, void 0, void 0, function () {
        var factory, projectManager;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    console.log('\n🔧 Example 1: Creating a Single Agent');
                    console.log('=====================================');
                    factory = AgentFactory_1.AgentFactory.getInstance({
                        model: 'gpt-4o-mini',
                        temperature: 0.7,
                        enableLogging: false
                    });
                    return [4 /*yield*/, factory.createAgent('project-manager', {
                            tenantId: 'example-company',
                            projectId: 'demo-project',
                            teamRole: 'lead'
                        })];
                case 1:
                    projectManager = _a.sent();
                    console.log("\u2705 Created: ".concat(projectManager.name));
                    console.log("\uD83D\uDCCB Agent ID: ".concat(projectManager.id));
                    console.log("\uD83C\uDFF7\uFE0F  Agent Type: ".concat(projectManager.type));
                    console.log("\uD83D\uDCCA Status: ".concat(projectManager.status));
                    // Check agent capabilities
                    console.log('\n📋 Available Capabilities:');
                    projectManager.capabilities.forEach(function (cap) {
                        console.log("  \u2022 ".concat(cap.name, ": ").concat(cap.description));
                    });
                    // Clean up
                    return [4 /*yield*/, factory.removeAgent(projectManager.id)];
                case 2:
                    // Clean up
                    _a.sent();
                    console.log('\n🧹 Agent removed successfully');
                    return [2 /*return*/];
            }
        });
    });
}
exports.example1_SingleAgent = example1_SingleAgent;
// Example 2: Task assignment and execution
function example2_TaskExecution() {
    return __awaiter(this, void 0, void 0, function () {
        var factory, frontendDev, task, taskResult;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    console.log('\n🎯 Example 2: Task Assignment and Execution');
                    console.log('============================================');
                    factory = AgentFactory_1.AgentFactory.getInstance();
                    return [4 /*yield*/, factory.createAgent('frontend', {
                            tenantId: 'example-company',
                            projectId: 'task-demo'
                        })];
                case 1:
                    frontendDev = _a.sent();
                    console.log("\u2705 Created: ".concat(frontendDev.name));
                    task = {
                        id: 'login-component',
                        title: 'create_component',
                        description: 'Create a responsive login component with form validation',
                        priority: 'high'
                    };
                    console.log('\n📋 Assigning task...');
                    return [4 /*yield*/, frontendDev.assignTask(task)];
                case 2:
                    _a.sent();
                    return [4 /*yield*/, frontendDev.getTaskStatus('login-component')];
                case 3:
                    taskResult = _a.sent();
                    console.log("\uD83D\uDCCA Task Status: ".concat(taskResult === null || taskResult === void 0 ? void 0 : taskResult.status));
                    console.log("\u23F0 Assigned At: ".concat(taskResult === null || taskResult === void 0 ? void 0 : taskResult.assignedAt));
                    console.log("\u2705 Completed At: ".concat(taskResult === null || taskResult === void 0 ? void 0 : taskResult.completedAt));
                    if (taskResult === null || taskResult === void 0 ? void 0 : taskResult.result) {
                        console.log('🎉 Task Result:', JSON.stringify(taskResult.result, null, 2));
                    }
                    // Clean up
                    return [4 /*yield*/, factory.removeAgent(frontendDev.id)];
                case 4:
                    // Clean up
                    _a.sent();
                    console.log('\n🧹 Cleanup completed');
                    return [2 /*return*/];
            }
        });
    });
}
exports.example2_TaskExecution = example2_TaskExecution;
// Example 3: Creating and managing a development team
function example3_TeamCreation() {
    var _a;
    return __awaiter(this, void 0, void 0, function () {
        var factory, team, allMembers, stats;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    console.log('\n👥 Example 3: Development Team Creation');
                    console.log('======================================');
                    factory = AgentFactory_1.AgentFactory.getInstance();
                    return [4 /*yield*/, factory.createAgentTeam({
                            projectId: 'team-demo',
                            tenantId: 'startup-inc',
                            teamStructure: {
                                projectManager: true,
                                frontend: 2,
                                backend: 1,
                                designer: 1,
                                research: 1,
                                social: 0,
                                qa: 1
                            },
                            sharedResources: {
                                repository: 'https://github.com/startup-inc/new-app',
                                designSystem: 'https://figma.com/startup-design-system',
                                apiBaseUrl: 'https://api.startup-inc.com'
                            }
                        })];
                case 1:
                    team = _b.sent();
                    console.log('🎉 Team created successfully!');
                    console.log("\uD83D\uDC64 Project Manager: ".concat(((_a = team.projectManager) === null || _a === void 0 ? void 0 : _a.name) || 'None'));
                    console.log("\uD83D\uDCBB Frontend Developers: ".concat(team.frontend.length));
                    console.log("\u2699\uFE0F  Backend Developers: ".concat(team.backend.length));
                    console.log("\uD83C\uDFA8 Designers: ".concat(team.designer.length));
                    console.log("\uD83D\uDD0D Researchers: ".concat(team.research.length));
                    console.log("\uD83D\uDCF1 Social Media Managers: ".concat(team.social.length));
                    console.log("\uD83E\uDDEA QA Engineers: ".concat(team.qa.length));
                    // Show team member details
                    console.log('\n👥 Team Member Details:');
                    allMembers = __spreadArray(__spreadArray(__spreadArray(__spreadArray(__spreadArray(__spreadArray(__spreadArray([], (team.projectManager ? [team.projectManager] : []), true), team.frontend, true), team.backend, true), team.designer, true), team.research, true), team.social, true), team.qa, true);
                    allMembers.forEach(function (member, index) {
                        console.log("  ".concat(index + 1, ". ").concat(member.name, " (").concat(member.id, ")"));
                        console.log("     Type: ".concat(member.type, ", Status: ").concat(member.status));
                        console.log("     Tenant: ".concat(member.context.tenantId));
                    });
                    stats = factory.getStatistics();
                    console.log('\n📊 Factory Statistics:');
                    console.log("  Total Agents: ".concat(stats.totalAgents));
                    console.log("  Active Projects: ".concat(stats.activeProjects));
                    console.log("  Agents by Type:", stats.agentsByType);
                    // Clean up the entire team
                    return [4 /*yield*/, factory.removeAgentsByTenant('startup-inc')];
                case 2:
                    // Clean up the entire team
                    _b.sent();
                    console.log('\n🧹 Team removed successfully');
                    return [2 /*return*/];
            }
        });
    });
}
exports.example3_TeamCreation = example3_TeamCreation;
// Example 4: Inter-agent communication
function example4_AgentCommunication() {
    return __awaiter(this, void 0, void 0, function () {
        var factory, pm, frontend, backend;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    console.log('\n💬 Example 4: Agent Communication');
                    console.log('=================================');
                    factory = AgentFactory_1.AgentFactory.getInstance();
                    return [4 /*yield*/, factory.createAgent('project-manager', {
                            tenantId: 'comm-demo',
                            projectId: 'communication-test'
                        })];
                case 1:
                    pm = _a.sent();
                    return [4 /*yield*/, factory.createAgent('frontend', {
                            tenantId: 'comm-demo',
                            projectId: 'communication-test'
                        })];
                case 2:
                    frontend = _a.sent();
                    return [4 /*yield*/, factory.createAgent('backend', {
                            tenantId: 'comm-demo',
                            projectId: 'communication-test'
                        })];
                case 3:
                    backend = _a.sent();
                    console.log('✅ Communication team created');
                    // Project manager sends individual messages
                    console.log('\n📤 Sending individual messages...');
                    return [4 /*yield*/, pm.sendMessage(frontend.id, 'Please focus on the dashboard component today')];
                case 4:
                    _a.sent();
                    return [4 /*yield*/, pm.sendMessage(backend.id, 'Prepare the user API endpoints')];
                case 5:
                    _a.sent();
                    // Agents receive messages
                    return [4 /*yield*/, frontend.receiveMessage(pm.id, 'Dashboard component priority noted')];
                case 6:
                    // Agents receive messages
                    _a.sent();
                    return [4 /*yield*/, backend.receiveMessage(pm.id, 'User API endpoints will be ready by EOD')];
                case 7:
                    _a.sent();
                    // Project manager broadcasts to everyone
                    console.log('📢 Broadcasting team message...');
                    return [4 /*yield*/, pm.broadcastMessage('Team standup meeting at 2 PM today')];
                case 8:
                    _a.sent();
                    console.log('✅ Communication examples completed');
                    // Clean up
                    return [4 /*yield*/, factory.removeAgentsByTenant('comm-demo')];
                case 9:
                    // Clean up
                    _a.sent();
                    console.log('🧹 Communication team cleaned up');
                    return [2 /*return*/];
            }
        });
    });
}
exports.example4_AgentCommunication = example4_AgentCommunication;
// Example 5: Health monitoring and error handling
function example5_HealthMonitoring() {
    return __awaiter(this, void 0, void 0, function () {
        var factory, agents, _i, agents_1, agent, health, factoryHealth, error_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    console.log('\n🏥 Example 5: Health Monitoring');
                    console.log('===============================');
                    factory = AgentFactory_1.AgentFactory.getInstance();
                    return [4 /*yield*/, Promise.all([
                            factory.createAgent('project-manager', { tenantId: 'health-demo' }),
                            factory.createAgent('frontend', { tenantId: 'health-demo' }),
                            factory.createAgent('backend', { tenantId: 'health-demo' }),
                        ])];
                case 1:
                    agents = _a.sent();
                    console.log("\u2705 Created ".concat(agents.length, " agents for health monitoring"));
                    // Check individual agent health
                    console.log('\n🔍 Individual Agent Health Checks:');
                    _i = 0, agents_1 = agents;
                    _a.label = 2;
                case 2:
                    if (!(_i < agents_1.length)) return [3 /*break*/, 5];
                    agent = agents_1[_i];
                    return [4 /*yield*/, agent.healthCheck()];
                case 3:
                    health = _a.sent();
                    console.log("  ".concat(agent.name, ":"));
                    console.log("    Status: ".concat(health.status));
                    console.log("    Active Tasks: ".concat(health.activeTasks));
                    console.log("    Queued Messages: ".concat(health.queuedMessages));
                    console.log("    Last Activity: ".concat(health.lastActivity));
                    _a.label = 4;
                case 4:
                    _i++;
                    return [3 /*break*/, 2];
                case 5:
                    // Perform factory-wide health check
                    console.log('\n🏥 Factory-wide Health Check:');
                    return [4 /*yield*/, factory.performHealthCheck()];
                case 6:
                    factoryHealth = _a.sent();
                    console.log("  Healthy Agents: ".concat(factoryHealth.healthy));
                    console.log("  Unhealthy Agents: ".concat(factoryHealth.unhealthy));
                    console.log("  Total Checked: ".concat(factoryHealth.details.length));
                    // Show detailed health information
                    console.log('\n📋 Detailed Health Report:');
                    factoryHealth.details.forEach(function (detail, index) {
                        console.log("  ".concat(index + 1, ". Agent ").concat(detail.agentId, ":"));
                        console.log("     Type: ".concat(detail.type, ", Status: ").concat(detail.status));
                        console.log("     Last Activity: ".concat(detail.lastActivity));
                    });
                    // Test error handling with a failing task
                    console.log('\n⚠️  Testing Error Handling:');
                    _a.label = 7;
                case 7:
                    _a.trys.push([7, 9, , 10]);
                    // This will create an error because 'invalid-type' is not supported
                    return [4 /*yield*/, factory.createAgent('invalid-type', { tenantId: 'error-test' })];
                case 8:
                    // This will create an error because 'invalid-type' is not supported
                    _a.sent();
                    return [3 /*break*/, 10];
                case 9:
                    error_1 = _a.sent();
                    console.log("\u2705 Error properly caught: ".concat(error_1 instanceof Error ? error_1.message : 'Unknown error'));
                    return [3 /*break*/, 10];
                case 10: 
                // Clean up
                return [4 /*yield*/, factory.removeAgentsByTenant('health-demo')];
                case 11:
                    // Clean up
                    _a.sent();
                    console.log('\n🧹 Health monitoring demo cleaned up');
                    return [2 /*return*/];
            }
        });
    });
}
exports.example5_HealthMonitoring = example5_HealthMonitoring;
// Example 6: Multi-tenant operations
function example6_MultiTenant() {
    return __awaiter(this, void 0, void 0, function () {
        var factory, companyA_PM, companyA_Dev, companyB_PM, companyB_Dev, companyAAgents, companyBAgents, alphaProject, betaProject, remainingAgents;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    console.log('\n🏢 Example 6: Multi-Tenant Operations');
                    console.log('====================================');
                    factory = AgentFactory_1.AgentFactory.getInstance();
                    // Create agents for different tenants
                    console.log('👥 Creating agents for different tenants...');
                    return [4 /*yield*/, factory.createAgent('project-manager', {
                            tenantId: 'company-a',
                            projectId: 'project-alpha'
                        })];
                case 1:
                    companyA_PM = _a.sent();
                    return [4 /*yield*/, factory.createAgent('frontend', {
                            tenantId: 'company-a',
                            projectId: 'project-alpha'
                        })];
                case 2:
                    companyA_Dev = _a.sent();
                    return [4 /*yield*/, factory.createAgent('project-manager', {
                            tenantId: 'company-b',
                            projectId: 'project-beta'
                        })];
                case 3:
                    companyB_PM = _a.sent();
                    return [4 /*yield*/, factory.createAgent('backend', {
                            tenantId: 'company-b',
                            projectId: 'project-beta'
                        })];
                case 4:
                    companyB_Dev = _a.sent();
                    console.log('✅ Multi-tenant agents created');
                    // Show tenant isolation
                    console.log('\n🔒 Tenant Isolation:');
                    companyAAgents = factory.getAgentsByTenant('company-a');
                    companyBAgents = factory.getAgentsByTenant('company-b');
                    console.log("  Company A agents: ".concat(companyAAgents.length));
                    companyAAgents.forEach(function (agent) {
                        console.log("    - ".concat(agent.name, " (").concat(agent.type, ")"));
                    });
                    console.log("  Company B agents: ".concat(companyBAgents.length));
                    companyBAgents.forEach(function (agent) {
                        console.log("    - ".concat(agent.name, " (").concat(agent.type, ")"));
                    });
                    // Show project-based filtering
                    console.log('\n📁 Project-based Filtering:');
                    alphaProject = factory.getAgentsByProject('project-alpha');
                    betaProject = factory.getAgentsByProject('project-beta');
                    console.log("  Project Alpha agents: ".concat(alphaProject.length));
                    console.log("  Project Beta agents: ".concat(betaProject.length));
                    // Selective cleanup - remove only Company A
                    console.log('\n🧹 Selective Cleanup (removing Company A only):');
                    return [4 /*yield*/, factory.removeAgentsByTenant('company-a')];
                case 5:
                    _a.sent();
                    remainingAgents = factory.getAllAgents();
                    console.log("  Remaining agents: ".concat(remainingAgents.length));
                    console.log("  All belong to Company B: ".concat(remainingAgents.every(function (a) { return a.context.tenantId === 'company-b'; })));
                    // Final cleanup
                    return [4 /*yield*/, factory.removeAgentsByTenant('company-b')];
                case 6:
                    // Final cleanup
                    _a.sent();
                    console.log('🧹 Multi-tenant demo fully cleaned up');
                    return [2 /*return*/];
            }
        });
    });
}
exports.example6_MultiTenant = example6_MultiTenant;
// Main execution function
function runAllExamples() {
    return __awaiter(this, void 0, void 0, function () {
        var error_2;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    console.log('🚀 Agent System Examples');
                    console.log('========================');
                    console.log('This demo showcases the core functionality of the Agent System.\n');
                    _a.label = 1;
                case 1:
                    _a.trys.push([1, 8, , 9]);
                    return [4 /*yield*/, example1_SingleAgent()];
                case 2:
                    _a.sent();
                    return [4 /*yield*/, example2_TaskExecution()];
                case 3:
                    _a.sent();
                    return [4 /*yield*/, example3_TeamCreation()];
                case 4:
                    _a.sent();
                    return [4 /*yield*/, example4_AgentCommunication()];
                case 5:
                    _a.sent();
                    return [4 /*yield*/, example5_HealthMonitoring()];
                case 6:
                    _a.sent();
                    return [4 /*yield*/, example6_MultiTenant()];
                case 7:
                    _a.sent();
                    console.log('\n🎉 All examples completed successfully!');
                    console.log('\n📚 Next Steps:');
                    console.log('  1. Read docs/agent-system.md for detailed API documentation');
                    console.log('  2. Check docs/quick-start.md for more tutorials');
                    console.log('  3. Explore the test files for advanced usage patterns');
                    console.log('  4. Build your own agent workflows!');
                    return [3 /*break*/, 9];
                case 8:
                    error_2 = _a.sent();
                    console.error('\n❌ Error running examples:', error_2);
                    process.exit(1);
                    return [3 /*break*/, 9];
                case 9: return [2 /*return*/];
            }
        });
    });
}
// Run all examples if this file is executed directly
if (require.main === module) {
    runAllExamples()["catch"](console.error);
}

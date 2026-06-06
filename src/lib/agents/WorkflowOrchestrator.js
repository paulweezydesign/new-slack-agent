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
exports.__esModule = true;
exports.workflowOrchestrator = exports.MultiAgentWorkflowOrchestrator = exports.WorkflowStatus = exports.CollaborationAction = exports.TaskPriority = exports.WorkflowTaskStatus = void 0;
var events_1 = require("events");
var AgentCommunication_1 = require("./AgentCommunication");
var WorkflowTaskStatus;
(function (WorkflowTaskStatus) {
    WorkflowTaskStatus["PENDING"] = "pending";
    WorkflowTaskStatus["WAITING_FOR_DEPENDENCIES"] = "waiting_for_dependencies";
    WorkflowTaskStatus["READY"] = "ready";
    WorkflowTaskStatus["ASSIGNED"] = "assigned";
    WorkflowTaskStatus["IN_PROGRESS"] = "in_progress";
    WorkflowTaskStatus["COMPLETED"] = "completed";
    WorkflowTaskStatus["FAILED"] = "failed";
    WorkflowTaskStatus["CANCELLED"] = "cancelled";
    WorkflowTaskStatus["RETRY"] = "retry";
})(WorkflowTaskStatus = exports.WorkflowTaskStatus || (exports.WorkflowTaskStatus = {}));
var TaskPriority;
(function (TaskPriority) {
    TaskPriority["LOW"] = "low";
    TaskPriority["MEDIUM"] = "medium";
    TaskPriority["HIGH"] = "high";
    TaskPriority["CRITICAL"] = "critical";
})(TaskPriority = exports.TaskPriority || (exports.TaskPriority = {}));
var CollaborationAction;
(function (CollaborationAction) {
    CollaborationAction["REQUIRE_APPROVAL"] = "require_approval";
    CollaborationAction["DELEGATE_TO_SPECIALIST"] = "delegate_to_specialist";
    CollaborationAction["MERGE_OUTPUTS"] = "merge_outputs";
    CollaborationAction["ESCALATE_TO_MANAGER"] = "escalate_to_manager";
    CollaborationAction["PARALLEL_EXECUTION"] = "parallel_execution";
    CollaborationAction["SEQUENTIAL_EXECUTION"] = "sequential_execution";
    CollaborationAction["CONDITIONAL_BRANCH"] = "conditional_branch";
    CollaborationAction["RETRY_WITH_DIFFERENT_AGENT"] = "retry_with_different_agent";
})(CollaborationAction = exports.CollaborationAction || (exports.CollaborationAction = {}));
var WorkflowStatus;
(function (WorkflowStatus) {
    WorkflowStatus["CREATED"] = "created";
    WorkflowStatus["RUNNING"] = "running";
    WorkflowStatus["PAUSED"] = "paused";
    WorkflowStatus["COMPLETED"] = "completed";
    WorkflowStatus["FAILED"] = "failed";
    WorkflowStatus["CANCELLED"] = "cancelled";
})(WorkflowStatus = exports.WorkflowStatus || (exports.WorkflowStatus = {}));
var MultiAgentWorkflowOrchestrator = /** @class */ (function (_super) {
    __extends(MultiAgentWorkflowOrchestrator, _super);
    function MultiAgentWorkflowOrchestrator() {
        var _this = _super.call(this) || this;
        _this.workflows = new Map();
        _this.definitions = new Map();
        _this.agents = new Map();
        _this.agentAllocations = new Map();
        _this.collaborationQueue = [];
        _this.maxConcurrentWorkflows = 100;
        _this.setupMessageHandling();
        _this.startTaskScheduler();
        return _this;
    }
    MultiAgentWorkflowOrchestrator.getInstance = function () {
        if (!MultiAgentWorkflowOrchestrator.instance) {
            MultiAgentWorkflowOrchestrator.instance = new MultiAgentWorkflowOrchestrator();
        }
        return MultiAgentWorkflowOrchestrator.instance;
    };
    /**
     * Register a workflow definition
     */
    MultiAgentWorkflowOrchestrator.prototype.registerWorkflowDefinition = function (definition) {
        this.definitions.set(definition.id, definition);
        this.emit('workflow_definition_registered', definition);
    };
    /**
     * Register an agent with the orchestrator
     */
    MultiAgentWorkflowOrchestrator.prototype.registerAgent = function (agent) {
        var _this = this;
        this.agents.set(agent.id, agent);
        this.agentAllocations.set(agent.id, {
            agentId: agent.id,
            type: agent.type,
            currentTasks: new Set(),
            capacity: this.getAgentCapacity(agent.type),
            utilization: 0,
            performance: {
                averageTaskDuration: 0,
                successRate: 1.0,
                collaborationScore: 1.0
            }
        });
        // Subscribe agent to workflow messages
        AgentCommunication_1.agentCommunication.subscribe({
            agentId: agent.id,
            messageTypes: [
                AgentCommunication_1.MessageType.TASK_ASSIGNMENT,
                AgentCommunication_1.MessageType.COLLABORATION_REQUEST,
                AgentCommunication_1.MessageType.WORKFLOW_EVENT
            ],
            callback: function (message) { return __awaiter(_this, void 0, void 0, function () {
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.handleAgentMessage(agent.id, message)];
                        case 1:
                            _a.sent();
                            return [2 /*return*/];
                    }
                });
            }); }
        });
        this.emit('agent_registered', agent);
    };
    /**
     * Start a workflow instance
     */
    MultiAgentWorkflowOrchestrator.prototype.startWorkflow = function (definitionId, tenantId, projectId, metadata) {
        return __awaiter(this, void 0, void 0, function () {
            var definition, instanceId, instance, _i, _a, taskDef, task;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        definition = this.definitions.get(definitionId);
                        if (!definition) {
                            throw new Error("Workflow definition ".concat(definitionId, " not found"));
                        }
                        if (this.workflows.size >= this.maxConcurrentWorkflows) {
                            throw new Error('Maximum concurrent workflows reached');
                        }
                        instanceId = this.generateWorkflowId();
                        instance = {
                            id: instanceId,
                            definitionId: definitionId,
                            tenantId: tenantId,
                            projectId: projectId,
                            status: WorkflowStatus.CREATED,
                            startTime: new Date(),
                            progress: 0,
                            tasks: new Map(),
                            assignedAgents: new Set(),
                            collaborationEvents: [],
                            metadata: metadata
                        };
                        // Initialize tasks
                        for (_i = 0, _a = definition.tasks; _i < _a.length; _i++) {
                            taskDef = _a[_i];
                            task = __assign(__assign({}, taskDef), { status: WorkflowTaskStatus.PENDING, id: "".concat(instanceId, "_").concat(taskDef.id), retry: {
                                    count: 0,
                                    maxRetries: definition.maxRetries || 3,
                                    backoffMs: 1000
                                } });
                            instance.tasks.set(task.id, task);
                        }
                        this.workflows.set(instanceId, instance);
                        this.emit('workflow_started', instance);
                        // Start execution
                        return [4 /*yield*/, this.processWorkflow(instanceId)];
                    case 1:
                        // Start execution
                        _b.sent();
                        return [2 /*return*/, instanceId];
                }
            });
        });
    };
    /**
     * Process a workflow instance
     */
    MultiAgentWorkflowOrchestrator.prototype.processWorkflow = function (instanceId) {
        return __awaiter(this, void 0, void 0, function () {
            var instance, readyTasks, error_1;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        instance = this.workflows.get(instanceId);
                        if (!instance)
                            return [2 /*return*/];
                        instance.status = WorkflowStatus.RUNNING;
                        this.emit('workflow_running', instance);
                        _a.label = 1;
                    case 1:
                        _a.trys.push([1, 10, , 11]);
                        _a.label = 2;
                    case 2:
                        if (!(instance.status === WorkflowStatus.RUNNING)) return [3 /*break*/, 9];
                        readyTasks = this.getReadyTasks(instance);
                        if (!(readyTasks.length === 0)) return [3 /*break*/, 6];
                        if (!this.isWorkflowComplete(instance)) return [3 /*break*/, 4];
                        return [4 /*yield*/, this.completeWorkflow(instance)];
                    case 3:
                        _a.sent();
                        return [3 /*break*/, 9];
                    case 4: 
                    // Wait a bit before checking again
                    return [4 /*yield*/, new Promise(function (resolve) { return setTimeout(resolve, 1000); })];
                    case 5:
                        // Wait a bit before checking again
                        _a.sent();
                        return [3 /*break*/, 2];
                    case 6: 
                    // Process ready tasks
                    return [4 /*yield*/, this.processTasks(instance, readyTasks)];
                    case 7:
                        // Process ready tasks
                        _a.sent();
                        // Update progress
                        this.updateWorkflowProgress(instance);
                        // Check for collaboration events
                        return [4 /*yield*/, this.processCollaborationEvents(instance)];
                    case 8:
                        // Check for collaboration events
                        _a.sent();
                        return [3 /*break*/, 2];
                    case 9: return [3 /*break*/, 11];
                    case 10:
                        error_1 = _a.sent();
                        instance.status = WorkflowStatus.FAILED;
                        this.emit('workflow_failed', { instance: instance, error: error_1 });
                        return [3 /*break*/, 11];
                    case 11: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Get tasks that are ready to execute
     */
    MultiAgentWorkflowOrchestrator.prototype.getReadyTasks = function (instance) {
        var tasks = Array.from(instance.tasks.values());
        return tasks.filter(function (task) {
            if (task.status !== WorkflowTaskStatus.PENDING)
                return false;
            // Check dependencies
            var dependenciesComplete = task.dependencies.every(function (depId) {
                var depTask = instance.tasks.get("".concat(instance.id, "_").concat(depId));
                return depTask && depTask.status === WorkflowTaskStatus.COMPLETED;
            });
            if (!dependenciesComplete) {
                task.status = WorkflowTaskStatus.WAITING_FOR_DEPENDENCIES;
                return false;
            }
            task.status = WorkflowTaskStatus.READY;
            return true;
        });
    };
    /**
     * Process ready tasks by assigning them to agents
     */
    MultiAgentWorkflowOrchestrator.prototype.processTasks = function (instance, tasks) {
        return __awaiter(this, void 0, void 0, function () {
            var definition, maxParallel, currentRunningTasks, availableSlots, tasksToProcess, _i, tasksToProcess_1, task, agent;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        definition = this.definitions.get(instance.definitionId);
                        if (!definition)
                            return [2 /*return*/];
                        maxParallel = definition.parallelism || 5;
                        currentRunningTasks = Array.from(instance.tasks.values())
                            .filter(function (task) { return task.status === WorkflowTaskStatus.IN_PROGRESS; }).length;
                        availableSlots = maxParallel - currentRunningTasks;
                        tasksToProcess = tasks.slice(0, availableSlots);
                        _i = 0, tasksToProcess_1 = tasksToProcess;
                        _a.label = 1;
                    case 1:
                        if (!(_i < tasksToProcess_1.length)) return [3 /*break*/, 5];
                        task = tasksToProcess_1[_i];
                        return [4 /*yield*/, this.assignTaskToAgent(instance, task)];
                    case 2:
                        agent = _a.sent();
                        if (!agent) return [3 /*break*/, 4];
                        return [4 /*yield*/, this.executeTaskWithAgent(instance, task, agent)];
                    case 3:
                        _a.sent();
                        _a.label = 4;
                    case 4:
                        _i++;
                        return [3 /*break*/, 1];
                    case 5: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Assign a task to the best available agent
     */
    MultiAgentWorkflowOrchestrator.prototype.assignTaskToAgent = function (instance, task) {
        return __awaiter(this, void 0, void 0, function () {
            var availableAgents, allAgents, bestAgent, allocation;
            var _this = this;
            return __generator(this, function (_a) {
                availableAgents = this.getAvailableAgents(task.type, instance.tenantId);
                if (availableAgents.length === 0) {
                    allAgents = Array.from(this.agents.values())
                        .filter(function (agent) { return agent.type === task.type; });
                    if (allAgents.length === 0) {
                        this.emit('task_assignment_failed', { task: task, reason: 'No agents of required type' });
                        return [2 /*return*/, null];
                    }
                    // Wait for an agent to become available
                    return [2 /*return*/, new Promise(function (resolve) {
                            var checkInterval = setInterval(function () {
                                var nowAvailable = _this.getAvailableAgents(task.type, instance.tenantId);
                                if (nowAvailable.length > 0) {
                                    clearInterval(checkInterval);
                                    resolve(nowAvailable[0]);
                                }
                            }, 1000);
                        })];
                }
                bestAgent = this.selectBestAgent(availableAgents, task);
                task.assignedAgent = bestAgent.id;
                task.status = WorkflowTaskStatus.ASSIGNED;
                instance.assignedAgents.add(bestAgent.id);
                allocation = this.agentAllocations.get(bestAgent.id);
                if (allocation) {
                    allocation.currentTasks.add(task.id);
                    allocation.utilization = allocation.currentTasks.size / allocation.capacity;
                }
                this.emit('task_assigned', { task: task, agent: bestAgent });
                return [2 /*return*/, bestAgent];
            });
        });
    };
    /**
     * Execute a task with the assigned agent
     */
    MultiAgentWorkflowOrchestrator.prototype.executeTaskWithAgent = function (instance, task, agent) {
        return __awaiter(this, void 0, void 0, function () {
            var error_2;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        task.status = WorkflowTaskStatus.IN_PROGRESS;
                        task.startTime = new Date();
                        _a.label = 1;
                    case 1:
                        _a.trys.push([1, 3, , 4]);
                        // Send task assignment message
                        return [4 /*yield*/, AgentCommunication_1.agentCommunication.sendMessage({
                                from: 'workflow_orchestrator',
                                to: agent.id,
                                type: AgentCommunication_1.MessageType.TASK_ASSIGNMENT,
                                content: JSON.stringify({
                                    taskId: task.id,
                                    title: task.title,
                                    description: task.description,
                                    priority: task.priority,
                                    metadata: task.metadata
                                }),
                                priority: this.getMessagePriority(task.priority),
                                correlationId: instance.id
                            })];
                    case 2:
                        // Send task assignment message
                        _a.sent();
                        this.emit('task_started', { task: task, agent: agent });
                        return [3 /*break*/, 4];
                    case 3:
                        error_2 = _a.sent();
                        task.status = WorkflowTaskStatus.FAILED;
                        task.error = error_2 instanceof Error ? error_2.message : 'Unknown error';
                        this.emit('task_failed', { task: task, agent: agent, error: error_2 });
                        return [3 /*break*/, 4];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Handle task completion
     */
    MultiAgentWorkflowOrchestrator.prototype.handleTaskCompletion = function (instanceId, taskId, result, agentId) {
        return __awaiter(this, void 0, void 0, function () {
            var instance, task, allocation;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        instance = this.workflows.get(instanceId);
                        if (!instance)
                            return [2 /*return*/];
                        task = instance.tasks.get(taskId);
                        if (!task)
                            return [2 /*return*/];
                        task.status = WorkflowTaskStatus.COMPLETED;
                        task.endTime = new Date();
                        task.result = result;
                        if (task.startTime) {
                            task.actualDuration = (task.endTime.getTime() - task.startTime.getTime()) / 1000 / 60;
                        }
                        allocation = this.agentAllocations.get(agentId);
                        if (allocation) {
                            allocation.currentTasks["delete"](taskId);
                            allocation.utilization = allocation.currentTasks.size / allocation.capacity;
                            // Update performance metrics
                            if (task.actualDuration) {
                                allocation.performance.averageTaskDuration =
                                    (allocation.performance.averageTaskDuration + task.actualDuration) / 2;
                            }
                        }
                        this.emit('task_completed', { task: task, result: result, agentId: agentId });
                        // Check if this enables new tasks
                        return [4 /*yield*/, this.processWorkflow(instanceId)];
                    case 1:
                        // Check if this enables new tasks
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Handle task failure
     */
    MultiAgentWorkflowOrchestrator.prototype.handleTaskFailure = function (instanceId, taskId, error, agentId) {
        return __awaiter(this, void 0, void 0, function () {
            var instance, task, allocation;
            var _this = this;
            return __generator(this, function (_a) {
                instance = this.workflows.get(instanceId);
                if (!instance)
                    return [2 /*return*/];
                task = instance.tasks.get(taskId);
                if (!task || !task.retry)
                    return [2 /*return*/];
                task.retry.count++;
                if (task.retry.count < task.retry.maxRetries) {
                    // Retry the task
                    task.status = WorkflowTaskStatus.RETRY;
                    task.assignedAgent = undefined;
                    allocation = this.agentAllocations.get(agentId);
                    if (allocation) {
                        allocation.currentTasks["delete"](taskId);
                        allocation.utilization = allocation.currentTasks.size / allocation.capacity;
                        allocation.performance.successRate *= 0.95; // Decrease success rate
                    }
                    // Schedule retry with backoff
                    setTimeout(function () { return __awaiter(_this, void 0, void 0, function () {
                        return __generator(this, function (_a) {
                            switch (_a.label) {
                                case 0:
                                    task.status = WorkflowTaskStatus.PENDING;
                                    return [4 /*yield*/, this.processWorkflow(instanceId)];
                                case 1:
                                    _a.sent();
                                    return [2 /*return*/];
                            }
                        });
                    }); }, task.retry.backoffMs * task.retry.count);
                    this.emit('task_retrying', { task: task, error: error, agentId: agentId });
                }
                else {
                    // Max retries reached, mark as failed
                    task.status = WorkflowTaskStatus.FAILED;
                    task.error = error;
                    this.emit('task_failed', { task: task, error: error, agentId: agentId });
                    // Check if workflow should fail
                    if (task.priority === TaskPriority.CRITICAL) {
                        instance.status = WorkflowStatus.FAILED;
                        this.emit('workflow_failed', { instance: instance, error: "Critical task failed: ".concat(taskId) });
                    }
                }
                return [2 /*return*/];
            });
        });
    };
    /**
     * Get available agents for a specific type
     */
    MultiAgentWorkflowOrchestrator.prototype.getAvailableAgents = function (type, tenantId) {
        var _this = this;
        return Array.from(this.agents.values()).filter(function (agent) {
            if (agent.type !== type)
                return false;
            if (agent.context.tenantId !== tenantId)
                return false;
            if (agent.status !== 'active' && agent.status !== 'idle')
                return false;
            var allocation = _this.agentAllocations.get(agent.id);
            if (!allocation)
                return false;
            return allocation.currentTasks.size < allocation.capacity;
        });
    };
    /**
     * Select the best agent for a task
     */
    MultiAgentWorkflowOrchestrator.prototype.selectBestAgent = function (agents, task) {
        var _this = this;
        return agents.reduce(function (best, current) {
            var bestAllocation = _this.agentAllocations.get(best.id);
            var currentAllocation = _this.agentAllocations.get(current.id);
            // Calculate score based on utilization and performance
            var bestScore = (1 - bestAllocation.utilization) * bestAllocation.performance.successRate;
            var currentScore = (1 - currentAllocation.utilization) * currentAllocation.performance.successRate;
            return currentScore > bestScore ? current : best;
        });
    };
    /**
     * Check if workflow is complete
     */
    MultiAgentWorkflowOrchestrator.prototype.isWorkflowComplete = function (instance) {
        var tasks = Array.from(instance.tasks.values());
        return tasks.every(function (task) {
            return task.status === WorkflowTaskStatus.COMPLETED ||
                task.status === WorkflowTaskStatus.FAILED;
        });
    };
    /**
     * Complete a workflow
     */
    MultiAgentWorkflowOrchestrator.prototype.completeWorkflow = function (instance) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                instance.status = WorkflowStatus.COMPLETED;
                instance.endTime = new Date();
                instance.duration = instance.endTime.getTime() - instance.startTime.getTime();
                instance.progress = 100;
                this.emit('workflow_completed', instance);
                return [2 /*return*/];
            });
        });
    };
    /**
     * Update workflow progress
     */
    MultiAgentWorkflowOrchestrator.prototype.updateWorkflowProgress = function (instance) {
        var tasks = Array.from(instance.tasks.values());
        var completedTasks = tasks.filter(function (task) { return task.status === WorkflowTaskStatus.COMPLETED; });
        instance.progress = Math.round((completedTasks.length / tasks.length) * 100);
        this.emit('workflow_progress', { instance: instance, progress: instance.progress });
    };
    /**
     * Process collaboration events
     */
    MultiAgentWorkflowOrchestrator.prototype.processCollaborationEvents = function (instance) {
        return __awaiter(this, void 0, void 0, function () {
            var definition, _i, _a, rule;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        definition = this.definitions.get(instance.definitionId);
                        if (!definition)
                            return [2 /*return*/];
                        _i = 0, _a = definition.collaborationRules;
                        _b.label = 1;
                    case 1:
                        if (!(_i < _a.length)) return [3 /*break*/, 4];
                        rule = _a[_i];
                        return [4 /*yield*/, this.evaluateCollaborationRule(instance, rule)];
                    case 2:
                        _b.sent();
                        _b.label = 3;
                    case 3:
                        _i++;
                        return [3 /*break*/, 1];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Evaluate a collaboration rule
     */
    MultiAgentWorkflowOrchestrator.prototype.evaluateCollaborationRule = function (instance, rule) {
        return __awaiter(this, void 0, void 0, function () {
            var context, shouldApply, error_3;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 3, , 4]);
                        context = {
                            instance: instance,
                            tasks: Array.from(instance.tasks.values()),
                            agents: Array.from(instance.assignedAgents)
                        };
                        shouldApply = this.evaluateCondition(rule.condition, context);
                        if (!shouldApply) return [3 /*break*/, 2];
                        return [4 /*yield*/, this.executeCollaborationAction(instance, rule)];
                    case 1:
                        _a.sent();
                        _a.label = 2;
                    case 2: return [3 /*break*/, 4];
                    case 3:
                        error_3 = _a.sent();
                        console.error("Error evaluating collaboration rule ".concat(rule.id, ":"), error_3);
                        return [3 /*break*/, 4];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Execute a collaboration action
     */
    MultiAgentWorkflowOrchestrator.prototype.executeCollaborationAction = function (instance, rule) {
        return __awaiter(this, void 0, void 0, function () {
            var event, _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        event = {
                            id: this.generateEventId(),
                            type: rule.action,
                            workflowId: instance.id,
                            timestamp: new Date(),
                            data: { rule: rule }
                        };
                        instance.collaborationEvents.push(event);
                        this.emit('collaboration_event', event);
                        _a = rule.action;
                        switch (_a) {
                            case CollaborationAction.REQUIRE_APPROVAL: return [3 /*break*/, 1];
                            case CollaborationAction.DELEGATE_TO_SPECIALIST: return [3 /*break*/, 3];
                            case CollaborationAction.ESCALATE_TO_MANAGER: return [3 /*break*/, 5];
                        }
                        return [3 /*break*/, 7];
                    case 1: return [4 /*yield*/, this.requestApproval(instance, rule)];
                    case 2:
                        _b.sent();
                        return [3 /*break*/, 7];
                    case 3: return [4 /*yield*/, this.delegateToSpecialist(instance, rule)];
                    case 4:
                        _b.sent();
                        return [3 /*break*/, 7];
                    case 5: return [4 /*yield*/, this.escalateToManager(instance, rule)];
                    case 6:
                        _b.sent();
                        return [3 /*break*/, 7];
                    case 7: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Request approval for workflow continuation
     */
    MultiAgentWorkflowOrchestrator.prototype.requestApproval = function (instance, rule) {
        return __awaiter(this, void 0, void 0, function () {
            var managers;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        managers = Array.from(this.agents.values())
                            .filter(function (agent) { return agent.type === 'project-manager' && agent.context.tenantId === instance.tenantId; });
                        if (!(managers.length > 0)) return [3 /*break*/, 2];
                        return [4 /*yield*/, AgentCommunication_1.agentCommunication.sendMessage({
                                from: 'workflow_orchestrator',
                                to: managers[0].id,
                                type: AgentCommunication_1.MessageType.COLLABORATION_REQUEST,
                                content: "Approval requested for workflow ".concat(instance.id),
                                priority: AgentCommunication_1.MessagePriority.HIGH,
                                correlationId: instance.id,
                                metadata: { rule: rule, action: 'approval_required' }
                            })];
                    case 1:
                        _a.sent();
                        _a.label = 2;
                    case 2: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Delegate task to specialist
     */
    MultiAgentWorkflowOrchestrator.prototype.delegateToSpecialist = function (instance, rule) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                // Implementation for task delegation
                this.emit('task_delegated', { instance: instance, rule: rule });
                return [2 /*return*/];
            });
        });
    };
    /**
     * Escalate to manager
     */
    MultiAgentWorkflowOrchestrator.prototype.escalateToManager = function (instance, rule) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                // Implementation for manager escalation
                this.emit('workflow_escalated', { instance: instance, rule: rule });
                return [2 /*return*/];
            });
        });
    };
    /**
     * Handle messages from agents
     */
    MultiAgentWorkflowOrchestrator.prototype.handleAgentMessage = function (agentId, message) {
        return __awaiter(this, void 0, void 0, function () {
            var data, data;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        if (!(message.type === AgentCommunication_1.MessageType.TASK_COMPLETION)) return [3 /*break*/, 2];
                        data = JSON.parse(message.content);
                        return [4 /*yield*/, this.handleTaskCompletion(message.correlationId, data.taskId, data.result, agentId)];
                    case 1:
                        _a.sent();
                        return [3 /*break*/, 4];
                    case 2:
                        if (!(message.type === AgentCommunication_1.MessageType.TASK_UPDATE && message.content.includes('failed'))) return [3 /*break*/, 4];
                        data = JSON.parse(message.content);
                        return [4 /*yield*/, this.handleTaskFailure(message.correlationId, data.taskId, data.error, agentId)];
                    case 3:
                        _a.sent();
                        _a.label = 4;
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Setup message handling
     */
    MultiAgentWorkflowOrchestrator.prototype.setupMessageHandling = function () {
        var _this = this;
        AgentCommunication_1.agentCommunication.subscribe({
            agentId: 'workflow_orchestrator',
            messageTypes: [AgentCommunication_1.MessageType.TASK_COMPLETION, AgentCommunication_1.MessageType.TASK_UPDATE],
            callback: function (message) { return __awaiter(_this, void 0, void 0, function () {
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.handleAgentMessage(message.from, message)];
                        case 1:
                            _a.sent();
                            return [2 /*return*/];
                    }
                });
            }); }
        });
    };
    /**
     * Start the task scheduler
     */
    MultiAgentWorkflowOrchestrator.prototype.startTaskScheduler = function () {
        var _this = this;
        this.taskScheduler = setInterval(function () {
            // Check for stalled workflows and tasks
            _this.checkForStalledWorkflows();
        }, 30000); // Check every 30 seconds
    };
    /**
     * Check for stalled workflows
     */
    MultiAgentWorkflowOrchestrator.prototype.checkForStalledWorkflows = function () {
        var now = Date.now();
        var stallThreshold = 10 * 60 * 1000; // 10 minutes
        for (var _i = 0, _a = this.workflows.values(); _i < _a.length; _i++) {
            var instance = _a[_i];
            if (instance.status === WorkflowStatus.RUNNING) {
                var timeSinceStart = now - instance.startTime.getTime();
                var definition = this.definitions.get(instance.definitionId);
                if ((definition === null || definition === void 0 ? void 0 : definition.timeout) && timeSinceStart > definition.timeout * 60 * 1000) {
                    instance.status = WorkflowStatus.FAILED;
                    this.emit('workflow_timeout', instance);
                }
            }
        }
    };
    // Helper methods
    MultiAgentWorkflowOrchestrator.prototype.getAgentCapacity = function (type) {
        var capacityMap = {
            'project-manager': 5,
            'frontend': 3,
            'backend': 3,
            'designer': 2,
            'research': 4,
            'social': 3
        };
        return capacityMap[type] || 3;
    };
    MultiAgentWorkflowOrchestrator.prototype.getMessagePriority = function (taskPriority) {
        var _a;
        var priorityMap = (_a = {},
            _a[TaskPriority.LOW] = AgentCommunication_1.MessagePriority.LOW,
            _a[TaskPriority.MEDIUM] = AgentCommunication_1.MessagePriority.MEDIUM,
            _a[TaskPriority.HIGH] = AgentCommunication_1.MessagePriority.HIGH,
            _a[TaskPriority.CRITICAL] = AgentCommunication_1.MessagePriority.URGENT,
            _a);
        return priorityMap[taskPriority];
    };
    MultiAgentWorkflowOrchestrator.prototype.evaluateCondition = function (condition, context) {
        try {
            // Simple condition evaluation - in production, use a proper expression engine
            var func = new Function('context', "return ".concat(condition));
            return func(context);
        }
        catch (_a) {
            return false;
        }
    };
    MultiAgentWorkflowOrchestrator.prototype.generateWorkflowId = function () {
        return "workflow_".concat(Date.now(), "_").concat(Math.random().toString(36).substr(2, 9));
    };
    MultiAgentWorkflowOrchestrator.prototype.generateEventId = function () {
        return "event_".concat(Date.now(), "_").concat(Math.random().toString(36).substr(2, 9));
    };
    /**
     * Get workflow statistics
     */
    MultiAgentWorkflowOrchestrator.prototype.getStatistics = function () {
        var workflows = Array.from(this.workflows.values());
        var completed = workflows.filter(function (w) { return w.status === WorkflowStatus.COMPLETED; });
        var averageTime = completed.reduce(function (acc, w) { return acc + (w.duration || 0); }, 0) / completed.length || 0;
        var agentUtilization = {};
        for (var _i = 0, _a = this.agentAllocations.entries(); _i < _a.length; _i++) {
            var _b = _a[_i], agentId = _b[0], allocation = _b[1];
            agentUtilization[agentId] = allocation.utilization;
        }
        return {
            totalWorkflows: workflows.length,
            runningWorkflows: workflows.filter(function (w) { return w.status === WorkflowStatus.RUNNING; }).length,
            completedWorkflows: completed.length,
            failedWorkflows: workflows.filter(function (w) { return w.status === WorkflowStatus.FAILED; }).length,
            averageCompletionTime: averageTime,
            agentUtilization: agentUtilization
        };
    };
    /**
     * Get workflow by ID
     */
    MultiAgentWorkflowOrchestrator.prototype.getWorkflow = function (workflowId) {
        return this.workflows.get(workflowId);
    };
    /**
     * Get all workflows
     */
    MultiAgentWorkflowOrchestrator.prototype.getAllWorkflows = function () {
        return Array.from(this.workflows.values());
    };
    /**
     * Cancel a workflow
     */
    MultiAgentWorkflowOrchestrator.prototype.cancelWorkflow = function (workflowId) {
        return __awaiter(this, void 0, void 0, function () {
            var instance, _i, _a, task;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        instance = this.workflows.get(workflowId);
                        if (!instance)
                            return [2 /*return*/];
                        instance.status = WorkflowStatus.CANCELLED;
                        instance.endTime = new Date();
                        _i = 0, _a = instance.tasks.values();
                        _b.label = 1;
                    case 1:
                        if (!(_i < _a.length)) return [3 /*break*/, 4];
                        task = _a[_i];
                        if (!(task.status === WorkflowTaskStatus.IN_PROGRESS && task.assignedAgent)) return [3 /*break*/, 3];
                        return [4 /*yield*/, AgentCommunication_1.agentCommunication.sendMessage({
                                from: 'workflow_orchestrator',
                                to: task.assignedAgent,
                                type: AgentCommunication_1.MessageType.WORKFLOW_EVENT,
                                content: JSON.stringify({ action: 'cancel', taskId: task.id }),
                                priority: AgentCommunication_1.MessagePriority.HIGH
                            })];
                    case 2:
                        _b.sent();
                        _b.label = 3;
                    case 3:
                        _i++;
                        return [3 /*break*/, 1];
                    case 4:
                        this.emit('workflow_cancelled', instance);
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Shutdown the orchestrator
     */
    MultiAgentWorkflowOrchestrator.prototype.shutdown = function () {
        if (this.taskScheduler) {
            clearInterval(this.taskScheduler);
        }
        this.workflows.clear();
        this.definitions.clear();
        this.agents.clear();
        this.agentAllocations.clear();
        this.collaborationQueue = [];
        this.removeAllListeners();
    };
    return MultiAgentWorkflowOrchestrator;
}(events_1.EventEmitter));
exports.MultiAgentWorkflowOrchestrator = MultiAgentWorkflowOrchestrator;
exports.workflowOrchestrator = MultiAgentWorkflowOrchestrator.getInstance();

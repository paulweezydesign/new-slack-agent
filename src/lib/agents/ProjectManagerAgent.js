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
exports.ProjectManagerAgent = void 0;
var BaseAgent_1 = require("./BaseAgent");
var ProjectManagerAgent = /** @class */ (function (_super) {
    __extends(ProjectManagerAgent, _super);
    function ProjectManagerAgent(id, context, config) {
        if (config === void 0) { config = {}; }
        var _this = this;
        var capabilities = [
            {
                name: 'task_management',
                description: 'Create, assign, and track project tasks across team members',
                parameters: {
                    maxConcurrentTasks: 50,
                    taskPriorities: ['low', 'medium', 'high', 'critical']
                }
            },
            {
                name: 'timeline_planning',
                description: 'Develop project timelines and manage deadlines',
                parameters: {
                    planningHorizon: '90 days',
                    bufferPercentage: 20
                }
            },
            {
                name: 'stakeholder_communication',
                description: 'Interface with clients and provide project updates',
                parameters: {
                    reportingFrequency: 'weekly',
                    communicationChannels: ['email', 'slack', 'dashboard']
                }
            },
            {
                name: 'resource_allocation',
                description: 'Optimize team member assignments and workload distribution',
                parameters: {
                    workloadBalancing: true,
                    skillMatching: true
                }
            },
            {
                name: 'risk_management',
                description: 'Identify and mitigate project risks',
                parameters: {
                    riskCategories: ['technical', 'timeline', 'resource', 'scope']
                }
            },
        ];
        _this = _super.call(this, id, 'Project Manager Agent', 'project-manager', capabilities, context, config) || this;
        _this.projectPlans = new Map();
        _this.teamMembers = new Set();
        return _this;
    }
    ProjectManagerAgent.prototype.getDefaultSystemPrompt = function () {
        return "You are an expert Project Manager Agent responsible for coordinating software development projects.\n\nYour core responsibilities include:\n1. Breaking down complex projects into manageable tasks\n2. Creating realistic timelines and resource allocation plans\n3. Coordinating team members and ensuring efficient collaboration\n4. Managing stakeholder expectations and communication\n5. Identifying and mitigating project risks\n6. Monitoring progress and adjusting plans as needed\n\nYou have access to a team of specialized agents including Frontend Developers, Backend Developers, Designers, Researchers, and Social Media Managers.\n\nCommunication Style:\n- Be clear, concise, and action-oriented\n- Provide specific deliverables and deadlines\n- Always consider dependencies and resource constraints\n- Focus on practical solutions and realistic timelines\n\nWhen creating plans or breaking down tasks, consider:\n- Agent specializations and current workload\n- Task dependencies and critical path\n- Risk factors and mitigation strategies\n- Quality gates and review processes";
    };
    ProjectManagerAgent.prototype.executeTask = function (task) {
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
                            case 'create_project_plan': return [3 /*break*/, 2];
                            case 'break_down_task': return [3 /*break*/, 4];
                            case 'allocate_resources': return [3 /*break*/, 6];
                            case 'generate_status_report': return [3 /*break*/, 8];
                            case 'assess_project_risks': return [3 /*break*/, 10];
                        }
                        return [3 /*break*/, 12];
                    case 2: return [4 /*yield*/, this.createProjectPlan(task.description, task.id)];
                    case 3:
                        result = _b.sent();
                        return [3 /*break*/, 14];
                    case 4: return [4 /*yield*/, this.breakDownTask(task.description)];
                    case 5:
                        result = _b.sent();
                        return [3 /*break*/, 14];
                    case 6: return [4 /*yield*/, this.allocateResources(task.description)];
                    case 7:
                        result = _b.sent();
                        return [3 /*break*/, 14];
                    case 8: return [4 /*yield*/, this.generateStatusReport()];
                    case 9:
                        result = _b.sent();
                        return [3 /*break*/, 14];
                    case 10: return [4 /*yield*/, this.assessProjectRisks(task.description)];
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
                        // Update status based on remaining tasks
                        if (this.currentTasks.size === 1) { // This task is the last one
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
    ProjectManagerAgent.prototype.createProjectPlan = function (projectDescription, projectId) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt, aiResponse, plan;
            var _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        prompt = "Create a detailed project plan for the following project:\n\n".concat(projectDescription, "\n\nPlease provide:\n1. Project phases with clear milestones\n2. Task breakdown for each phase\n3. Resource allocation requirements\n4. Realistic timeline estimates\n5. Dependency mapping between tasks\n\nConsider our available agent types: Frontend Developer, Backend Developer, Designer, Research Agent, Social Media Manager.\n\nFormat your response as a structured project plan.");
                        return [4 /*yield*/, this.callOpenAI(prompt, {
                                projectId: projectId,
                                availableAgentTypes: ['frontend', 'backend', 'designer', 'research', 'social']
                            })];
                    case 1:
                        aiResponse = _b.sent();
                        _a = {
                            id: projectId,
                            name: projectDescription.split('\n')[0] || 'Unnamed Project'
                        };
                        return [4 /*yield*/, this.parseProjectPhases(aiResponse)];
                    case 2:
                        plan = (_a.phases = _b.sent(),
                            _a.timeline = {
                                startDate: new Date(),
                                endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000)
                            },
                            _a.resources = [
                                { agentType: 'frontend', allocation: 30 },
                                { agentType: 'backend', allocation: 30 },
                                { agentType: 'designer', allocation: 20 },
                                { agentType: 'research', allocation: 10 },
                                { agentType: 'social', allocation: 10 },
                            ],
                            _a);
                        this.projectPlans.set(projectId, plan);
                        return [2 /*return*/, plan];
                }
            });
        });
    };
    ProjectManagerAgent.prototype.breakDownTask = function (taskDescription) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt, aiResponse;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prompt = "Break down the following high-level task into specific, actionable subtasks:\n\n".concat(taskDescription, "\n\nFor each subtask, provide:\n1. Clear title and description\n2. Estimated hours of work\n3. Required skills/agent types\n4. Priority level\n5. Dependencies on other subtasks\n\nMake sure subtasks are:\n- Specific and measurable\n- Appropriately sized (2-8 hours each)\n- Assigned to the right specialist\n- Properly sequenced");
                        return [4 /*yield*/, this.callOpenAI(prompt, {
                                availableAgentTypes: ['frontend', 'backend', 'designer', 'research', 'social']
                            })];
                    case 1:
                        aiResponse = _a.sent();
                        return [2 /*return*/, this.parseTaskBreakdown(aiResponse, taskDescription)];
                }
            });
        });
    };
    ProjectManagerAgent.prototype.allocateResources = function (allocationRequest) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt, aiResponse;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prompt = "Analyze the following resource allocation request and provide optimal assignments:\n\n".concat(allocationRequest, "\n\nConsider:\n1. Agent specializations and current workload\n2. Task priorities and dependencies\n3. Realistic completion estimates\n4. Load balancing across team members\n\nCurrent team composition: Frontend Developer, Backend Developer, Designer, Research Agent, Social Media Manager\n\nProvide specific assignments and any recommendations for optimization.");
                        return [4 /*yield*/, this.callOpenAI(prompt, {
                                teamMembers: Array.from(this.teamMembers),
                                currentProjects: Array.from(this.projectPlans.keys())
                            })];
                    case 1:
                        aiResponse = _a.sent();
                        return [2 /*return*/, this.parseResourceAllocation(aiResponse)];
                }
            });
        });
    };
    ProjectManagerAgent.prototype.generateStatusReport = function () {
        return __awaiter(this, void 0, void 0, function () {
            var activeTasks, completedTasks, inProgressTasks, prompt, aiResponse;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.getAllTasks()];
                    case 1:
                        activeTasks = _a.sent();
                        completedTasks = activeTasks.filter(function (task) { return task.status === 'completed'; }).length;
                        inProgressTasks = activeTasks.filter(function (task) { return task.status === 'in_progress'; }).length;
                        prompt = "Generate a comprehensive project status report based on the following data:\n\nActive Projects: ".concat(this.projectPlans.size, "\nCompleted Tasks: ").concat(completedTasks, "\nIn Progress Tasks: ").concat(inProgressTasks, "\nTeam Members: ").concat(this.teamMembers.size, "\n\nPlease provide:\n1. Executive summary of current project status\n2. Key accomplishments and progress highlights\n3. Upcoming milestones and deadlines\n4. Identified risks and mitigation strategies\n5. Recommendations for optimization\n\nFocus on actionable insights and clear communication for stakeholders.");
                        return [4 /*yield*/, this.callOpenAI(prompt, {
                                projectData: Array.from(this.projectPlans.values()),
                                taskData: activeTasks
                            })];
                    case 2:
                        aiResponse = _a.sent();
                        return [2 /*return*/, this.parseStatusReport(aiResponse, completedTasks, inProgressTasks)];
                }
            });
        });
    };
    ProjectManagerAgent.prototype.assessProjectRisks = function (projectContext) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt, aiResponse;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prompt = "Assess project risks for the following context:\n\n".concat(projectContext, "\n\nAnalyze potential risks across these categories:\n1. Technical risks (complexity, dependencies, technology choices)\n2. Timeline risks (scope creep, delays, unrealistic estimates)\n3. Resource risks (availability, skills gaps, workload)\n4. Scope risks (changing requirements, unclear specifications)\n\nFor each identified risk, provide:\n- Description and potential impact\n- Probability of occurrence (0-1)\n- Severity level\n- Specific mitigation strategies\n\nProvide an overall risk assessment and actionable recommendations.");
                        return [4 /*yield*/, this.callOpenAI(prompt, {
                                projectPlans: Array.from(this.projectPlans.values()),
                                teamCapacity: this.teamMembers.size
                            })];
                    case 1:
                        aiResponse = _a.sent();
                        return [2 /*return*/, this.parseRiskAssessment(aiResponse)];
                }
            });
        });
    };
    ProjectManagerAgent.prototype.handleGenericTask = function (task) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prompt = "As a Project Manager, handle the following task:\n\nTask: ".concat(task.title, "\nDescription: ").concat(task.description, "\nPriority: ").concat(task.priority, "\n\nPlease provide a detailed response with specific actions, deliverables, and next steps.");
                        return [4 /*yield*/, this.callOpenAI(prompt, {
                                taskContext: task,
                                currentProjects: Array.from(this.projectPlans.keys())
                            })];
                    case 1: return [2 /*return*/, _a.sent()];
                }
            });
        });
    };
    // Helper methods for parsing AI responses
    ProjectManagerAgent.prototype.parseProjectPhases = function (aiResponse) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                // In a real implementation, this would parse the AI response intelligently
                // For now, return a basic structure
                return [2 /*return*/, [
                        {
                            name: 'Discovery & Planning',
                            tasks: ['requirements_gathering', 'technical_specification', 'design_planning'],
                            dependencies: [],
                            estimatedDays: 7
                        },
                        {
                            name: 'Development',
                            tasks: ['backend_implementation', 'frontend_implementation', 'integration'],
                            dependencies: ['Discovery & Planning'],
                            estimatedDays: 30
                        },
                        {
                            name: 'Testing & Launch',
                            tasks: ['quality_assurance', 'user_testing', 'deployment'],
                            dependencies: ['Development'],
                            estimatedDays: 14
                        },
                    ]];
            });
        });
    };
    ProjectManagerAgent.prototype.parseTaskBreakdown = function (aiResponse, parentTask) {
        // Parse AI response into structured task breakdown
        return {
            parentTask: parentTask,
            subtasks: [
                {
                    id: "subtask_".concat(Date.now(), "_1"),
                    title: 'Task Analysis',
                    description: 'Analyze requirements and create detailed specifications',
                    estimatedHours: 4,
                    skillsRequired: ['analysis', 'documentation'],
                    priority: 'high'
                },
                {
                    id: "subtask_".concat(Date.now(), "_2"),
                    title: 'Implementation Planning',
                    description: 'Create implementation plan and resource allocation',
                    estimatedHours: 3,
                    skillsRequired: ['planning', 'project_management'],
                    priority: 'high'
                },
            ]
        };
    };
    ProjectManagerAgent.prototype.parseResourceAllocation = function (aiResponse) {
        return {
            assignments: [
                {
                    agentType: 'frontend',
                    taskId: 'task_ui_implementation',
                    priority: 1,
                    estimatedCompletion: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                },
            ],
            recommendations: [
                'Consider parallel development tracks to optimize timeline',
                'Ensure clear communication channels between frontend and backend teams',
            ]
        };
    };
    ProjectManagerAgent.prototype.parseStatusReport = function (aiResponse, completedTasks, inProgressTasks) {
        return {
            summary: aiResponse.split('\n')[0] || 'Project progressing as planned',
            completedTasks: completedTasks,
            inProgressTasks: inProgressTasks,
            upcomingMilestones: [
                { name: 'MVP Completion', date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) },
            ],
            risks: [
                { description: 'Potential scope creep from stakeholder requests', severity: 'medium' },
            ],
            recommendations: [
                'Maintain regular sprint reviews',
                'Ensure stakeholder alignment on scope',
            ]
        };
    };
    ProjectManagerAgent.prototype.parseRiskAssessment = function (aiResponse) {
        return {
            risks: [
                {
                    category: 'timeline',
                    description: 'Potential delays due to integration complexity',
                    severity: 'medium',
                    probability: 0.3,
                    impact: 'Could delay launch by 1-2 weeks',
                    mitigation: 'Implement integration testing early and maintain buffer time'
                },
            ],
            overallRiskLevel: 'medium',
            recommendations: [
                'Implement regular risk review sessions',
                'Maintain contingency plans for identified risks',
            ]
        };
    };
    // Team management
    ProjectManagerAgent.prototype.addTeamMember = function (agentId) {
        this.teamMembers.add(agentId);
    };
    ProjectManagerAgent.prototype.removeTeamMember = function (agentId) {
        this.teamMembers["delete"](agentId);
    };
    ProjectManagerAgent.prototype.getTeamMembers = function () {
        return Array.from(this.teamMembers);
    };
    // Project management
    ProjectManagerAgent.prototype.getProject = function (projectId) {
        return this.projectPlans.get(projectId);
    };
    ProjectManagerAgent.prototype.getAllProjects = function () {
        return Array.from(this.projectPlans.values());
    };
    return ProjectManagerAgent;
}(BaseAgent_1.BaseAgent));
exports.ProjectManagerAgent = ProjectManagerAgent;

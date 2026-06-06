"use strict";
// import { Agent as OpenAIAgent } from '@openai/agents';
// import OpenAI from 'openai';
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
exports.BaseAgent = void 0;
// Conditional imports for Node.js modules (server-side only)
var OpenAI;
if (typeof window === 'undefined') {
    try {
        // Server-side import. Keep this optional so tests/builds do not crash
        // when the OpenAI SDK package is not installed in local environments.
        OpenAI = require('openai')["default"];
    }
    catch (_a) {
        OpenAI = undefined;
    }
}
var BaseAgent = /** @class */ (function () {
    function BaseAgent(id, name, type, capabilities, context, config) {
        if (config === void 0) { config = {}; }
        this.id = id;
        this.name = name;
        this.type = type;
        this.capabilities = capabilities;
        this.context = context;
        this.config = config;
        this._status = 'idle';
        this.currentTasks = new Map();
        this.messageQueue = [];
        // Initialize OpenAI Client with configuration (server-side only)
        if (OpenAI) {
            this.openaiClient = new OpenAI({
                apiKey: process.env.OPENAI_API_KEY
            });
        }
    }
    Object.defineProperty(BaseAgent.prototype, "status", {
        // Status management
        get: function () {
            return this._status;
        },
        enumerable: false,
        configurable: true
    });
    BaseAgent.prototype.setStatus = function (status) {
        this._status = status;
        this.onStatusChange(status);
    };
    BaseAgent.prototype.onStatusChange = function (status) {
        // Override in subclasses for custom status change handling
        console.log("Agent ".concat(this.name, " (").concat(this.id, ") status changed to: ").concat(status));
    };
    // Task management
    BaseAgent.prototype.assignTask = function (task) {
        return __awaiter(this, void 0, void 0, function () {
            var fullTask, executedTask, error_1;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        fullTask = __assign(__assign({}, task), { status: 'pending', assignedAt: new Date() });
                        this.currentTasks.set(task.id, fullTask);
                        fullTask.status = 'in_progress';
                        this.setStatus('processing');
                        _a.label = 1;
                    case 1:
                        _a.trys.push([1, 3, , 4]);
                        return [4 /*yield*/, this.executeTask(fullTask)];
                    case 2:
                        _a.sent();
                        executedTask = fullTask;
                        if (executedTask.status !== 'failed') {
                            executedTask.status = 'completed';
                            executedTask.completedAt = executedTask.completedAt || new Date();
                            this.setStatus('idle');
                        }
                        return [3 /*break*/, 4];
                    case 3:
                        error_1 = _a.sent();
                        fullTask.status = 'failed';
                        fullTask.error = error_1 instanceof Error ? error_1.message : 'Unknown error';
                        this.setStatus('error');
                        return [3 /*break*/, 4];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    BaseAgent.prototype.getTaskStatus = function (taskId) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/, this.currentTasks.get(taskId)];
            });
        });
    };
    BaseAgent.prototype.getAllTasks = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/, Array.from(this.currentTasks.values())];
            });
        });
    };
    // Communication interface implementation
    BaseAgent.prototype.sendMessage = function (recipientId, message, metadata) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                // In a real implementation, this would integrate with a message broker
                console.log("".concat(this.name, " -> ").concat(recipientId, ": ").concat(message), metadata);
                return [2 /*return*/];
            });
        });
    };
    BaseAgent.prototype.receiveMessage = function (senderId, message, metadata) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        this.messageQueue.push({ from: senderId, message: message, metadata: metadata });
                        return [4 /*yield*/, this.processMessage(senderId, message, metadata)];
                    case 1:
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        });
    };
    BaseAgent.prototype.broadcastMessage = function (message, metadata) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                // In a real implementation, this would broadcast to all team members
                console.log("".concat(this.name, " broadcasts: ").concat(message), metadata);
                return [2 /*return*/];
            });
        });
    };
    BaseAgent.prototype.processMessage = function (senderId, message, metadata) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                // Override in subclasses for custom message processing
                console.log("".concat(this.name, " received message from ").concat(senderId, ": ").concat(message));
                return [2 /*return*/];
            });
        });
    };
    // OpenAI SDK integration
    BaseAgent.prototype.callOpenAI = function (prompt, context) {
        var _a, _b;
        return __awaiter(this, void 0, void 0, function () {
            var systemPrompt, response, error_2;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        _c.trys.push([0, 2, , 3]);
                        // Check if OpenAI client is available (server-side only)
                        if (!this.openaiClient) {
                            throw new Error('OpenAI client is not available in this environment');
                        }
                        systemPrompt = this.buildSystemPrompt(context);
                        return [4 /*yield*/, this.openaiClient.chat.completions.create({
                                model: this.config.model || 'gpt-4o-mini',
                                messages: [
                                    { role: 'system', content: systemPrompt },
                                    { role: 'user', content: prompt }
                                ],
                                temperature: (_a = this.config.temperature) !== null && _a !== void 0 ? _a : 0.7,
                                max_tokens: (_b = this.config.maxTokens) !== null && _b !== void 0 ? _b : 2000
                            })];
                    case 1:
                        response = _c.sent();
                        return [2 /*return*/, ((_b = (_a = response.choices[0]) === null || _a === void 0 ? void 0 : _a.message) === null || _b === void 0 ? void 0 : _b.content) || 'No response generated'];
                    case 2:
                        error_2 = _c.sent();
                        console.error("OpenAI API call failed for agent ".concat(this.name, ":"), error_2);
                        throw new Error("AI processing failed: ".concat(error_2 instanceof Error ? error_2.message : 'Unknown error'));
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    BaseAgent.prototype.buildSystemPrompt = function (context) {
        var basePrompt = this.config.systemPrompt || this.getDefaultSystemPrompt();
        var contextInfo = context ? "\n\nContext: ".concat(JSON.stringify(context, null, 2)) : '';
        var capabilitiesInfo = "\n\nCapabilities: ".concat(this.capabilities.map(function (cap) { return "- ".concat(cap.name, ": ").concat(cap.description); }).join('\n'));
        return "".concat(basePrompt).concat(contextInfo).concat(capabilitiesInfo);
    };
    // Capability management
    BaseAgent.prototype.hasCapability = function (capabilityName) {
        return this.capabilities.some(function (cap) { return cap.name === capabilityName; });
    };
    BaseAgent.prototype.getCapability = function (capabilityName) {
        return this.capabilities.find(function (cap) { return cap.name === capabilityName; });
    };
    // Lifecycle methods
    BaseAgent.prototype.initialize = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                this.setStatus('active');
                console.log("Agent ".concat(this.name, " initialized successfully"));
                return [2 /*return*/];
            });
        });
    };
    BaseAgent.prototype.shutdown = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                this.setStatus('offline');
                this.currentTasks.clear();
                this.messageQueue.length = 0;
                console.log("Agent ".concat(this.name, " shut down successfully"));
                return [2 /*return*/];
            });
        });
    };
    // Health check
    BaseAgent.prototype.healthCheck = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/, {
                        status: this._status,
                        activeTasks: this.currentTasks.size,
                        queuedMessages: this.messageQueue.length,
                        lastActivity: new Date()
                    }];
            });
        });
    };
    return BaseAgent;
}());
exports.BaseAgent = BaseAgent;

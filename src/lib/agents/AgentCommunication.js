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
exports.agentCommunication = exports.AgentCommunicationSystem = exports.MessagePriority = exports.MessageType = void 0;
var events_1 = require("events");
var MessageType;
(function (MessageType) {
    MessageType["TASK_ASSIGNMENT"] = "task_assignment";
    MessageType["TASK_UPDATE"] = "task_update";
    MessageType["TASK_COMPLETION"] = "task_completion";
    MessageType["COLLABORATION_REQUEST"] = "collaboration_request";
    MessageType["COLLABORATION_RESPONSE"] = "collaboration_response";
    MessageType["RESOURCE_REQUEST"] = "resource_request";
    MessageType["RESOURCE_RESPONSE"] = "resource_response";
    MessageType["STATUS_UPDATE"] = "status_update";
    MessageType["HANDOFF_REQUEST"] = "handoff_request";
    MessageType["HANDOFF_RESPONSE"] = "handoff_response";
    MessageType["CONFLICT_NOTIFICATION"] = "conflict_notification";
    MessageType["CONSENSUS_REQUEST"] = "consensus_request";
    MessageType["CONSENSUS_RESPONSE"] = "consensus_response";
    MessageType["BROADCAST"] = "broadcast";
    MessageType["DIRECT_MESSAGE"] = "direct_message";
    MessageType["WORKFLOW_EVENT"] = "workflow_event";
    MessageType["SYSTEM_NOTIFICATION"] = "system_notification";
})(MessageType = exports.MessageType || (exports.MessageType = {}));
var MessagePriority;
(function (MessagePriority) {
    MessagePriority["LOW"] = "low";
    MessagePriority["MEDIUM"] = "medium";
    MessagePriority["HIGH"] = "high";
    MessagePriority["URGENT"] = "urgent";
})(MessagePriority = exports.MessagePriority || (exports.MessagePriority = {}));
var AgentCommunicationSystem = /** @class */ (function (_super) {
    __extends(AgentCommunicationSystem, _super);
    function AgentCommunicationSystem() {
        var _this = _super.call(this) || this;
        _this.messages = new Map();
        _this.channels = new Map();
        _this.subscriptions = new Map();
        _this.messageHistory = [];
        _this.maxHistorySize = 10000;
        _this.setupCleanupInterval();
        return _this;
    }
    AgentCommunicationSystem.getInstance = function () {
        if (!AgentCommunicationSystem.instance) {
            AgentCommunicationSystem.instance = new AgentCommunicationSystem();
        }
        return AgentCommunicationSystem.instance;
    };
    /**
     * Send a message from one agent to another or multiple agents
     */
    AgentCommunicationSystem.prototype.sendMessage = function (message) {
        return __awaiter(this, void 0, void 0, function () {
            var messageId, fullMessage, recipients, _i, recipients_1, recipientId;
            var _this = this;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        messageId = this.generateMessageId();
                        fullMessage = __assign(__assign({}, message), { id: messageId, timestamp: new Date() });
                        // Store message
                        this.messages.set(messageId, fullMessage);
                        this.addToHistory(fullMessage);
                        // Handle TTL
                        if (fullMessage.ttl) {
                            setTimeout(function () {
                                _this.messages["delete"](messageId);
                            }, fullMessage.ttl);
                        }
                        recipients = Array.isArray(message.to) ? message.to : [message.to];
                        _i = 0, recipients_1 = recipients;
                        _a.label = 1;
                    case 1:
                        if (!(_i < recipients_1.length)) return [3 /*break*/, 4];
                        recipientId = recipients_1[_i];
                        return [4 /*yield*/, this.routeMessage(fullMessage, recipientId)];
                    case 2:
                        _a.sent();
                        _a.label = 3;
                    case 3:
                        _i++;
                        return [3 /*break*/, 1];
                    case 4:
                        // Emit event for monitoring
                        this.emit('message_sent', fullMessage);
                        return [2 /*return*/, messageId];
                }
            });
        });
    };
    /**
     * Subscribe an agent to specific message types
     */
    AgentCommunicationSystem.prototype.subscribe = function (subscription) {
        var agentSubscriptions = this.subscriptions.get(subscription.agentId) || [];
        agentSubscriptions.push(subscription);
        this.subscriptions.set(subscription.agentId, agentSubscriptions);
        this.emit('agent_subscribed', subscription);
    };
    /**
     * Unsubscribe an agent from message types
     */
    AgentCommunicationSystem.prototype.unsubscribe = function (agentId, messageTypes) {
        var agentSubscriptions = this.subscriptions.get(agentId) || [];
        if (!messageTypes) {
            // Remove all subscriptions for this agent
            this.subscriptions["delete"](agentId);
        }
        else {
            // Remove specific message type subscriptions
            var filteredSubscriptions = agentSubscriptions.filter(function (sub) {
                return !messageTypes.some(function (type) { return sub.messageTypes.includes(type); });
            });
            this.subscriptions.set(agentId, filteredSubscriptions);
        }
        this.emit('agent_unsubscribed', { agentId: agentId, messageTypes: messageTypes });
    };
    /**
     * Create a communication channel
     */
    AgentCommunicationSystem.prototype.createChannel = function (name, type, participants, metadata) {
        var channelId = this.generateChannelId();
        var channel = {
            id: channelId,
            name: name,
            type: type,
            participants: participants,
            metadata: metadata,
            created: new Date(),
            lastActivity: new Date()
        };
        this.channels.set(channelId, channel);
        this.emit('channel_created', channel);
        return channelId;
    };
    /**
     * Add participants to a channel
     */
    AgentCommunicationSystem.prototype.addToChannel = function (channelId, participants) {
        var _a;
        var channel = this.channels.get(channelId);
        if (!channel) {
            throw new Error("Channel ".concat(channelId, " not found"));
        }
        (_a = channel.participants).push.apply(_a, participants);
        channel.lastActivity = new Date();
        this.emit('channel_updated', channel);
    };
    /**
     * Remove participants from a channel
     */
    AgentCommunicationSystem.prototype.removeFromChannel = function (channelId, participants) {
        var channel = this.channels.get(channelId);
        if (!channel) {
            throw new Error("Channel ".concat(channelId, " not found"));
        }
        channel.participants = channel.participants.filter(function (p) { return !participants.includes(p); });
        channel.lastActivity = new Date();
        this.emit('channel_updated', channel);
    };
    /**
     * Send a message to a channel
     */
    AgentCommunicationSystem.prototype.sendToChannel = function (channelId, from, content, type, metadata) {
        if (type === void 0) { type = MessageType.DIRECT_MESSAGE; }
        return __awaiter(this, void 0, void 0, function () {
            var channel, recipients;
            return __generator(this, function (_a) {
                channel = this.channels.get(channelId);
                if (!channel) {
                    throw new Error("Channel ".concat(channelId, " not found"));
                }
                recipients = channel.participants.filter(function (p) { return p !== from; });
                return [2 /*return*/, this.sendMessage({
                        from: from,
                        to: recipients,
                        type: type,
                        content: content,
                        metadata: __assign(__assign({}, metadata), { channelId: channelId, channelName: channel.name }),
                        priority: MessagePriority.MEDIUM
                    })];
            });
        });
    };
    /**
     * Broadcast a message to all registered agents
     */
    AgentCommunicationSystem.prototype.broadcast = function (from, content, type, metadata) {
        if (type === void 0) { type = MessageType.BROADCAST; }
        return __awaiter(this, void 0, void 0, function () {
            var allAgents;
            return __generator(this, function (_a) {
                allAgents = Array.from(this.subscriptions.keys());
                return [2 /*return*/, this.sendMessage({
                        from: from,
                        to: allAgents,
                        type: type,
                        content: content,
                        metadata: metadata,
                        priority: MessagePriority.MEDIUM
                    })];
            });
        });
    };
    /**
     * Get messages for an agent with optional filtering
     */
    AgentCommunicationSystem.prototype.getMessages = function (agentId, filter) {
        var messages = this.messageHistory.filter(function (msg) {
            var isRecipient = Array.isArray(msg.to) ? msg.to.includes(agentId) : msg.to === agentId;
            var isSender = msg.from === agentId;
            if (!isRecipient && !isSender)
                return false;
            if (filter) {
                if (filter.type && !filter.type.includes(msg.type))
                    return false;
                if (filter.priority && !filter.priority.includes(msg.priority))
                    return false;
                if (filter.from && !filter.from.includes(msg.from))
                    return false;
                if (filter.maxAge && (Date.now() - msg.timestamp.getTime()) > filter.maxAge)
                    return false;
            }
            return true;
        });
        return messages.sort(function (a, b) { return b.timestamp.getTime() - a.timestamp.getTime(); });
    };
    /**
     * Get conversation between two agents
     */
    AgentCommunicationSystem.prototype.getConversation = function (agentId1, agentId2) {
        return this.messageHistory.filter(function (msg) {
            var isFromAgent1 = msg.from === agentId1;
            var isFromAgent2 = msg.from === agentId2;
            var isToAgent1 = Array.isArray(msg.to) ? msg.to.includes(agentId1) : msg.to === agentId1;
            var isToAgent2 = Array.isArray(msg.to) ? msg.to.includes(agentId2) : msg.to === agentId2;
            return (isFromAgent1 && isToAgent2) || (isFromAgent2 && isToAgent1);
        }).sort(function (a, b) { return a.timestamp.getTime() - b.timestamp.getTime(); });
    };
    /**
     * Get all channels for an agent
     */
    AgentCommunicationSystem.prototype.getChannelsForAgent = function (agentId) {
        return Array.from(this.channels.values()).filter(function (channel) {
            return channel.participants.includes(agentId);
        });
    };
    /**
     * Get channel by ID
     */
    AgentCommunicationSystem.prototype.getChannel = function (channelId) {
        return this.channels.get(channelId);
    };
    /**
     * Get communication statistics
     */
    AgentCommunicationSystem.prototype.getStatistics = function () {
        var _this = this;
        var messagesByType = Object.values(MessageType).reduce(function (acc, type) {
            acc[type] = _this.messageHistory.filter(function (msg) { return msg.type === type; }).length;
            return acc;
        }, {});
        var now = Date.now();
        var messagesLast24h = this.messageHistory.filter(function (msg) {
            return now - msg.timestamp.getTime() < 24 * 60 * 60 * 1000;
        }).length;
        return {
            totalMessages: this.messageHistory.length,
            messagesByType: messagesByType,
            activeChannels: this.channels.size,
            activeSubscriptions: Array.from(this.subscriptions.values()).flat().length,
            messagesLast24h: messagesLast24h
        };
    };
    /**
     * Clean up old messages and expired data
     */
    AgentCommunicationSystem.prototype.cleanup = function () {
        var now = Date.now();
        // Clean up expired messages
        for (var _i = 0, _a = this.messages.entries(); _i < _a.length; _i++) {
            var _b = _a[_i], messageId = _b[0], message = _b[1];
            if (message.ttl && now - message.timestamp.getTime() > message.ttl) {
                this.messages["delete"](messageId);
            }
        }
        // Trim message history if it exceeds max size
        if (this.messageHistory.length > this.maxHistorySize) {
            this.messageHistory = this.messageHistory
                .sort(function (a, b) { return b.timestamp.getTime() - a.timestamp.getTime(); })
                .slice(0, this.maxHistorySize);
        }
        this.emit('cleanup_completed', { messagesRemoved: this.messageHistory.length });
    };
    AgentCommunicationSystem.prototype.routeMessage = function (message, recipientId) {
        return __awaiter(this, void 0, void 0, function () {
            var subscriptions, _i, subscriptions_1, subscription, error_1;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        subscriptions = this.subscriptions.get(recipientId) || [];
                        _i = 0, subscriptions_1 = subscriptions;
                        _a.label = 1;
                    case 1:
                        if (!(_i < subscriptions_1.length)) return [3 /*break*/, 6];
                        subscription = subscriptions_1[_i];
                        if (!this.matchesSubscription(message, subscription)) return [3 /*break*/, 5];
                        _a.label = 2;
                    case 2:
                        _a.trys.push([2, 4, , 5]);
                        return [4 /*yield*/, subscription.callback(message)];
                    case 3:
                        _a.sent();
                        return [3 /*break*/, 5];
                    case 4:
                        error_1 = _a.sent();
                        console.error("Error delivering message to ".concat(recipientId, ":"), error_1);
                        this.emit('message_delivery_failed', { message: message, recipientId: recipientId, error: error_1 });
                        return [3 /*break*/, 5];
                    case 5:
                        _i++;
                        return [3 /*break*/, 1];
                    case 6: return [2 /*return*/];
                }
            });
        });
    };
    AgentCommunicationSystem.prototype.matchesSubscription = function (message, subscription) {
        if (!subscription.messageTypes.includes(message.type)) {
            return false;
        }
        if (subscription.filter) {
            var filter = subscription.filter;
            if (filter.type && !filter.type.includes(message.type))
                return false;
            if (filter.priority && !filter.priority.includes(message.priority))
                return false;
            if (filter.from && !filter.from.includes(message.from))
                return false;
            if (filter.maxAge && (Date.now() - message.timestamp.getTime()) > filter.maxAge)
                return false;
        }
        return true;
    };
    AgentCommunicationSystem.prototype.addToHistory = function (message) {
        this.messageHistory.push(message);
        // Keep history size manageable
        if (this.messageHistory.length > this.maxHistorySize) {
            this.messageHistory.shift();
        }
    };
    AgentCommunicationSystem.prototype.generateMessageId = function () {
        return "msg_".concat(Date.now(), "_").concat(Math.random().toString(36).substr(2, 9));
    };
    AgentCommunicationSystem.prototype.generateChannelId = function () {
        return "channel_".concat(Date.now(), "_").concat(Math.random().toString(36).substr(2, 9));
    };
    AgentCommunicationSystem.prototype.setupCleanupInterval = function () {
        var _this = this;
        this.cleanupInterval = setInterval(function () {
            _this.cleanup();
        }, 60000); // Clean up every minute
    };
    /**
     * Shutdown the communication system
     */
    AgentCommunicationSystem.prototype.shutdown = function () {
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
        }
        this.messages.clear();
        this.channels.clear();
        this.subscriptions.clear();
        this.messageHistory = [];
        this.removeAllListeners();
    };
    return AgentCommunicationSystem;
}(events_1.EventEmitter));
exports.AgentCommunicationSystem = AgentCommunicationSystem;
exports.agentCommunication = AgentCommunicationSystem.getInstance();

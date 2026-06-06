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
exports.agentCoordination = exports.AgentCoordinationManager = exports.DeadlockResolutionStrategy = exports.LockType = exports.CoordinationPriority = exports.CoordinationStatus = exports.CoordinationEventType = void 0;
var events_1 = require("events");
var AgentCommunication_1 = require("./AgentCommunication");
var CoordinationEventType;
(function (CoordinationEventType) {
    CoordinationEventType["SYNCHRONIZATION_POINT"] = "synchronization_point";
    CoordinationEventType["RESOURCE_LOCK"] = "resource_lock";
    CoordinationEventType["RESOURCE_UNLOCK"] = "resource_unlock";
    CoordinationEventType["BARRIER_WAIT"] = "barrier_wait";
    CoordinationEventType["CONSENSUS_REQUEST"] = "consensus_request";
    CoordinationEventType["LEADER_ELECTION"] = "leader_election";
    CoordinationEventType["COORDINATION_HANDOFF"] = "coordination_handoff";
    CoordinationEventType["DEADLOCK_DETECTION"] = "deadlock_detection";
    CoordinationEventType["RECOVERY_INITIATION"] = "recovery_initiation";
})(CoordinationEventType = exports.CoordinationEventType || (exports.CoordinationEventType = {}));
var CoordinationStatus;
(function (CoordinationStatus) {
    CoordinationStatus["PENDING"] = "pending";
    CoordinationStatus["IN_PROGRESS"] = "in_progress";
    CoordinationStatus["COMPLETED"] = "completed";
    CoordinationStatus["FAILED"] = "failed";
    CoordinationStatus["TIMEOUT"] = "timeout";
})(CoordinationStatus = exports.CoordinationStatus || (exports.CoordinationStatus = {}));
var CoordinationPriority;
(function (CoordinationPriority) {
    CoordinationPriority["LOW"] = "low";
    CoordinationPriority["MEDIUM"] = "medium";
    CoordinationPriority["HIGH"] = "high";
    CoordinationPriority["CRITICAL"] = "critical";
})(CoordinationPriority = exports.CoordinationPriority || (exports.CoordinationPriority = {}));
var LockType;
(function (LockType) {
    LockType["SHARED"] = "shared";
    LockType["EXCLUSIVE"] = "exclusive";
})(LockType = exports.LockType || (exports.LockType = {}));
var DeadlockResolutionStrategy;
(function (DeadlockResolutionStrategy) {
    DeadlockResolutionStrategy["TIMEOUT"] = "timeout";
    DeadlockResolutionStrategy["PRIORITY_BASED"] = "priority_based";
    DeadlockResolutionStrategy["RESOURCE_PREEMPTION"] = "resource_preemption";
    DeadlockResolutionStrategy["TRANSACTION_ROLLBACK"] = "transaction_rollback";
})(DeadlockResolutionStrategy = exports.DeadlockResolutionStrategy || (exports.DeadlockResolutionStrategy = {}));
var AgentCoordinationManager = /** @class */ (function (_super) {
    __extends(AgentCoordinationManager, _super);
    function AgentCoordinationManager() {
        var _this = _super.call(this) || this;
        _this.coordinationEvents = new Map();
        _this.synchronizationPoints = new Map();
        _this.resourceLocks = new Map();
        _this.consensusRequests = new Map();
        _this.leaderElections = new Map();
        _this.agents = new Map();
        _this.setupMessageHandling();
        _this.startDeadlockDetector();
        _this.startLockCleanup();
        return _this;
    }
    AgentCoordinationManager.getInstance = function () {
        if (!AgentCoordinationManager.instance) {
            AgentCoordinationManager.instance = new AgentCoordinationManager();
        }
        return AgentCoordinationManager.instance;
    };
    /**
     * Register an agent with the coordination manager
     */
    AgentCoordinationManager.prototype.registerAgent = function (agent) {
        var _this = this;
        this.agents.set(agent.id, agent);
        // Subscribe to coordination messages
        AgentCommunication_1.agentCommunication.subscribe({
            agentId: agent.id,
            messageTypes: [
                AgentCommunication_1.MessageType.CONSENSUS_REQUEST,
                AgentCommunication_1.MessageType.CONSENSUS_RESPONSE,
                AgentCommunication_1.MessageType.WORKFLOW_EVENT
            ],
            callback: function (message) { return __awaiter(_this, void 0, void 0, function () {
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.handleCoordinationMessage(agent.id, message)];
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
     * Create a synchronization point
     */
    AgentCoordinationManager.prototype.createSynchronizationPoint = function (name, requiredParticipants, options) {
        var _this = this;
        if (options === void 0) { options = {}; }
        var id = this.generateId('sync');
        var syncPoint = {
            id: id,
            name: name,
            requiredParticipants: requiredParticipants,
            arrivedParticipants: new Set(),
            waitingParticipants: new Set(),
            barrier: options.barrier || false,
            timeout: options.timeout,
            callback: options.callback,
            metadata: options.metadata
        };
        this.synchronizationPoints.set(id, syncPoint);
        this.emit('sync_point_created', syncPoint);
        // Setup timeout if specified
        if (options.timeout) {
            setTimeout(function () {
                _this.handleSyncPointTimeout(id);
            }, options.timeout);
        }
        return id;
    };
    /**
     * Agent arrives at synchronization point
     */
    AgentCoordinationManager.prototype.arriveAtSyncPoint = function (syncPointId, agentId) {
        return __awaiter(this, void 0, void 0, function () {
            var syncPoint;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        syncPoint = this.synchronizationPoints.get(syncPointId);
                        if (!syncPoint) {
                            throw new Error("Synchronization point ".concat(syncPointId, " not found"));
                        }
                        if (!syncPoint.requiredParticipants.includes(agentId)) {
                            throw new Error("Agent ".concat(agentId, " not required at sync point ").concat(syncPointId));
                        }
                        syncPoint.arrivedParticipants.add(agentId);
                        syncPoint.waitingParticipants["delete"](agentId);
                        this.emit('agent_arrived_at_sync', { syncPoint: syncPoint, agentId: agentId });
                        if (!(syncPoint.arrivedParticipants.size === syncPoint.requiredParticipants.length)) return [3 /*break*/, 2];
                        return [4 /*yield*/, this.releaseSyncPoint(syncPointId)];
                    case 1:
                        _a.sent();
                        return [3 /*break*/, 4];
                    case 2:
                        if (!syncPoint.barrier) return [3 /*break*/, 4];
                        // Agent waits at barrier
                        syncPoint.waitingParticipants.add(agentId);
                        // Notify agent to wait
                        return [4 /*yield*/, AgentCommunication_1.agentCommunication.sendMessage({
                                from: 'coordination_manager',
                                to: agentId,
                                type: AgentCommunication_1.MessageType.WORKFLOW_EVENT,
                                content: JSON.stringify({
                                    action: 'wait_at_barrier',
                                    syncPointId: syncPointId,
                                    waitingFor: syncPoint.requiredParticipants.length - syncPoint.arrivedParticipants.size
                                }),
                                priority: AgentCommunication_1.MessagePriority.MEDIUM
                            })];
                    case 3:
                        // Notify agent to wait
                        _a.sent();
                        _a.label = 4;
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Release synchronization point
     */
    AgentCoordinationManager.prototype.releaseSyncPoint = function (syncPointId) {
        return __awaiter(this, void 0, void 0, function () {
            var syncPoint, error_1, _i, _a, agentId;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        syncPoint = this.synchronizationPoints.get(syncPointId);
                        if (!syncPoint)
                            return [2 /*return*/];
                        if (!syncPoint.callback) return [3 /*break*/, 4];
                        _b.label = 1;
                    case 1:
                        _b.trys.push([1, 3, , 4]);
                        return [4 /*yield*/, syncPoint.callback(Array.from(syncPoint.arrivedParticipants))];
                    case 2:
                        _b.sent();
                        return [3 /*break*/, 4];
                    case 3:
                        error_1 = _b.sent();
                        this.emit('sync_point_error', { syncPoint: syncPoint, error: error_1 });
                        return [3 /*break*/, 4];
                    case 4:
                        _i = 0, _a = syncPoint.arrivedParticipants;
                        _b.label = 5;
                    case 5:
                        if (!(_i < _a.length)) return [3 /*break*/, 8];
                        agentId = _a[_i];
                        return [4 /*yield*/, AgentCommunication_1.agentCommunication.sendMessage({
                                from: 'coordination_manager',
                                to: agentId,
                                type: AgentCommunication_1.MessageType.WORKFLOW_EVENT,
                                content: JSON.stringify({
                                    action: 'sync_point_released',
                                    syncPointId: syncPointId
                                }),
                                priority: AgentCommunication_1.MessagePriority.HIGH
                            })];
                    case 6:
                        _b.sent();
                        _b.label = 7;
                    case 7:
                        _i++;
                        return [3 /*break*/, 5];
                    case 8:
                        this.synchronizationPoints["delete"](syncPointId);
                        this.emit('sync_point_released', syncPoint);
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Handle sync point timeout
     */
    AgentCoordinationManager.prototype.handleSyncPointTimeout = function (syncPointId) {
        return __awaiter(this, void 0, void 0, function () {
            var syncPoint, missingParticipants;
            return __generator(this, function (_a) {
                syncPoint = this.synchronizationPoints.get(syncPointId);
                if (!syncPoint)
                    return [2 /*return*/];
                missingParticipants = syncPoint.requiredParticipants.filter(function (p) { return !syncPoint.arrivedParticipants.has(p); });
                this.emit('sync_point_timeout', { syncPoint: syncPoint, missingParticipants: missingParticipants });
                // Clean up
                this.synchronizationPoints["delete"](syncPointId);
                return [2 /*return*/];
            });
        });
    };
    /**
     * Acquire a resource lock
     */
    AgentCoordinationManager.prototype.acquireLock = function (resourceId, agentId, lockType, options) {
        if (lockType === void 0) { lockType = LockType.EXCLUSIVE; }
        if (options === void 0) { options = {}; }
        return __awaiter(this, void 0, void 0, function () {
            var existingLock, lock;
            var _this = this;
            return __generator(this, function (_a) {
                existingLock = this.resourceLocks.get(resourceId);
                if (!existingLock) {
                    lock = {
                        id: this.generateId('lock'),
                        resourceId: resourceId,
                        holderId: agentId,
                        type: lockType,
                        acquired: new Date(),
                        ttl: options.ttl,
                        waitQueue: [],
                        metadata: { priority: options.priority || CoordinationPriority.MEDIUM }
                    };
                    this.resourceLocks.set(resourceId, lock);
                    this.emit('lock_acquired', { lock: lock, agentId: agentId });
                    // Setup TTL if specified
                    if (options.ttl) {
                        setTimeout(function () {
                            _this.releaseLock(resourceId, agentId);
                        }, options.ttl);
                    }
                    return [2 /*return*/, true];
                }
                // Check if lock is compatible
                if (existingLock.type === LockType.SHARED && lockType === LockType.SHARED) {
                    // Can share the lock
                    existingLock.holderId = "".concat(existingLock.holderId, ",").concat(agentId);
                    this.emit('lock_shared', { lock: existingLock, agentId: agentId });
                    return [2 /*return*/, true];
                }
                // Add to wait queue
                existingLock.waitQueue.push({
                    agentId: agentId,
                    requested: new Date(),
                    priority: options.priority || CoordinationPriority.MEDIUM
                });
                // Sort wait queue by priority
                existingLock.waitQueue.sort(function (a, b) {
                    var _a;
                    var priorityOrder = (_a = {},
                        _a[CoordinationPriority.CRITICAL] = 4,
                        _a[CoordinationPriority.HIGH] = 3,
                        _a[CoordinationPriority.MEDIUM] = 2,
                        _a[CoordinationPriority.LOW] = 1,
                        _a);
                    return priorityOrder[b.priority] - priorityOrder[a.priority];
                });
                this.emit('lock_queued', { resourceId: resourceId, agentId: agentId });
                // Handle timeout if specified
                if (options.timeout) {
                    setTimeout(function () {
                        _this.removeFromWaitQueue(resourceId, agentId);
                    }, options.timeout);
                }
                return [2 /*return*/, false];
            });
        });
    };
    /**
     * Release a resource lock
     */
    AgentCoordinationManager.prototype.releaseLock = function (resourceId, agentId) {
        return __awaiter(this, void 0, void 0, function () {
            var lock, holders, newHolders, nextWaiter;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        lock = this.resourceLocks.get(resourceId);
                        if (!lock)
                            return [2 /*return*/];
                        if (!lock.holderId.includes(agentId)) {
                            throw new Error("Agent ".concat(agentId, " does not hold lock on resource ").concat(resourceId));
                        }
                        holders = lock.holderId.split(',');
                        newHolders = holders.filter(function (h) { return h !== agentId; });
                        if (!(newHolders.length === 0)) return [3 /*break*/, 4];
                        if (!(lock.waitQueue.length > 0)) return [3 /*break*/, 2];
                        nextWaiter = lock.waitQueue.shift();
                        lock.holderId = nextWaiter.agentId;
                        lock.acquired = new Date();
                        // Notify the waiting agent
                        return [4 /*yield*/, AgentCommunication_1.agentCommunication.sendMessage({
                                from: 'coordination_manager',
                                to: nextWaiter.agentId,
                                type: AgentCommunication_1.MessageType.WORKFLOW_EVENT,
                                content: JSON.stringify({
                                    action: 'lock_acquired',
                                    resourceId: resourceId,
                                    lockId: lock.id
                                }),
                                priority: AgentCommunication_1.MessagePriority.HIGH
                            })];
                    case 1:
                        // Notify the waiting agent
                        _a.sent();
                        this.emit('lock_transferred', { lock: lock, newHolder: nextWaiter.agentId });
                        return [3 /*break*/, 3];
                    case 2:
                        // No waiters, remove lock
                        this.resourceLocks["delete"](resourceId);
                        this.emit('lock_released', { resourceId: resourceId, agentId: agentId });
                        _a.label = 3;
                    case 3: return [3 /*break*/, 5];
                    case 4:
                        // Still has other holders (shared lock)
                        lock.holderId = newHolders.join(',');
                        this.emit('lock_partially_released', { lock: lock, agentId: agentId });
                        _a.label = 5;
                    case 5: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Remove agent from wait queue
     */
    AgentCoordinationManager.prototype.removeFromWaitQueue = function (resourceId, agentId) {
        var lock = this.resourceLocks.get(resourceId);
        if (!lock)
            return;
        lock.waitQueue = lock.waitQueue.filter(function (w) { return w.agentId !== agentId; });
        this.emit('lock_wait_timeout', { resourceId: resourceId, agentId: agentId });
    };
    /**
     * Start consensus request
     */
    AgentCoordinationManager.prototype.startConsensus = function (question, options, participants, threshold, deadline) {
        if (threshold === void 0) { threshold = 75; }
        return __awaiter(this, void 0, void 0, function () {
            var id, consensus, _i, participants_1, agentId;
            var _this = this;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        id = this.generateId('consensus');
                        consensus = {
                            id: id,
                            question: question,
                            options: options,
                            participants: participants,
                            votes: new Map(),
                            threshold: threshold,
                            deadline: deadline,
                            status: CoordinationStatus.PENDING
                        };
                        this.consensusRequests.set(id, consensus);
                        consensus.status = CoordinationStatus.IN_PROGRESS;
                        _i = 0, participants_1 = participants;
                        _a.label = 1;
                    case 1:
                        if (!(_i < participants_1.length)) return [3 /*break*/, 4];
                        agentId = participants_1[_i];
                        return [4 /*yield*/, AgentCommunication_1.agentCommunication.sendMessage({
                                from: 'coordination_manager',
                                to: agentId,
                                type: AgentCommunication_1.MessageType.CONSENSUS_REQUEST,
                                content: JSON.stringify({
                                    consensusId: id,
                                    question: question,
                                    options: options,
                                    deadline: deadline === null || deadline === void 0 ? void 0 : deadline.toISOString()
                                }),
                                priority: AgentCommunication_1.MessagePriority.HIGH
                            })];
                    case 2:
                        _a.sent();
                        _a.label = 3;
                    case 3:
                        _i++;
                        return [3 /*break*/, 1];
                    case 4:
                        this.emit('consensus_started', consensus);
                        // Setup deadline timer
                        if (deadline) {
                            setTimeout(function () {
                                _this.handleConsensusDeadline(id);
                            }, deadline.getTime() - Date.now());
                        }
                        return [2 /*return*/, id];
                }
            });
        });
    };
    /**
     * Submit vote for consensus
     */
    AgentCoordinationManager.prototype.submitVote = function (consensusId, agentId, vote) {
        return __awaiter(this, void 0, void 0, function () {
            var consensus;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        consensus = this.consensusRequests.get(consensusId);
                        if (!consensus) {
                            throw new Error("Consensus request ".concat(consensusId, " not found"));
                        }
                        if (!consensus.participants.includes(agentId)) {
                            throw new Error("Agent ".concat(agentId, " not a participant in consensus ").concat(consensusId));
                        }
                        if (!consensus.options.includes(vote)) {
                            throw new Error("Invalid vote option: ".concat(vote));
                        }
                        consensus.votes.set(agentId, vote);
                        this.emit('vote_submitted', { consensus: consensus, agentId: agentId, vote: vote });
                        // Check if consensus is reached
                        return [4 /*yield*/, this.checkConsensus(consensusId)];
                    case 1:
                        // Check if consensus is reached
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Check if consensus is reached
     */
    AgentCoordinationManager.prototype.checkConsensus = function (consensusId) {
        return __awaiter(this, void 0, void 0, function () {
            var consensus, totalVotes, totalParticipants, voteCounts, _i, _a, vote, maxVotes, winningOption, _b, _c, _d, option, count, percentage;
            return __generator(this, function (_e) {
                switch (_e.label) {
                    case 0:
                        consensus = this.consensusRequests.get(consensusId);
                        if (!consensus)
                            return [2 /*return*/];
                        totalVotes = consensus.votes.size;
                        totalParticipants = consensus.participants.length;
                        if (!(totalVotes === totalParticipants)) return [3 /*break*/, 4];
                        voteCounts = new Map();
                        for (_i = 0, _a = consensus.votes.values(); _i < _a.length; _i++) {
                            vote = _a[_i];
                            voteCounts.set(vote, (voteCounts.get(vote) || 0) + 1);
                        }
                        maxVotes = 0;
                        winningOption = '';
                        for (_b = 0, _c = voteCounts.entries(); _b < _c.length; _b++) {
                            _d = _c[_b], option = _d[0], count = _d[1];
                            if (count > maxVotes) {
                                maxVotes = count;
                                winningOption = option;
                            }
                        }
                        percentage = (maxVotes / totalParticipants) * 100;
                        if (!(percentage >= consensus.threshold)) return [3 /*break*/, 2];
                        consensus.result = winningOption;
                        consensus.status = CoordinationStatus.COMPLETED;
                        return [4 /*yield*/, this.notifyConsensusResult(consensusId)];
                    case 1:
                        _e.sent();
                        return [3 /*break*/, 4];
                    case 2:
                        consensus.status = CoordinationStatus.FAILED;
                        return [4 /*yield*/, this.notifyConsensusFailure(consensusId)];
                    case 3:
                        _e.sent();
                        _e.label = 4;
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Notify consensus result
     */
    AgentCoordinationManager.prototype.notifyConsensusResult = function (consensusId) {
        return __awaiter(this, void 0, void 0, function () {
            var consensus, _i, _a, agentId;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        consensus = this.consensusRequests.get(consensusId);
                        if (!consensus)
                            return [2 /*return*/];
                        _i = 0, _a = consensus.participants;
                        _b.label = 1;
                    case 1:
                        if (!(_i < _a.length)) return [3 /*break*/, 4];
                        agentId = _a[_i];
                        return [4 /*yield*/, AgentCommunication_1.agentCommunication.sendMessage({
                                from: 'coordination_manager',
                                to: agentId,
                                type: AgentCommunication_1.MessageType.CONSENSUS_RESPONSE,
                                content: JSON.stringify({
                                    consensusId: consensusId,
                                    result: consensus.result,
                                    status: 'completed'
                                }),
                                priority: AgentCommunication_1.MessagePriority.HIGH
                            })];
                    case 2:
                        _b.sent();
                        _b.label = 3;
                    case 3:
                        _i++;
                        return [3 /*break*/, 1];
                    case 4:
                        this.emit('consensus_reached', consensus);
                        this.consensusRequests["delete"](consensusId);
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Notify consensus failure
     */
    AgentCoordinationManager.prototype.notifyConsensusFailure = function (consensusId) {
        return __awaiter(this, void 0, void 0, function () {
            var consensus, _i, _a, agentId;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        consensus = this.consensusRequests.get(consensusId);
                        if (!consensus)
                            return [2 /*return*/];
                        _i = 0, _a = consensus.participants;
                        _b.label = 1;
                    case 1:
                        if (!(_i < _a.length)) return [3 /*break*/, 4];
                        agentId = _a[_i];
                        return [4 /*yield*/, AgentCommunication_1.agentCommunication.sendMessage({
                                from: 'coordination_manager',
                                to: agentId,
                                type: AgentCommunication_1.MessageType.CONSENSUS_RESPONSE,
                                content: JSON.stringify({
                                    consensusId: consensusId,
                                    status: 'failed',
                                    reason: 'Consensus threshold not reached'
                                }),
                                priority: AgentCommunication_1.MessagePriority.HIGH
                            })];
                    case 2:
                        _b.sent();
                        _b.label = 3;
                    case 3:
                        _i++;
                        return [3 /*break*/, 1];
                    case 4:
                        this.emit('consensus_failed', consensus);
                        this.consensusRequests["delete"](consensusId);
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Handle consensus deadline
     */
    AgentCoordinationManager.prototype.handleConsensusDeadline = function (consensusId) {
        return __awaiter(this, void 0, void 0, function () {
            var consensus;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        consensus = this.consensusRequests.get(consensusId);
                        if (!consensus || consensus.status !== CoordinationStatus.IN_PROGRESS)
                            return [2 /*return*/];
                        consensus.status = CoordinationStatus.TIMEOUT;
                        return [4 /*yield*/, this.notifyConsensusTimeout(consensusId)];
                    case 1:
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Notify consensus timeout
     */
    AgentCoordinationManager.prototype.notifyConsensusTimeout = function (consensusId) {
        return __awaiter(this, void 0, void 0, function () {
            var consensus, _i, _a, agentId;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        consensus = this.consensusRequests.get(consensusId);
                        if (!consensus)
                            return [2 /*return*/];
                        _i = 0, _a = consensus.participants;
                        _b.label = 1;
                    case 1:
                        if (!(_i < _a.length)) return [3 /*break*/, 4];
                        agentId = _a[_i];
                        return [4 /*yield*/, AgentCommunication_1.agentCommunication.sendMessage({
                                from: 'coordination_manager',
                                to: agentId,
                                type: AgentCommunication_1.MessageType.CONSENSUS_RESPONSE,
                                content: JSON.stringify({
                                    consensusId: consensusId,
                                    status: 'timeout'
                                }),
                                priority: AgentCommunication_1.MessagePriority.HIGH
                            })];
                    case 2:
                        _b.sent();
                        _b.label = 3;
                    case 3:
                        _i++;
                        return [3 /*break*/, 1];
                    case 4:
                        this.emit('consensus_timeout', consensus);
                        this.consensusRequests["delete"](consensusId);
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Start leader election
     */
    AgentCoordinationManager.prototype.startLeaderElection = function (candidates, metadata) {
        return __awaiter(this, void 0, void 0, function () {
            var id, election, _i, candidates_1, candidateId;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        id = this.generateId('election');
                        election = {
                            id: id,
                            candidates: candidates,
                            votes: new Map(),
                            term: Date.now(),
                            status: CoordinationStatus.IN_PROGRESS,
                            metadata: metadata
                        };
                        this.leaderElections.set(id, election);
                        _i = 0, candidates_1 = candidates;
                        _a.label = 1;
                    case 1:
                        if (!(_i < candidates_1.length)) return [3 /*break*/, 4];
                        candidateId = candidates_1[_i];
                        return [4 /*yield*/, AgentCommunication_1.agentCommunication.sendMessage({
                                from: 'coordination_manager',
                                to: candidateId,
                                type: AgentCommunication_1.MessageType.WORKFLOW_EVENT,
                                content: JSON.stringify({
                                    action: 'leader_election_started',
                                    electionId: id,
                                    candidates: candidates
                                }),
                                priority: AgentCommunication_1.MessagePriority.HIGH
                            })];
                    case 2:
                        _a.sent();
                        _a.label = 3;
                    case 3:
                        _i++;
                        return [3 /*break*/, 1];
                    case 4:
                        this.emit('leader_election_started', election);
                        return [2 /*return*/, id];
                }
            });
        });
    };
    /**
     * Detect deadlocks
     */
    AgentCoordinationManager.prototype.detectDeadlocks = function () {
        var waitGraph = new Map();
        // Build wait-for graph
        for (var _i = 0, _a = this.resourceLocks.values(); _i < _a.length; _i++) {
            var lock = _a[_i];
            var holders = lock.holderId.split(',');
            for (var _b = 0, _c = lock.waitQueue; _b < _c.length; _b++) {
                var waiter = _c[_b];
                if (!waitGraph.has(waiter.agentId)) {
                    waitGraph.set(waiter.agentId, new Set());
                }
                for (var _d = 0, holders_1 = holders; _d < holders_1.length; _d++) {
                    var holder = holders_1[_d];
                    waitGraph.get(waiter.agentId).add(holder);
                }
            }
        }
        // Detect cycles in wait graph
        var cycles = this.findCycles(waitGraph);
        for (var _e = 0, cycles_1 = cycles; _e < cycles_1.length; _e++) {
            var cycle = cycles_1[_e];
            var deadlock = {
                id: this.generateId('deadlock'),
                detectedAt: new Date(),
                involvedAgents: cycle,
                involvedResources: this.getResourcesInvolved(cycle),
                resolutionStrategy: DeadlockResolutionStrategy.TIMEOUT,
                resolved: false
            };
            this.emit('deadlock_detected', deadlock);
            this.resolveDeadlock(deadlock);
        }
    };
    /**
     * Find cycles in wait graph
     */
    AgentCoordinationManager.prototype.findCycles = function (graph) {
        var cycles = [];
        var visited = new Set();
        var recursionStack = new Set();
        var dfs = function (node, path) {
            if (recursionStack.has(node)) {
                var cycleStart = path.indexOf(node);
                if (cycleStart !== -1) {
                    cycles.push(path.slice(cycleStart));
                }
                return;
            }
            if (visited.has(node))
                return;
            visited.add(node);
            recursionStack.add(node);
            path.push(node);
            var neighbors = graph.get(node) || new Set();
            for (var _i = 0, neighbors_1 = neighbors; _i < neighbors_1.length; _i++) {
                var neighbor = neighbors_1[_i];
                dfs(neighbor, __spreadArray([], path, true));
            }
            recursionStack["delete"](node);
        };
        for (var _i = 0, _a = graph.keys(); _i < _a.length; _i++) {
            var node = _a[_i];
            if (!visited.has(node)) {
                dfs(node, []);
            }
        }
        return cycles;
    };
    /**
     * Get resources involved in deadlock
     */
    AgentCoordinationManager.prototype.getResourcesInvolved = function (involvedAgents) {
        var resources = [];
        var _loop_1 = function (resourceId, lock) {
            var holders = lock.holderId.split(',');
            var waiters = lock.waitQueue.map(function (w) { return w.agentId; });
            if (involvedAgents.some(function (agent) { return holders.includes(agent) || waiters.includes(agent); })) {
                resources.push(resourceId);
            }
        };
        for (var _i = 0, _a = this.resourceLocks.entries(); _i < _a.length; _i++) {
            var _b = _a[_i], resourceId = _b[0], lock = _b[1];
            _loop_1(resourceId, lock);
        }
        return resources;
    };
    /**
     * Resolve deadlock
     */
    AgentCoordinationManager.prototype.resolveDeadlock = function (deadlock) {
        return __awaiter(this, void 0, void 0, function () {
            var _a, oldestLock;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        _a = deadlock.resolutionStrategy;
                        switch (_a) {
                            case DeadlockResolutionStrategy.TIMEOUT: return [3 /*break*/, 1];
                            case DeadlockResolutionStrategy.PRIORITY_BASED: return [3 /*break*/, 4];
                        }
                        return [3 /*break*/, 5];
                    case 1:
                        oldestLock = this.findOldestLock(deadlock.involvedResources);
                        if (!oldestLock) return [3 /*break*/, 3];
                        return [4 /*yield*/, this.releaseLock(oldestLock.resourceId, oldestLock.holderId.split(',')[0])];
                    case 2:
                        _b.sent();
                        _b.label = 3;
                    case 3: return [3 /*break*/, 5];
                    case 4: 
                    // Release lock held by lowest priority agent
                    // Implementation depends on priority system
                    return [3 /*break*/, 5];
                    case 5:
                        deadlock.resolved = true;
                        this.emit('deadlock_resolved', deadlock);
                        return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Find oldest lock among involved resources
     */
    AgentCoordinationManager.prototype.findOldestLock = function (resourceIds) {
        var oldestLock = null;
        var oldestTime = Date.now();
        for (var _i = 0, resourceIds_1 = resourceIds; _i < resourceIds_1.length; _i++) {
            var resourceId = resourceIds_1[_i];
            var lock = this.resourceLocks.get(resourceId);
            if (lock && lock.acquired.getTime() < oldestTime) {
                oldestTime = lock.acquired.getTime();
                oldestLock = lock;
            }
        }
        return oldestLock;
    };
    /**
     * Handle coordination messages
     */
    AgentCoordinationManager.prototype.handleCoordinationMessage = function (agentId, message) {
        return __awaiter(this, void 0, void 0, function () {
            var data, _a, error_2;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        _b.trys.push([0, 4, , 5]);
                        data = JSON.parse(message.content);
                        _a = message.type;
                        switch (_a) {
                            case AgentCommunication_1.MessageType.CONSENSUS_RESPONSE: return [3 /*break*/, 1];
                        }
                        return [3 /*break*/, 3];
                    case 1: return [4 /*yield*/, this.submitVote(data.consensusId, agentId, data.vote)];
                    case 2:
                        _b.sent();
                        return [3 /*break*/, 3];
                    case 3: return [3 /*break*/, 5];
                    case 4:
                        error_2 = _b.sent();
                        console.error('Error handling coordination message:', error_2);
                        return [3 /*break*/, 5];
                    case 5: return [2 /*return*/];
                }
            });
        });
    };
    /**
     * Setup message handling
     */
    AgentCoordinationManager.prototype.setupMessageHandling = function () {
        var _this = this;
        AgentCommunication_1.agentCommunication.subscribe({
            agentId: 'coordination_manager',
            messageTypes: [AgentCommunication_1.MessageType.CONSENSUS_RESPONSE, AgentCommunication_1.MessageType.WORKFLOW_EVENT],
            callback: function (message) { return __awaiter(_this, void 0, void 0, function () {
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.handleCoordinationMessage(message.from, message)];
                        case 1:
                            _a.sent();
                            return [2 /*return*/];
                    }
                });
            }); }
        });
    };
    /**
     * Start deadlock detector
     */
    AgentCoordinationManager.prototype.startDeadlockDetector = function () {
        var _this = this;
        this.deadlockDetector = setInterval(function () {
            _this.detectDeadlocks();
        }, 10000); // Check every 10 seconds
    };
    /**
     * Start lock cleanup
     */
    AgentCoordinationManager.prototype.startLockCleanup = function () {
        var _this = this;
        this.lockCleanupTimer = setInterval(function () {
            _this.cleanupExpiredLocks();
        }, 60000); // Clean up every minute
    };
    /**
     * Clean up expired locks
     */
    AgentCoordinationManager.prototype.cleanupExpiredLocks = function () {
        var now = Date.now();
        for (var _i = 0, _a = this.resourceLocks.entries(); _i < _a.length; _i++) {
            var _b = _a[_i], resourceId = _b[0], lock = _b[1];
            if (lock.ttl && now - lock.acquired.getTime() > lock.ttl) {
                this.releaseLock(resourceId, lock.holderId.split(',')[0]);
            }
        }
    };
    /**
     * Generate unique ID
     */
    AgentCoordinationManager.prototype.generateId = function (prefix) {
        return "".concat(prefix, "_").concat(Date.now(), "_").concat(Math.random().toString(36).substr(2, 9));
    };
    /**
     * Get coordination statistics
     */
    AgentCoordinationManager.prototype.getStatistics = function () {
        var events = Array.from(this.coordinationEvents.values());
        var deadlocks = events.filter(function (e) { return e.type === CoordinationEventType.DEADLOCK_DETECTION; });
        return {
            activeSyncPoints: this.synchronizationPoints.size,
            activeLocks: this.resourceLocks.size,
            activeConsensus: this.consensusRequests.size,
            totalCoordinationEvents: events.length,
            deadlocksDetected: deadlocks.length,
            averageConsensusTime: 0 // Calculate based on completed consensus requests
        };
    };
    /**
     * Shutdown coordination manager
     */
    AgentCoordinationManager.prototype.shutdown = function () {
        if (this.deadlockDetector) {
            clearInterval(this.deadlockDetector);
        }
        if (this.lockCleanupTimer) {
            clearInterval(this.lockCleanupTimer);
        }
        this.coordinationEvents.clear();
        this.synchronizationPoints.clear();
        this.resourceLocks.clear();
        this.consensusRequests.clear();
        this.leaderElections.clear();
        this.agents.clear();
        this.removeAllListeners();
    };
    return AgentCoordinationManager;
}(events_1.EventEmitter));
exports.AgentCoordinationManager = AgentCoordinationManager;
exports.agentCoordination = AgentCoordinationManager.getInstance();

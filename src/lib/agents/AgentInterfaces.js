"use strict";
// Client-side interfaces for all agents
// This file contains only types and interfaces that can be used on the client-side
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    Object.defineProperty(o, k2, { enumerable: true, get: function() { return m[k]; } });
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
exports.__esModule = true;
exports.QAAgentClient = exports.AgentClientFactory = void 0;
var QAAgentInterface_1 = require("./QAAgentInterface");
// Unified Agent Client Factory
var AgentClientFactory = /** @class */ (function () {
    function AgentClientFactory() {
    }
    AgentClientFactory.createQAAgent = function () {
        return new QAAgentInterface_1.QAAgentClient();
    };
    return AgentClientFactory;
}());
exports.AgentClientFactory = AgentClientFactory;
// Re-export QA Agent interfaces
var QAAgentInterface_2 = require("./QAAgentInterface");
__createBinding(exports, QAAgentInterface_2, "QAAgentClient");

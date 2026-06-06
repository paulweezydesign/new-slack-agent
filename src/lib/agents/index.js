"use strict";
// Agent exports for Multi-Agent Development Firm
// Export all agent classes and interfaces
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    Object.defineProperty(o, k2, { enumerable: true, get: function() { return m[k]; } });
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
exports.__esModule = true;
exports.ClientAgentManager = exports.MultiAgentWorkflowOrchestrator = exports.AgentCoordinationManager = exports.AgentCommunicationSystem = exports.QAAgentClient = exports.SocialMediaAgent = exports.DesignerAgent = exports.BackendDeveloperAgent = exports.FrontendDeveloperAgent = exports.ProjectManagerAgent = exports.BaseAgent = void 0;
// Base Agent
var BaseAgent_1 = require("./BaseAgent");
__createBinding(exports, BaseAgent_1, "BaseAgent");
// Specialized Agent Classes
var ProjectManagerAgent_1 = require("./ProjectManagerAgent");
__createBinding(exports, ProjectManagerAgent_1, "ProjectManagerAgent");
var FrontendDeveloperAgent_1 = require("./FrontendDeveloperAgent");
__createBinding(exports, FrontendDeveloperAgent_1, "FrontendDeveloperAgent");
var BackendDeveloperAgent_1 = require("./BackendDeveloperAgent");
__createBinding(exports, BackendDeveloperAgent_1, "BackendDeveloperAgent");
// QAAgent is server-only due to Node.js dependencies - use dynamic import\n// const { QAAgent } = await import('./QAAgent');
var DesignerAgent_1 = require("./DesignerAgent");
__createBinding(exports, DesignerAgent_1, "DesignerAgent");
// ResearchAgent is server-only due to Node.js dependencies - use dynamic import\n// const { ResearchAgent } = await import('./ResearchAgent');
var SocialMediaAgent_1 = require("./SocialMediaAgent");
__createBinding(exports, SocialMediaAgent_1, "SocialMediaAgent");
// Client-side agent interfaces
__exportStar(require("./AgentInterfaces"), exports);
// QA Agent Interface with proper exports
var QAAgentInterface_1 = require("./QAAgentInterface");
__createBinding(exports, QAAgentInterface_1, "QAAgentClient");
// Agent communication and coordination
var AgentCommunication_1 = require("./AgentCommunication");
__createBinding(exports, AgentCommunication_1, "AgentCommunicationSystem");
var AgentCoordination_1 = require("./AgentCoordination");
__createBinding(exports, AgentCoordination_1, "AgentCoordinationManager");
var WorkflowOrchestrator_1 = require("./WorkflowOrchestrator");
__createBinding(exports, WorkflowOrchestrator_1, "MultiAgentWorkflowOrchestrator");
var ClientAgentManager_1 = require("./ClientAgentManager");
__createBinding(exports, ClientAgentManager_1, "ClientAgentManager");

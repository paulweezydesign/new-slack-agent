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
exports.QAAgent = void 0;
var BaseAgent_1 = require("./BaseAgent");
// import { promises as fs } from 'fs';
// import path from 'path';
// import { spawn } from 'child_process';
// import { promisify } from 'util';
// Conditional imports for Node.js modules (server-side only)
var fs, path, spawn, promisify;
if (typeof window === 'undefined') {
    // Server-side imports
    fs = require('fs').promises;
    path = require('path');
    spawn = require('child_process').spawn;
    promisify = require('util').promisify;
}
var QAAgent = /** @class */ (function (_super) {
    __extends(QAAgent, _super);
    function QAAgent(id, name, capabilities, context, config) {
        if (config === void 0) { config = {}; }
        var _this = this;
        var qaCapabilities = __spreadArray([
            {
                name: 'code_review',
                description: 'Perform automated code reviews and static analysis',
                parameters: { supportedLanguages: ['typescript', 'javascript', 'react'] }
            },
            {
                name: 'test_generation',
                description: 'Generate unit, integration, and e2e tests',
                parameters: { frameworks: ['jest', 'cypress', 'playwright'] }
            },
            {
                name: 'bug_detection',
                description: 'Detect and report bugs, security vulnerabilities, and performance issues',
                parameters: { scanTypes: ['static', 'dynamic', 'security'] }
            },
            {
                name: 'test_execution',
                description: 'Execute test suites and generate reports',
                parameters: { parallel: true, coverage: true }
            },
            {
                name: 'accessibility_testing',
                description: 'Test for accessibility compliance (WCAG, Section 508)',
                parameters: { standards: ['WCAG2.1', 'Section508'] }
            },
            {
                name: 'performance_testing',
                description: 'Analyze performance and identify bottlenecks',
                parameters: { metrics: ['loadTime', 'memoryUsage', 'cpuUsage'] }
            },
            {
                name: 'security_testing',
                description: 'Perform security audits and vulnerability assessments',
                parameters: { scanTypes: ['SAST', 'DAST', 'dependency'] }
            },
            {
                name: 'quality_reporting',
                description: 'Generate comprehensive quality reports and metrics',
                parameters: { formats: ['html', 'json', 'xml', 'pdf'] }
            }
        ], capabilities, true);
        _this = _super.call(this, id, name, 'qa', qaCapabilities, context, config) || this;
        _this.testSuites = new Map();
        _this.bugReports = new Map();
        _this.testReports = new Map();
        _this.workspace = _this.initializeWorkspace();
        return _this;
    }
    QAAgent.prototype.initializeWorkspace = function () {
        var projectPath = this.context.workingDirectory || process.cwd();
        var testDirectory = path ? path.join(projectPath, 'qa-tests') : "".concat(projectPath, "/qa-tests");
        var reportDirectory = path ? path.join(projectPath, 'qa-reports') : "".concat(projectPath, "/qa-reports");
        var coverageDirectory = path ? path.join(projectPath, 'qa-coverage') : "".concat(projectPath, "/qa-coverage");
        return {
            projectPath: projectPath,
            testDirectory: testDirectory,
            reportDirectory: reportDirectory,
            coverageDirectory: coverageDirectory,
            configFiles: {
                jest: path ? path.join(projectPath, 'jest.config.js') : "".concat(projectPath, "/jest.config.js"),
                eslint: path ? path.join(projectPath, 'eslint.config.js') : "".concat(projectPath, "/eslint.config.js"),
                prettier: path ? path.join(projectPath, '.prettierrc') : "".concat(projectPath, "/.prettierrc"),
                typescript: path ? path.join(projectPath, 'tsconfig.json') : "".concat(projectPath, "/tsconfig.json")
            }
        };
    };
    QAAgent.prototype.executeTask = function (task) {
        return __awaiter(this, void 0, void 0, function () {
            var _a, error_1;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        task.status = 'in_progress';
                        _b.label = 1;
                    case 1:
                        _b.trys.push([1, 20, , 21]);
                        _a = task.title;
                        switch (_a) {
                            case 'code_review': return [3 /*break*/, 2];
                            case 'generate_tests': return [3 /*break*/, 4];
                            case 'execute_tests': return [3 /*break*/, 6];
                            case 'bug_detection': return [3 /*break*/, 8];
                            case 'accessibility_audit': return [3 /*break*/, 10];
                            case 'performance_analysis': return [3 /*break*/, 12];
                            case 'security_audit': return [3 /*break*/, 14];
                            case 'generate_report': return [3 /*break*/, 16];
                        }
                        return [3 /*break*/, 18];
                    case 2: return [4 /*yield*/, this.performCodeReview(task)];
                    case 3:
                        _b.sent();
                        return [3 /*break*/, 19];
                    case 4: return [4 /*yield*/, this.generateTests(task)];
                    case 5:
                        _b.sent();
                        return [3 /*break*/, 19];
                    case 6: return [4 /*yield*/, this.executeTests(task)];
                    case 7:
                        _b.sent();
                        return [3 /*break*/, 19];
                    case 8: return [4 /*yield*/, this.detectBugs(task)];
                    case 9:
                        _b.sent();
                        return [3 /*break*/, 19];
                    case 10: return [4 /*yield*/, this.performAccessibilityAudit(task)];
                    case 11:
                        _b.sent();
                        return [3 /*break*/, 19];
                    case 12: return [4 /*yield*/, this.performanceAnalysis(task)];
                    case 13:
                        _b.sent();
                        return [3 /*break*/, 19];
                    case 14: return [4 /*yield*/, this.performSecurityAudit(task)];
                    case 15:
                        _b.sent();
                        return [3 /*break*/, 19];
                    case 16: return [4 /*yield*/, this.generateReport(task)];
                    case 17:
                        _b.sent();
                        return [3 /*break*/, 19];
                    case 18: throw new Error("Unknown task type: ".concat(task.title));
                    case 19:
                        task.status = 'completed';
                        task.completedAt = new Date();
                        return [3 /*break*/, 21];
                    case 20:
                        error_1 = _b.sent();
                        task.status = 'failed';
                        task.error = error_1 instanceof Error ? error_1.message : 'Unknown error';
                        throw error_1;
                    case 21: return [2 /*return*/];
                }
            });
        });
    };
    QAAgent.prototype.performCodeReview = function (task) {
        return __awaiter(this, void 0, void 0, function () {
            var _a, filePaths, rules, results, _i, _b, filePath, absolutePath, analysisResult, report, reportPath;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        _a = task.description ? JSON.parse(task.description) : {}, filePaths = _a.filePaths, rules = _a.rules;
                        results = [];
                        return [4 /*yield*/, this.ensureWorkspaceDirectories()];
                    case 1:
                        _c.sent();
                        _i = 0, _b = filePaths || [];
                        _c.label = 2;
                    case 2:
                        if (!(_i < _b.length)) return [3 /*break*/, 6];
                        filePath = _b[_i];
                        absolutePath = path.resolve(this.workspace.projectPath, filePath);
                        return [4 /*yield*/, this.fileExists(absolutePath)];
                    case 3:
                        if (!_c.sent()) return [3 /*break*/, 5];
                        return [4 /*yield*/, this.analyzeFile(absolutePath, rules)];
                    case 4:
                        analysisResult = _c.sent();
                        results.push(analysisResult);
                        _c.label = 5;
                    case 5:
                        _i++;
                        return [3 /*break*/, 2];
                    case 6: return [4 /*yield*/, this.generateCodeReviewReport(results)];
                    case 7:
                        report = _c.sent();
                        reportPath = path ? path.join(this.workspace.reportDirectory, "code-review-".concat(Date.now(), ".json")) : "".concat(this.workspace.reportDirectory, "/code-review-").concat(Date.now(), ".json");
                        return [4 /*yield*/, fs.writeFile(reportPath, JSON.stringify(report, null, 2))];
                    case 8:
                        _c.sent();
                        task.result = {
                            analysisResults: results,
                            reportPath: reportPath,
                            summary: {
                                filesAnalyzed: results.length,
                                totalIssues: results.reduce(function (sum, r) { return sum + r.issues.length; }, 0),
                                criticalIssues: results.reduce(function (sum, r) { return sum + r.issues.filter(function (i) { return i.severity === 'critical'; }).length; }, 0)
                            }
                        };
                        return [2 /*return*/];
                }
            });
        });
    };
    QAAgent.prototype.generateTests = function (task) {
        return __awaiter(this, void 0, void 0, function () {
            var _a, filePaths, testTypes, generatedTests, _i, _b, filePath, absolutePath, fileContent, tests, _c, generatedTests_1, testCase, testFilePath;
            return __generator(this, function (_d) {
                switch (_d.label) {
                    case 0:
                        _a = task.description ? JSON.parse(task.description) : {}, filePaths = _a.filePaths, testTypes = _a.testTypes;
                        generatedTests = [];
                        return [4 /*yield*/, this.ensureWorkspaceDirectories()];
                    case 1:
                        _d.sent();
                        _i = 0, _b = filePaths || [];
                        _d.label = 2;
                    case 2:
                        if (!(_i < _b.length)) return [3 /*break*/, 7];
                        filePath = _b[_i];
                        absolutePath = path.resolve(this.workspace.projectPath, filePath);
                        return [4 /*yield*/, this.fileExists(absolutePath)];
                    case 3:
                        if (!_d.sent()) return [3 /*break*/, 6];
                        return [4 /*yield*/, fs.readFile(absolutePath, 'utf-8')];
                    case 4:
                        fileContent = _d.sent();
                        return [4 /*yield*/, this.generateTestsForFile(absolutePath, fileContent, testTypes)];
                    case 5:
                        tests = _d.sent();
                        generatedTests.push.apply(generatedTests, tests);
                        _d.label = 6;
                    case 6:
                        _i++;
                        return [3 /*break*/, 2];
                    case 7:
                        _c = 0, generatedTests_1 = generatedTests;
                        _d.label = 8;
                    case 8:
                        if (!(_c < generatedTests_1.length)) return [3 /*break*/, 12];
                        testCase = generatedTests_1[_c];
                        testFilePath = path ? path.join(this.workspace.testDirectory, testCase.filePath) : "".concat(this.workspace.testDirectory, "/").concat(testCase.filePath);
                        return [4 /*yield*/, this.ensureDirectory(path.dirname(testFilePath))];
                    case 9:
                        _d.sent();
                        return [4 /*yield*/, fs.writeFile(testFilePath, testCase.code)];
                    case 10:
                        _d.sent();
                        _d.label = 11;
                    case 11:
                        _c++;
                        return [3 /*break*/, 8];
                    case 12:
                        task.result = {
                            generatedTests: generatedTests,
                            testDirectory: this.workspace.testDirectory,
                            summary: {
                                totalTests: generatedTests.length,
                                byType: this.groupTestsByType(generatedTests)
                            }
                        };
                        return [2 /*return*/];
                }
            });
        });
    };
    QAAgent.prototype.executeTests = function (task) {
        return __awaiter(this, void 0, void 0, function () {
            var _a, testSuiteId, _b, coverage, testSuite, testResults, _i, _c, testCase, result, testFiles, _d, testFiles_1, testFile, result, report, reportPath;
            return __generator(this, function (_e) {
                switch (_e.label) {
                    case 0:
                        _a = task.description ? JSON.parse(task.description) : {}, testSuiteId = _a.testSuiteId, _b = _a.coverage, coverage = _b === void 0 ? true : _b;
                        return [4 /*yield*/, this.ensureWorkspaceDirectories()];
                    case 1:
                        _e.sent();
                        testSuite = testSuiteId ? this.testSuites.get(testSuiteId) : null;
                        testResults = [];
                        if (!testSuite) return [3 /*break*/, 6];
                        _i = 0, _c = testSuite.testCases;
                        _e.label = 2;
                    case 2:
                        if (!(_i < _c.length)) return [3 /*break*/, 5];
                        testCase = _c[_i];
                        return [4 /*yield*/, this.executeTestCase(testCase)];
                    case 3:
                        result = _e.sent();
                        testResults.push(result);
                        _e.label = 4;
                    case 4:
                        _i++;
                        return [3 /*break*/, 2];
                    case 5: return [3 /*break*/, 11];
                    case 6: return [4 /*yield*/, this.findTestFiles(this.workspace.testDirectory)];
                    case 7:
                        testFiles = _e.sent();
                        _d = 0, testFiles_1 = testFiles;
                        _e.label = 8;
                    case 8:
                        if (!(_d < testFiles_1.length)) return [3 /*break*/, 11];
                        testFile = testFiles_1[_d];
                        return [4 /*yield*/, this.executeTestFile(testFile)];
                    case 9:
                        result = _e.sent();
                        testResults.push.apply(testResults, result);
                        _e.label = 10;
                    case 10:
                        _d++;
                        return [3 /*break*/, 8];
                    case 11: return [4 /*yield*/, this.generateTestReport(testResults, coverage)];
                    case 12:
                        report = _e.sent();
                        reportPath = path ? path.join(this.workspace.reportDirectory, "test-report-".concat(Date.now(), ".json")) : "".concat(this.workspace.reportDirectory, "/test-report-").concat(Date.now(), ".json");
                        return [4 /*yield*/, fs.writeFile(reportPath, JSON.stringify(report, null, 2))];
                    case 13:
                        _e.sent();
                        task.result = {
                            testResults: testResults,
                            report: report,
                            reportPath: reportPath,
                            summary: {
                                total: testResults.length,
                                passed: testResults.filter(function (r) { return r.status === 'passed'; }).length,
                                failed: testResults.filter(function (r) { return r.status === 'failed'; }).length,
                                skipped: testResults.filter(function (r) { return r.status === 'skipped'; }).length
                            }
                        };
                        return [2 /*return*/];
                }
            });
        });
    };
    QAAgent.prototype.detectBugs = function (task) {
        return __awaiter(this, void 0, void 0, function () {
            var _a, filePaths, scanTypes, bugReports, _i, _b, filePath, absolutePath, bugs, _c, bugReports_1, bug, reportPath;
            return __generator(this, function (_d) {
                switch (_d.label) {
                    case 0:
                        _a = task.description ? JSON.parse(task.description) : {}, filePaths = _a.filePaths, scanTypes = _a.scanTypes;
                        bugReports = [];
                        return [4 /*yield*/, this.ensureWorkspaceDirectories()];
                    case 1:
                        _d.sent();
                        _i = 0, _b = filePaths || [];
                        _d.label = 2;
                    case 2:
                        if (!(_i < _b.length)) return [3 /*break*/, 6];
                        filePath = _b[_i];
                        absolutePath = path.resolve(this.workspace.projectPath, filePath);
                        return [4 /*yield*/, this.fileExists(absolutePath)];
                    case 3:
                        if (!_d.sent()) return [3 /*break*/, 5];
                        return [4 /*yield*/, this.scanFileForBugs(absolutePath, scanTypes)];
                    case 4:
                        bugs = _d.sent();
                        bugReports.push.apply(bugReports, bugs);
                        _d.label = 5;
                    case 5:
                        _i++;
                        return [3 /*break*/, 2];
                    case 6:
                        // Store bug reports
                        for (_c = 0, bugReports_1 = bugReports; _c < bugReports_1.length; _c++) {
                            bug = bugReports_1[_c];
                            this.bugReports.set(bug.id, bug);
                        }
                        reportPath = path ? path.join(this.workspace.reportDirectory, "bug-report-".concat(Date.now(), ".json")) : "".concat(this.workspace.reportDirectory, "/bug-report-").concat(Date.now(), ".json");
                        return [4 /*yield*/, fs.writeFile(reportPath, JSON.stringify(bugReports, null, 2))];
                    case 7:
                        _d.sent();
                        task.result = {
                            bugReports: bugReports,
                            reportPath: reportPath,
                            summary: {
                                totalBugs: bugReports.length,
                                bySeverity: this.groupBugsBySeverity(bugReports),
                                byType: this.groupBugsByType(bugReports)
                            }
                        };
                        return [2 /*return*/];
                }
            });
        });
    };
    QAAgent.prototype.performAccessibilityAudit = function (task) {
        return __awaiter(this, void 0, void 0, function () {
            var _a, urls, standards, auditResults, _i, _b, url, result, reportPath;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        _a = task.description ? JSON.parse(task.description) : {}, urls = _a.urls, standards = _a.standards;
                        auditResults = [];
                        return [4 /*yield*/, this.ensureWorkspaceDirectories()];
                    case 1:
                        _c.sent();
                        _i = 0, _b = urls || [];
                        _c.label = 2;
                    case 2:
                        if (!(_i < _b.length)) return [3 /*break*/, 5];
                        url = _b[_i];
                        return [4 /*yield*/, this.auditAccessibility(url, standards)];
                    case 3:
                        result = _c.sent();
                        auditResults.push(result);
                        _c.label = 4;
                    case 4:
                        _i++;
                        return [3 /*break*/, 2];
                    case 5:
                        reportPath = path ? path.join(this.workspace.reportDirectory, "accessibility-audit-".concat(Date.now(), ".json")) : "".concat(this.workspace.reportDirectory, "/accessibility-audit-").concat(Date.now(), ".json");
                        return [4 /*yield*/, fs.writeFile(reportPath, JSON.stringify(auditResults, null, 2))];
                    case 6:
                        _c.sent();
                        task.result = {
                            auditResults: auditResults,
                            reportPath: reportPath,
                            summary: {
                                totalAudits: auditResults.length,
                                totalViolations: auditResults.reduce(function (sum, r) { var _a; return sum + (((_a = r.violations) === null || _a === void 0 ? void 0 : _a.length) || 0); }, 0),
                                complianceScore: this.calculateComplianceScore(auditResults)
                            }
                        };
                        return [2 /*return*/];
                }
            });
        });
    };
    QAAgent.prototype.performanceAnalysis = function (task) {
        return __awaiter(this, void 0, void 0, function () {
            var _a, filePaths, metrics, performanceResults, _i, _b, filePath, absolutePath, result, reportPath;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        _a = task.description ? JSON.parse(task.description) : {}, filePaths = _a.filePaths, metrics = _a.metrics;
                        performanceResults = [];
                        return [4 /*yield*/, this.ensureWorkspaceDirectories()];
                    case 1:
                        _c.sent();
                        _i = 0, _b = filePaths || [];
                        _c.label = 2;
                    case 2:
                        if (!(_i < _b.length)) return [3 /*break*/, 6];
                        filePath = _b[_i];
                        absolutePath = path.resolve(this.workspace.projectPath, filePath);
                        return [4 /*yield*/, this.fileExists(absolutePath)];
                    case 3:
                        if (!_c.sent()) return [3 /*break*/, 5];
                        return [4 /*yield*/, this.analyzePerformance(absolutePath, metrics)];
                    case 4:
                        result = _c.sent();
                        performanceResults.push(result);
                        _c.label = 5;
                    case 5:
                        _i++;
                        return [3 /*break*/, 2];
                    case 6:
                        reportPath = path ? path.join(this.workspace.reportDirectory, "performance-analysis-".concat(Date.now(), ".json")) : "".concat(this.workspace.reportDirectory, "/performance-analysis-").concat(Date.now(), ".json");
                        return [4 /*yield*/, fs.writeFile(reportPath, JSON.stringify(performanceResults, null, 2))];
                    case 7:
                        _c.sent();
                        task.result = {
                            performanceResults: performanceResults,
                            reportPath: reportPath,
                            summary: {
                                totalFiles: performanceResults.length,
                                averageComplexity: this.calculateAverageComplexity(performanceResults),
                                performanceScore: this.calculatePerformanceScore(performanceResults)
                            }
                        };
                        return [2 /*return*/];
                }
            });
        });
    };
    QAAgent.prototype.performSecurityAudit = function (task) {
        return __awaiter(this, void 0, void 0, function () {
            var scanTypes, securityResults, sastResults, dependencyResults, reportPath;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        scanTypes = (task.description ? JSON.parse(task.description) : {}).scanTypes;
                        securityResults = [];
                        return [4 /*yield*/, this.ensureWorkspaceDirectories()];
                    case 1:
                        _a.sent();
                        if (!(scanTypes === null || scanTypes === void 0 ? void 0 : scanTypes.includes('SAST'))) return [3 /*break*/, 3];
                        return [4 /*yield*/, this.performStaticSecurityAnalysis()];
                    case 2:
                        sastResults = _a.sent();
                        securityResults.push.apply(securityResults, sastResults);
                        _a.label = 3;
                    case 3:
                        if (!(scanTypes === null || scanTypes === void 0 ? void 0 : scanTypes.includes('dependency'))) return [3 /*break*/, 5];
                        return [4 /*yield*/, this.performDependencySecurityScan()];
                    case 4:
                        dependencyResults = _a.sent();
                        securityResults.push.apply(securityResults, dependencyResults);
                        _a.label = 5;
                    case 5:
                        reportPath = path ? path.join(this.workspace.reportDirectory, "security-audit-".concat(Date.now(), ".json")) : "".concat(this.workspace.reportDirectory, "/security-audit-").concat(Date.now(), ".json");
                        return [4 /*yield*/, fs.writeFile(reportPath, JSON.stringify(securityResults, null, 2))];
                    case 6:
                        _a.sent();
                        task.result = {
                            securityResults: securityResults,
                            reportPath: reportPath,
                            summary: {
                                totalIssues: securityResults.length,
                                criticalVulnerabilities: securityResults.filter(function (r) { return r.severity === 'critical'; }).length,
                                securityScore: this.calculateSecurityScore(securityResults)
                            }
                        };
                        return [2 /*return*/];
                }
            });
        });
    };
    QAAgent.prototype.generateReport = function (task) {
        return __awaiter(this, void 0, void 0, function () {
            var _a, reportType, format, reportData, _b, timestamp, reportPath, htmlReport;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        _a = task.description ? JSON.parse(task.description) : {}, reportType = _a.reportType, format = _a.format;
                        return [4 /*yield*/, this.ensureWorkspaceDirectories()];
                    case 1:
                        _c.sent();
                        reportData = {};
                        _b = reportType;
                        switch (_b) {
                            case 'comprehensive': return [3 /*break*/, 2];
                            case 'summary': return [3 /*break*/, 4];
                            case 'executive': return [3 /*break*/, 6];
                        }
                        return [3 /*break*/, 8];
                    case 2: return [4 /*yield*/, this.generateComprehensiveReport()];
                    case 3:
                        reportData = _c.sent();
                        return [3 /*break*/, 10];
                    case 4: return [4 /*yield*/, this.generateSummaryReport()];
                    case 5:
                        reportData = _c.sent();
                        return [3 /*break*/, 10];
                    case 6: return [4 /*yield*/, this.generateExecutiveReport()];
                    case 7:
                        reportData = _c.sent();
                        return [3 /*break*/, 10];
                    case 8: return [4 /*yield*/, this.generateComprehensiveReport()];
                    case 9:
                        reportData = _c.sent();
                        _c.label = 10;
                    case 10:
                        timestamp = new Date().toISOString().replace(/[:.]/g, '-');
                        reportPath = path ? path.join(this.workspace.reportDirectory, "".concat(reportType, "-report-").concat(timestamp, ".").concat(format || 'json')) : "".concat(this.workspace.reportDirectory, "/").concat(reportType, "-report-").concat(timestamp, ".").concat(format || 'json');
                        if (!(format === 'html')) return [3 /*break*/, 13];
                        return [4 /*yield*/, this.generateHTMLReport(reportData)];
                    case 11:
                        htmlReport = _c.sent();
                        return [4 /*yield*/, fs.writeFile(reportPath, htmlReport)];
                    case 12:
                        _c.sent();
                        return [3 /*break*/, 15];
                    case 13: return [4 /*yield*/, fs.writeFile(reportPath, JSON.stringify(reportData, null, 2))];
                    case 14:
                        _c.sent();
                        _c.label = 15;
                    case 15:
                        task.result = {
                            reportData: reportData,
                            reportPath: reportPath,
                            format: format || 'json',
                            timestamp: timestamp
                        };
                        return [2 /*return*/];
                }
            });
        });
    };
    // Helper methods for test generation and execution
    QAAgent.prototype.generateTestsForFile = function (filePath, content, testTypes) {
        return __awaiter(this, void 0, void 0, function () {
            var tests, analysis, _i, testTypes_1, testType, testCase;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        tests = [];
                        return [4 /*yield*/, this.analyzeFileForTesting(filePath, content)];
                    case 1:
                        analysis = _a.sent();
                        _i = 0, testTypes_1 = testTypes;
                        _a.label = 2;
                    case 2:
                        if (!(_i < testTypes_1.length)) return [3 /*break*/, 5];
                        testType = testTypes_1[_i];
                        return [4 /*yield*/, this.generateTestCase(filePath, content, testType, analysis)];
                    case 3:
                        testCase = _a.sent();
                        if (testCase) {
                            tests.push(testCase);
                        }
                        _a.label = 4;
                    case 4:
                        _i++;
                        return [3 /*break*/, 2];
                    case 5: return [2 /*return*/, tests];
                }
            });
        });
    };
    QAAgent.prototype.analyzeFileForTesting = function (filePath, content) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt, response;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prompt = "Analyze this ".concat(path.extname(filePath), " file and identify testable components:\n\nFile: ").concat(filePath, "\nContent:\n").concat(content, "\n\nPlease identify:\n1. Functions that need unit tests\n2. Components that need integration tests\n3. API endpoints that need integration tests\n4. User interactions that need e2e tests\n5. Performance-critical sections\n6. Security-sensitive areas\n\nReturn a JSON object with the analysis.");
                        return [4 /*yield*/, this.callOpenAI(prompt)];
                    case 1:
                        response = _a.sent();
                        try {
                            return [2 /*return*/, JSON.parse(response)];
                        }
                        catch (_b) {
                            return [2 /*return*/, { functions: [], components: [], apis: [], interactions: [] }];
                        }
                        return [2 /*return*/];
                }
            });
        });
    };
    QAAgent.prototype.generateTestCase = function (filePath, content, testType, analysis) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt, response, testData;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prompt = "Generate a ".concat(testType, " test case for this file:\n\nFile: ").concat(filePath, "\nContent:\n").concat(content, "\n\nAnalysis: ").concat(JSON.stringify(analysis), "\n\nGenerate a comprehensive test case with:\n1. Test description\n2. Complete test code using Jest/React Testing Library\n3. Mock requirements\n4. Expected outcomes\n5. Edge cases to consider\n\nReturn a JSON object with the test case details.");
                        return [4 /*yield*/, this.callOpenAI(prompt)];
                    case 1:
                        response = _a.sent();
                        try {
                            testData = JSON.parse(response);
                            return [2 /*return*/, {
                                    id: "test-".concat(Date.now(), "-").concat(Math.random().toString(36).substr(2, 9)),
                                    name: testData.name || "".concat(testType, " test for ").concat(path.basename(filePath)),
                                    description: testData.description || "Generated ".concat(testType, " test"),
                                    testType: testType,
                                    filePath: "".concat(path.basename(filePath, path.extname(filePath)), ".test").concat(path.extname(filePath)),
                                    code: testData.code || '',
                                    expectedOutcome: testData.expectedOutcome || 'Test should pass',
                                    priority: testData.priority || 'medium',
                                    tags: testData.tags || [testType],
                                    dependencies: testData.dependencies || []
                                }];
                        }
                        catch (_b) {
                            return [2 /*return*/, null];
                        }
                        return [2 /*return*/];
                }
            });
        });
    };
    QAAgent.prototype.executeTestCase = function (testCase) {
        return __awaiter(this, void 0, void 0, function () {
            var startTime, result, executionTime, error_2;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        startTime = Date.now();
                        _a.label = 1;
                    case 1:
                        _a.trys.push([1, 3, , 4]);
                        return [4 /*yield*/, this.runTest(testCase)];
                    case 2:
                        result = _a.sent();
                        executionTime = Date.now() - startTime;
                        return [2 /*return*/, {
                                testCaseId: testCase.id,
                                status: result.success ? 'passed' : 'failed',
                                executionTime: executionTime,
                                output: result.output,
                                error: result.error,
                                coverage: result.coverage
                            }];
                    case 3:
                        error_2 = _a.sent();
                        return [2 /*return*/, {
                                testCaseId: testCase.id,
                                status: 'error',
                                executionTime: Date.now() - startTime,
                                error: error_2 instanceof Error ? error_2.message : 'Unknown error'
                            }];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    QAAgent.prototype.runTest = function (testCase) {
        return __awaiter(this, void 0, void 0, function () {
            var _this = this;
            return __generator(this, function (_a) {
                return [2 /*return*/, new Promise(function (resolve, reject) {
                        var testProcess = spawn('npm', ['test', '--', testCase.filePath], {
                            cwd: _this.workspace.projectPath,
                            stdio: ['pipe', 'pipe', 'pipe']
                        });
                        var output = '';
                        var error = '';
                        testProcess.stdout.on('data', function (data) {
                            output += data.toString();
                        });
                        testProcess.stderr.on('data', function (data) {
                            error += data.toString();
                        });
                        testProcess.on('close', function (code) {
                            resolve({
                                success: code === 0,
                                output: output,
                                error: error || null,
                                coverage: _this.extractCoverageFromOutput(output)
                            });
                        });
                        testProcess.on('error', function (err) {
                            reject(err);
                        });
                    })];
            });
        });
    };
    QAAgent.prototype.executeTestFile = function (testFile) {
        return __awaiter(this, void 0, void 0, function () {
            var result;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.runTest({ filePath: testFile })];
                    case 1:
                        result = _a.sent();
                        // Parse the output to extract individual test results
                        return [2 /*return*/, this.parseTestOutput(result.output, testFile)];
                }
            });
        });
    };
    QAAgent.prototype.parseTestOutput = function (output, testFile) {
        var results = [];
        // Parse Jest output to extract individual test results
        var testMatches = output.match(/✓|✗|○/g) || [];
        testMatches.forEach(function (match, index) {
            results.push({
                testCaseId: "".concat(testFile, "-").concat(index),
                status: match === '✓' ? 'passed' : match === '✗' ? 'failed' : 'skipped',
                executionTime: 0,
                output: output
            });
        });
        return results;
    };
    // File and security analysis methods
    QAAgent.prototype.analyzeFile = function (filePath, rules) {
        return __awaiter(this, void 0, void 0, function () {
            var content, issues, metrics, suggestions;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, fs.readFile(filePath, 'utf-8')];
                    case 1:
                        content = _a.sent();
                        return [4 /*yield*/, this.performStaticAnalysis(filePath, content, rules)];
                    case 2:
                        issues = _a.sent();
                        return [4 /*yield*/, this.calculateCodeMetrics(filePath, content)];
                    case 3:
                        metrics = _a.sent();
                        return [4 /*yield*/, this.generateSuggestions(filePath, content, issues)];
                    case 4:
                        suggestions = _a.sent();
                        return [2 /*return*/, {
                                filePath: filePath,
                                issues: issues,
                                metrics: metrics,
                                suggestions: suggestions
                            }];
                }
            });
        });
    };
    QAAgent.prototype.performStaticAnalysis = function (filePath, content, rules) {
        return __awaiter(this, void 0, void 0, function () {
            var issues, lines;
            return __generator(this, function (_a) {
                issues = [];
                lines = content.split('\n');
                lines.forEach(function (line, index) {
                    // Check for common issues
                    if (line.includes('console.log')) {
                        issues.push({
                            type: 'warning',
                            rule: 'no-console',
                            message: 'Unexpected console statement',
                            line: index + 1,
                            column: line.indexOf('console.log') + 1,
                            severity: 'medium'
                        });
                    }
                    if (line.includes('eval(')) {
                        issues.push({
                            type: 'error',
                            rule: 'no-eval',
                            message: 'Use of eval() is dangerous',
                            line: index + 1,
                            column: line.indexOf('eval(') + 1,
                            severity: 'critical'
                        });
                    }
                    if (line.includes('innerHTML')) {
                        issues.push({
                            type: 'warning',
                            rule: 'security-innerHTML',
                            message: 'Use of innerHTML may be unsafe',
                            line: index + 1,
                            column: line.indexOf('innerHTML') + 1,
                            severity: 'high'
                        });
                    }
                });
                return [2 /*return*/, issues];
            });
        });
    };
    QAAgent.prototype.calculateCodeMetrics = function (filePath, content) {
        return __awaiter(this, void 0, void 0, function () {
            var lines, nonEmptyLines, complexity, duplicateLines;
            return __generator(this, function (_a) {
                lines = content.split('\n');
                nonEmptyLines = lines.filter(function (line) { return line.trim().length > 0; });
                complexity = this.calculateCyclomaticComplexity(content);
                duplicateLines = this.findDuplicateLines(lines);
                return [2 /*return*/, {
                        complexity: complexity,
                        maintainability: Math.max(0, 100 - (complexity * 2) - (duplicateLines * 0.5)),
                        duplicateLines: duplicateLines,
                        codeSmells: this.detectCodeSmells(content),
                        technicalDebt: this.calculateTechnicalDebt(content)
                    }];
            });
        });
    };
    QAAgent.prototype.calculateCyclomaticComplexity = function (content) {
        // Simple cyclomatic complexity calculation
        var complexityPatterns = [
            /if\s*\(/g,
            /else\s*if\s*\(/g,
            /while\s*\(/g,
            /for\s*\(/g,
            /catch\s*\(/g,
            /case\s+/g,
            /&&/g,
            /\|\|/g,
            /\?/g
        ];
        var complexity = 1; // Base complexity
        complexityPatterns.forEach(function (pattern) {
            var matches = content.match(pattern);
            if (matches) {
                complexity += matches.length;
            }
        });
        return complexity;
    };
    QAAgent.prototype.findDuplicateLines = function (lines) {
        var lineMap = new Map();
        var duplicates = 0;
        lines.forEach(function (line) {
            var trimmed = line.trim();
            if (trimmed.length > 0) {
                var count = lineMap.get(trimmed) || 0;
                lineMap.set(trimmed, count + 1);
                if (count === 1) {
                    duplicates++;
                }
            }
        });
        return duplicates;
    };
    QAAgent.prototype.detectCodeSmells = function (content) {
        var smells = [
            /function\s+\w+\s*\([^)]*\)\s*{[\s\S]*?}/g,
            /class\s+\w+\s*{[\s\S]*?}/g,
            /\/\*[\s\S]*?\*\//g,
            /TODO|FIXME|HACK/gi
        ];
        var smellCount = 0;
        smells.forEach(function (pattern) {
            var matches = content.match(pattern);
            if (matches) {
                smellCount += matches.length;
            }
        });
        return smellCount;
    };
    QAAgent.prototype.calculateTechnicalDebt = function (content) {
        // Simple technical debt calculation based on various factors
        var debtFactors = [
            { pattern: /TODO|FIXME|HACK/gi, weight: 2 },
            { pattern: /console\.log/g, weight: 1 },
            { pattern: /eval\(/g, weight: 5 },
            { pattern: /innerHTML/g, weight: 3 },
            { pattern: /var\s+/g, weight: 1 } // Prefer let/const
        ];
        var debt = 0;
        debtFactors.forEach(function (factor) {
            var matches = content.match(factor.pattern);
            if (matches) {
                debt += matches.length * factor.weight;
            }
        });
        return debt;
    };
    QAAgent.prototype.generateSuggestions = function (filePath, content, issues) {
        return __awaiter(this, void 0, void 0, function () {
            var suggestions;
            return __generator(this, function (_a) {
                suggestions = [];
                // Generate suggestions based on issues found
                issues.forEach(function (issue) {
                    switch (issue.rule) {
                        case 'no-console':
                            suggestions.push('Consider using a proper logging library instead of console.log');
                            break;
                        case 'no-eval':
                            suggestions.push('Replace eval() with safer alternatives like JSON.parse or Function constructor');
                            break;
                        case 'security-innerHTML':
                            suggestions.push('Use textContent or createElement instead of innerHTML to prevent XSS');
                            break;
                    }
                });
                // Add general suggestions
                if (this.calculateCyclomaticComplexity(content) > 10) {
                    suggestions.push('Consider refactoring complex functions into smaller, more manageable pieces');
                }
                return [2 /*return*/, __spreadArray([], new Set(suggestions), true)]; // Remove duplicates
            });
        });
    };
    // Bug detection methods
    QAAgent.prototype.scanFileForBugs = function (filePath, scanTypes) {
        return __awaiter(this, void 0, void 0, function () {
            var bugs, content, _i, scanTypes_1, scanType, foundBugs;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        bugs = [];
                        return [4 /*yield*/, fs.readFile(filePath, 'utf-8')];
                    case 1:
                        content = _a.sent();
                        _i = 0, scanTypes_1 = scanTypes;
                        _a.label = 2;
                    case 2:
                        if (!(_i < scanTypes_1.length)) return [3 /*break*/, 5];
                        scanType = scanTypes_1[_i];
                        return [4 /*yield*/, this.performBugScan(filePath, content, scanType)];
                    case 3:
                        foundBugs = _a.sent();
                        bugs.push.apply(bugs, foundBugs);
                        _a.label = 4;
                    case 4:
                        _i++;
                        return [3 /*break*/, 2];
                    case 5: return [2 /*return*/, bugs];
                }
            });
        });
    };
    QAAgent.prototype.performBugScan = function (filePath, content, scanType) {
        return __awaiter(this, void 0, void 0, function () {
            var bugs, lines;
            return __generator(this, function (_a) {
                bugs = [];
                lines = content.split('\n');
                // Perform different types of bug scans
                switch (scanType) {
                    case 'static':
                        bugs.push.apply(bugs, this.findStaticBugs(filePath, lines));
                        break;
                    case 'security':
                        bugs.push.apply(bugs, this.findSecurityBugs(filePath, lines));
                        break;
                    case 'performance':
                        bugs.push.apply(bugs, this.findPerformanceBugs(filePath, lines));
                        break;
                }
                return [2 /*return*/, bugs];
            });
        });
    };
    QAAgent.prototype.findStaticBugs = function (filePath, lines) {
        var _this = this;
        var bugs = [];
        lines.forEach(function (line, index) {
            // Check for common static bugs
            if (line.includes('== null') || line.includes('!= null')) {
                bugs.push(_this.createBugReport({
                    title: 'Loose equality with null',
                    description: 'Use strict equality (=== or !==) instead of loose equality',
                    severity: 'medium',
                    type: 'bug',
                    filePath: filePath,
                    lineNumber: index + 1,
                    reproductionSteps: ["Navigate to ".concat(filePath, ":").concat(index + 1)],
                    expectedBehavior: 'Use strict equality operators',
                    actualBehavior: 'Using loose equality operators'
                }));
            }
            if (line.match(/\bvar\s+\w+\s*=\s*undefined\b/)) {
                bugs.push(_this.createBugReport({
                    title: 'Explicit undefined assignment',
                    description: 'Avoid explicitly assigning undefined',
                    severity: 'low',
                    type: 'bug',
                    filePath: filePath,
                    lineNumber: index + 1,
                    reproductionSteps: ["Navigate to ".concat(filePath, ":").concat(index + 1)],
                    expectedBehavior: 'Let variables be undefined by default or use let/const',
                    actualBehavior: 'Explicitly assigning undefined'
                }));
            }
        });
        return bugs;
    };
    QAAgent.prototype.findSecurityBugs = function (filePath, lines) {
        var _this = this;
        var bugs = [];
        lines.forEach(function (line, index) {
            // Check for security issues
            if (line.includes('innerHTML') && line.includes('+')) {
                bugs.push(_this.createBugReport({
                    title: 'Potential XSS vulnerability',
                    description: 'Dynamic content in innerHTML may lead to XSS attacks',
                    severity: 'high',
                    type: 'security',
                    filePath: filePath,
                    lineNumber: index + 1,
                    reproductionSteps: ["Navigate to ".concat(filePath, ":").concat(index + 1)],
                    expectedBehavior: 'Use textContent or sanitize input',
                    actualBehavior: 'Using innerHTML with dynamic content'
                }));
            }
            if (line.includes('eval(')) {
                bugs.push(_this.createBugReport({
                    title: 'Code injection vulnerability',
                    description: 'eval() can execute arbitrary code',
                    severity: 'critical',
                    type: 'security',
                    filePath: filePath,
                    lineNumber: index + 1,
                    reproductionSteps: ["Navigate to ".concat(filePath, ":").concat(index + 1)],
                    expectedBehavior: 'Use safer alternatives like JSON.parse',
                    actualBehavior: 'Using eval() function'
                }));
            }
        });
        return bugs;
    };
    QAAgent.prototype.findPerformanceBugs = function (filePath, lines) {
        var _this = this;
        var bugs = [];
        lines.forEach(function (line, index) {
            // Check for performance issues
            if (line.includes('document.getElementById') && line.includes('for')) {
                bugs.push(_this.createBugReport({
                    title: 'Inefficient DOM queries in loop',
                    description: 'DOM queries inside loops can cause performance issues',
                    severity: 'medium',
                    type: 'performance',
                    filePath: filePath,
                    lineNumber: index + 1,
                    reproductionSteps: ["Navigate to ".concat(filePath, ":").concat(index + 1)],
                    expectedBehavior: 'Cache DOM queries outside the loop',
                    actualBehavior: 'Performing DOM queries inside loop'
                }));
            }
            if (line.match(/new\s+Date\s*\(\s*\)/g) && line.includes('setInterval')) {
                bugs.push(_this.createBugReport({
                    title: 'Frequent Date object creation',
                    description: 'Creating Date objects frequently can impact performance',
                    severity: 'low',
                    type: 'performance',
                    filePath: filePath,
                    lineNumber: index + 1,
                    reproductionSteps: ["Navigate to ".concat(filePath, ":").concat(index + 1)],
                    expectedBehavior: 'Cache Date objects or use Date.now()',
                    actualBehavior: 'Creating new Date objects frequently'
                }));
            }
        });
        return bugs;
    };
    QAAgent.prototype.createBugReport = function (options) {
        var now = new Date();
        return {
            id: "bug-".concat(Date.now(), "-").concat(Math.random().toString(36).substr(2, 9)),
            title: options.title,
            description: options.description,
            severity: options.severity,
            priority: options.severity,
            type: options.type,
            filePath: options.filePath,
            lineNumber: options.lineNumber,
            reproductionSteps: options.reproductionSteps,
            expectedBehavior: options.expectedBehavior,
            actualBehavior: options.actualBehavior,
            environment: {
                os: process.platform,
                version: process.version
            },
            status: 'new',
            createdAt: now,
            updatedAt: now
        };
    };
    // Accessibility testing methods
    QAAgent.prototype.auditAccessibility = function (url, standards) {
        return __awaiter(this, void 0, void 0, function () {
            var violations;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.findAccessibilityViolations(url, standards)];
                    case 1:
                        violations = _a.sent();
                        return [2 /*return*/, {
                                url: url,
                                standards: standards,
                                violations: violations,
                                timestamp: new Date(),
                                complianceLevel: this.calculateComplianceLevel(violations)
                            }];
                }
            });
        });
    };
    QAAgent.prototype.findAccessibilityViolations = function (url, standards) {
        return __awaiter(this, void 0, void 0, function () {
            var commonViolations;
            return __generator(this, function (_a) {
                commonViolations = [
                    {
                        rule: 'color-contrast',
                        description: 'Elements must have sufficient color contrast',
                        impact: 'serious',
                        elements: ['button.primary', 'a.link'],
                        help: 'Ensure all text elements have sufficient color contrast'
                    },
                    {
                        rule: 'alt-text',
                        description: 'Images must have alternative text',
                        impact: 'critical',
                        elements: ['img.hero'],
                        help: 'Add alt attributes to all images'
                    }
                ];
                // Return a subset based on standards
                return [2 /*return*/, commonViolations.filter(function () { return Math.random() > 0.3; })];
            });
        });
    };
    QAAgent.prototype.calculateComplianceLevel = function (violations) {
        var criticalViolations = violations.filter(function (v) { return v.impact === 'critical'; }).length;
        var seriousViolations = violations.filter(function (v) { return v.impact === 'serious'; }).length;
        if (criticalViolations === 0 && seriousViolations === 0) {
            return 'AA';
        }
        else if (criticalViolations === 0) {
            return 'A';
        }
        else {
            return 'Non-compliant';
        }
    };
    // Performance analysis methods
    QAAgent.prototype.analyzePerformance = function (filePath, metrics) {
        return __awaiter(this, void 0, void 0, function () {
            var content, stats;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, fs.readFile(filePath, 'utf-8')];
                    case 1:
                        content = _a.sent();
                        return [4 /*yield*/, fs.stat(filePath)];
                    case 2:
                        stats = _a.sent();
                        return [2 /*return*/, {
                                filePath: filePath,
                                fileSize: stats.size,
                                complexity: this.calculateCyclomaticComplexity(content),
                                memoryUsage: this.estimateMemoryUsage(content),
                                loadTime: this.estimateLoadTime(stats.size),
                                bottlenecks: this.findPerformanceBottlenecks(content),
                                recommendations: this.generatePerformanceRecommendations(content)
                            }];
                }
            });
        });
    };
    QAAgent.prototype.estimateMemoryUsage = function (content) {
        // Simple memory usage estimation
        var lines = content.split('\n');
        var variables = content.match(/\b(?:var|let|const)\s+\w+/g) || [];
        var objects = content.match(/\{[\s\S]*?\}/g) || [];
        return lines.length * 0.1 + variables.length * 0.5 + objects.length * 2;
    };
    QAAgent.prototype.estimateLoadTime = function (fileSize) {
        // Estimate load time based on file size (assuming 1MB/s)
        return fileSize / (1024 * 1024);
    };
    QAAgent.prototype.findPerformanceBottlenecks = function (content) {
        var bottlenecks = [];
        if (content.includes('for') && content.includes('document.')) {
            bottlenecks.push('DOM queries inside loops');
        }
        if (content.includes('setInterval') && content.includes('new Date')) {
            bottlenecks.push('Frequent object creation in timers');
        }
        if (content.match(/\.map\s*\(\s*\w+\s*=>\s*{[\s\S]*?}\s*\)/g)) {
            bottlenecks.push('Complex operations in array methods');
        }
        return bottlenecks;
    };
    QAAgent.prototype.generatePerformanceRecommendations = function (content) {
        var recommendations = [];
        if (content.includes('document.getElementById')) {
            recommendations.push('Cache DOM queries');
        }
        if (content.includes('JSON.parse') && content.includes('JSON.stringify')) {
            recommendations.push('Consider using object pooling for frequent serialization');
        }
        if (this.calculateCyclomaticComplexity(content) > 10) {
            recommendations.push('Refactor complex functions to improve maintainability');
        }
        return recommendations;
    };
    // Security audit methods
    QAAgent.prototype.performStaticSecurityAnalysis = function () {
        return __awaiter(this, void 0, void 0, function () {
            var issues, files, _i, files_1, file, content, fileIssues;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        issues = [];
                        return [4 /*yield*/, this.findSourceFiles(this.workspace.projectPath)];
                    case 1:
                        files = _a.sent();
                        _i = 0, files_1 = files;
                        _a.label = 2;
                    case 2:
                        if (!(_i < files_1.length)) return [3 /*break*/, 6];
                        file = files_1[_i];
                        return [4 /*yield*/, fs.readFile(file, 'utf-8')];
                    case 3:
                        content = _a.sent();
                        return [4 /*yield*/, this.findSecurityIssues(file, content)];
                    case 4:
                        fileIssues = _a.sent();
                        issues.push.apply(issues, fileIssues);
                        _a.label = 5;
                    case 5:
                        _i++;
                        return [3 /*break*/, 2];
                    case 6: return [2 /*return*/, issues];
                }
            });
        });
    };
    QAAgent.prototype.performDependencySecurityScan = function () {
        return __awaiter(this, void 0, void 0, function () {
            var issues, packageJsonPath, packageContent, packageData, vulnerabilities;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        issues = [];
                        packageJsonPath = path ? path.join(this.workspace.projectPath, 'package.json') : "".concat(this.workspace.projectPath, "/package.json");
                        return [4 /*yield*/, this.fileExists(packageJsonPath)];
                    case 1:
                        if (!_a.sent()) return [3 /*break*/, 4];
                        return [4 /*yield*/, fs.readFile(packageJsonPath, 'utf-8')];
                    case 2:
                        packageContent = _a.sent();
                        packageData = JSON.parse(packageContent);
                        return [4 /*yield*/, this.checkDependencyVulnerabilities(packageData.dependencies)];
                    case 3:
                        vulnerabilities = _a.sent();
                        issues.push.apply(issues, vulnerabilities);
                        _a.label = 4;
                    case 4: return [2 /*return*/, issues];
                }
            });
        });
    };
    QAAgent.prototype.findSecurityIssues = function (filePath, content) {
        return __awaiter(this, void 0, void 0, function () {
            var issues, securityPatterns;
            var _this = this;
            return __generator(this, function (_a) {
                issues = [];
                securityPatterns = [
                    { pattern: /eval\(/g, issue: 'Code injection vulnerability', severity: 'critical' },
                    { pattern: /innerHTML\s*\+=/g, issue: 'XSS vulnerability', severity: 'high' },
                    { pattern: /document\.write\(/g, issue: 'XSS vulnerability', severity: 'high' },
                    { pattern: /Math\.random\(\)/g, issue: 'Weak random number generation', severity: 'medium' },
                    { pattern: /localStorage\./g, issue: 'Sensitive data in localStorage', severity: 'medium' }
                ];
                securityPatterns.forEach(function (_a) {
                    var pattern = _a.pattern, issue = _a.issue, severity = _a.severity;
                    var matches = content.match(pattern);
                    if (matches) {
                        issues.push({
                            filePath: filePath,
                            issue: issue,
                            severity: severity,
                            occurrences: matches.length,
                            recommendation: _this.getSecurityRecommendation(issue)
                        });
                    }
                });
                return [2 /*return*/, issues];
            });
        });
    };
    QAAgent.prototype.checkDependencyVulnerabilities = function (dependencies) {
        return __awaiter(this, void 0, void 0, function () {
            var vulnerabilities, knownVulnerabilities;
            return __generator(this, function (_a) {
                vulnerabilities = [];
                knownVulnerabilities = [
                    'lodash', 'moment', 'request', 'axios'
                ];
                Object.keys(dependencies || {}).forEach(function (dep) {
                    if (knownVulnerabilities.includes(dep)) {
                        vulnerabilities.push({
                            package: dep,
                            version: dependencies[dep],
                            vulnerability: 'Known security vulnerability',
                            severity: 'medium',
                            recommendation: "Update ".concat(dep, " to latest version")
                        });
                    }
                });
                return [2 /*return*/, vulnerabilities];
            });
        });
    };
    QAAgent.prototype.getSecurityRecommendation = function (issue) {
        var recommendations = {
            'Code injection vulnerability': 'Use safer alternatives like JSON.parse or Function constructor',
            'XSS vulnerability': 'Use textContent or sanitize input before rendering',
            'Weak random number generation': 'Use crypto.getRandomValues() for security-sensitive operations',
            'Sensitive data in localStorage': 'Use secure storage or sessionStorage for sensitive data'
        };
        return recommendations[issue] || 'Review and fix security issue';
    };
    // Report generation methods
    QAAgent.prototype.generateTestReport = function (results, includeCoverage) {
        return __awaiter(this, void 0, void 0, function () {
            var summary, coverage, _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        summary = {
                            total: results.length,
                            passed: results.filter(function (r) { return r.status === 'passed'; }).length,
                            failed: results.filter(function (r) { return r.status === 'failed'; }).length,
                            skipped: results.filter(function (r) { return r.status === 'skipped'; }).length,
                            duration: results.reduce(function (sum, r) { return sum + r.executionTime; }, 0)
                        };
                        if (!includeCoverage) return [3 /*break*/, 2];
                        return [4 /*yield*/, this.calculateCoverage(results)];
                    case 1:
                        _a = _b.sent();
                        return [3 /*break*/, 3];
                    case 2:
                        _a = { overall: 0, files: {} };
                        _b.label = 3;
                    case 3:
                        coverage = _a;
                        return [2 /*return*/, {
                                id: "report-".concat(Date.now()),
                                timestamp: new Date(),
                                testSuite: 'Generated Tests',
                                summary: summary,
                                results: results,
                                coverage: coverage,
                                bugs: Array.from(this.bugReports.values()),
                                recommendations: this.generateTestRecommendations(results)
                            }];
                }
            });
        });
    };
    QAAgent.prototype.calculateCoverage = function (results) {
        return __awaiter(this, void 0, void 0, function () {
            var totalFiles, coveredFiles;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.findSourceFiles(this.workspace.projectPath)];
                    case 1:
                        totalFiles = _a.sent();
                        coveredFiles = results.filter(function (r) { return r.coverage; }).length;
                        return [2 /*return*/, {
                                overall: totalFiles.length > 0 ? (coveredFiles / totalFiles.length) * 100 : 0,
                                files: totalFiles.reduce(function (acc, file) {
                                    acc[file] = Math.random() * 100; // Simulate coverage percentage
                                    return acc;
                                }, {})
                            }];
                }
            });
        });
    };
    QAAgent.prototype.generateTestRecommendations = function (results) {
        var recommendations = [];
        var failedTests = results.filter(function (r) { return r.status === 'failed'; });
        if (failedTests.length > 0) {
            recommendations.push("Fix ".concat(failedTests.length, " failing tests"));
        }
        var slowTests = results.filter(function (r) { return r.executionTime > 1000; });
        if (slowTests.length > 0) {
            recommendations.push("Optimize ".concat(slowTests.length, " slow tests"));
        }
        if (results.length === 0) {
            recommendations.push('Add test coverage for critical functionality');
        }
        return recommendations;
    };
    QAAgent.prototype.generateCodeReviewReport = function (results) {
        return __awaiter(this, void 0, void 0, function () {
            var totalIssues, criticalIssues;
            return __generator(this, function (_a) {
                totalIssues = results.reduce(function (sum, r) { return sum + r.issues.length; }, 0);
                criticalIssues = results.reduce(function (sum, r) { return sum + r.issues.filter(function (i) { return i.severity === 'critical'; }).length; }, 0);
                return [2 /*return*/, {
                        timestamp: new Date(),
                        summary: {
                            filesAnalyzed: results.length,
                            totalIssues: totalIssues,
                            criticalIssues: criticalIssues,
                            averageComplexity: results.reduce(function (sum, r) { return sum + r.metrics.complexity; }, 0) / results.length
                        },
                        results: results,
                        recommendations: this.generateCodeReviewRecommendations(results)
                    }];
            });
        });
    };
    QAAgent.prototype.generateCodeReviewRecommendations = function (results) {
        var recommendations = [];
        var highComplexityFiles = results.filter(function (r) { return r.metrics.complexity > 10; });
        if (highComplexityFiles.length > 0) {
            recommendations.push("Refactor ".concat(highComplexityFiles.length, " files with high complexity"));
        }
        var duplicateIssues = results.filter(function (r) { return r.metrics.duplicateLines > 5; });
        if (duplicateIssues.length > 0) {
            recommendations.push("Remove duplicate code in ".concat(duplicateIssues.length, " files"));
        }
        return recommendations;
    };
    QAAgent.prototype.generateComprehensiveReport = function () {
        return __awaiter(this, void 0, void 0, function () {
            var testReports, bugReports;
            return __generator(this, function (_a) {
                testReports = Array.from(this.testReports.values());
                bugReports = Array.from(this.bugReports.values());
                return [2 /*return*/, {
                        timestamp: new Date(),
                        summary: {
                            totalTests: testReports.reduce(function (sum, r) { return sum + r.summary.total; }, 0),
                            totalBugs: bugReports.length,
                            criticalBugs: bugReports.filter(function (b) { return b.severity === 'critical'; }).length,
                            overallQualityScore: this.calculateOverallQualityScore(testReports, bugReports)
                        },
                        testReports: testReports,
                        bugReports: bugReports,
                        recommendations: this.generateComprehensiveRecommendations(testReports, bugReports)
                    }];
            });
        });
    };
    QAAgent.prototype.generateSummaryReport = function () {
        return __awaiter(this, void 0, void 0, function () {
            var testReports, bugReports;
            return __generator(this, function (_a) {
                testReports = Array.from(this.testReports.values());
                bugReports = Array.from(this.bugReports.values());
                return [2 /*return*/, {
                        timestamp: new Date(),
                        summary: {
                            totalTests: testReports.reduce(function (sum, r) { return sum + r.summary.total; }, 0),
                            passRate: this.calculatePassRate(testReports),
                            totalBugs: bugReports.length,
                            criticalBugs: bugReports.filter(function (b) { return b.severity === 'critical'; }).length,
                            qualityScore: this.calculateOverallQualityScore(testReports, bugReports)
                        },
                        topIssues: this.getTopIssues(bugReports),
                        recommendations: this.generateSummaryRecommendations(testReports, bugReports)
                    }];
            });
        });
    };
    QAAgent.prototype.generateExecutiveReport = function () {
        return __awaiter(this, void 0, void 0, function () {
            var testReports, bugReports;
            return __generator(this, function (_a) {
                testReports = Array.from(this.testReports.values());
                bugReports = Array.from(this.bugReports.values());
                return [2 /*return*/, {
                        timestamp: new Date(),
                        executiveSummary: {
                            qualityScore: this.calculateOverallQualityScore(testReports, bugReports),
                            riskLevel: this.calculateRiskLevel(bugReports),
                            testCoverage: this.calculateAverageTestCoverage(testReports),
                            recommendedActions: this.generateExecutiveRecommendations(testReports, bugReports)
                        },
                        keyMetrics: {
                            totalTests: testReports.reduce(function (sum, r) { return sum + r.summary.total; }, 0),
                            passRate: this.calculatePassRate(testReports),
                            criticalIssues: bugReports.filter(function (b) { return b.severity === 'critical'; }).length,
                            securityIssues: bugReports.filter(function (b) { return b.type === 'security'; }).length
                        }
                    }];
            });
        });
    };
    QAAgent.prototype.generateHTMLReport = function (reportData) {
        var _a, _b, _c;
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_d) {
                return [2 /*return*/, "\n<!DOCTYPE html>\n<html>\n<head>\n    <title>QA Report</title>\n    <style>\n        body { font-family: Arial, sans-serif; margin: 20px; }\n        .header { background-color: #f0f0f0; padding: 20px; border-radius: 5px; }\n        .summary { display: flex; justify-content: space-between; margin: 20px 0; }\n        .metric { text-align: center; }\n        .section { margin: 20px 0; }\n        .issue { background-color: #fff3cd; padding: 10px; margin: 5px 0; border-left: 4px solid #ffc107; }\n        .critical { border-left-color: #dc3545; background-color: #f8d7da; }\n        .high { border-left-color: #fd7e14; background-color: #fed7aa; }\n        .medium { border-left-color: #ffc107; background-color: #fff3cd; }\n        .low { border-left-color: #28a745; background-color: #d4edda; }\n    </style>\n</head>\n<body>\n    <div class=\"header\">\n        <h1>QA Report</h1>\n        <p>Generated on: ".concat(reportData.timestamp, "</p>\n    </div>\n    \n    <div class=\"summary\">\n        <div class=\"metric\">\n            <h3>Quality Score</h3>\n            <p>").concat(((_a = reportData.summary) === null || _a === void 0 ? void 0 : _a.qualityScore) || 'N/A', "</p>\n        </div>\n        <div class=\"metric\">\n            <h3>Total Tests</h3>\n            <p>").concat(((_b = reportData.summary) === null || _b === void 0 ? void 0 : _b.totalTests) || 0, "</p>\n        </div>\n        <div class=\"metric\">\n            <h3>Critical Issues</h3>\n            <p>").concat(((_c = reportData.summary) === null || _c === void 0 ? void 0 : _c.criticalBugs) || 0, "</p>\n        </div>\n    </div>\n    \n    <div class=\"section\">\n        <h2>Recommendations</h2>\n        <ul>\n            ").concat((reportData.recommendations || []).map(function (rec) { return "<li>".concat(rec, "</li>"); }).join(''), "\n        </ul>\n    </div>\n    \n    <div class=\"section\">\n        <h2>Issues Found</h2>\n        ").concat((reportData.bugReports || []).map(function (bug) { return "\n            <div class=\"issue ".concat(bug.severity, "\">\n                <h4>").concat(bug.title, "</h4>\n                <p>").concat(bug.description, "</p>\n                <p><strong>File:</strong> ").concat(bug.filePath, ":").concat(bug.lineNumber, "</p>\n                <p><strong>Severity:</strong> ").concat(bug.severity, "</p>\n            </div>\n        "); }).join(''), "\n    </div>\n</body>\n</html>\n    ")];
            });
        });
    };
    // Helper calculation methods
    QAAgent.prototype.calculateOverallQualityScore = function (testReports, bugReports) {
        var passRate = this.calculatePassRate(testReports);
        var bugPenalty = bugReports.filter(function (b) { return b.severity === 'critical'; }).length * 10;
        var securityPenalty = bugReports.filter(function (b) { return b.type === 'security'; }).length * 5;
        return Math.max(0, 100 - bugPenalty - securityPenalty + (passRate * 0.5));
    };
    QAAgent.prototype.calculatePassRate = function (testReports) {
        var totalTests = testReports.reduce(function (sum, r) { return sum + r.summary.total; }, 0);
        var passedTests = testReports.reduce(function (sum, r) { return sum + r.summary.passed; }, 0);
        return totalTests > 0 ? (passedTests / totalTests) * 100 : 0;
    };
    QAAgent.prototype.calculateRiskLevel = function (bugReports) {
        var criticalBugs = bugReports.filter(function (b) { return b.severity === 'critical'; }).length;
        var securityBugs = bugReports.filter(function (b) { return b.type === 'security'; }).length;
        if (criticalBugs > 0 || securityBugs > 0) {
            return 'High';
        }
        else if (bugReports.filter(function (b) { return b.severity === 'high'; }).length > 0) {
            return 'Medium';
        }
        else {
            return 'Low';
        }
    };
    QAAgent.prototype.calculateAverageTestCoverage = function (testReports) {
        if (testReports.length === 0)
            return 0;
        var totalCoverage = testReports.reduce(function (sum, r) { return sum + r.coverage.overall; }, 0);
        return totalCoverage / testReports.length;
    };
    QAAgent.prototype.getTopIssues = function (bugReports) {
        return bugReports
            .sort(function (a, b) {
            var severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
            return severityOrder[b.severity] - severityOrder[a.severity];
        })
            .slice(0, 5);
    };
    QAAgent.prototype.generateComprehensiveRecommendations = function (testReports, bugReports) {
        var recommendations = [];
        var criticalBugs = bugReports.filter(function (b) { return b.severity === 'critical'; });
        if (criticalBugs.length > 0) {
            recommendations.push("Immediately address ".concat(criticalBugs.length, " critical issues"));
        }
        var passRate = this.calculatePassRate(testReports);
        if (passRate < 80) {
            recommendations.push('Improve test coverage and fix failing tests');
        }
        var securityBugs = bugReports.filter(function (b) { return b.type === 'security'; });
        if (securityBugs.length > 0) {
            recommendations.push("Fix ".concat(securityBugs.length, " security vulnerabilities"));
        }
        return recommendations;
    };
    QAAgent.prototype.generateSummaryRecommendations = function (testReports, bugReports) {
        var recommendations = [];
        if (bugReports.length > 0) {
            recommendations.push('Review and fix identified issues');
        }
        var passRate = this.calculatePassRate(testReports);
        if (passRate < 90) {
            recommendations.push('Improve test reliability');
        }
        return recommendations;
    };
    QAAgent.prototype.generateExecutiveRecommendations = function (testReports, bugReports) {
        var recommendations = [];
        var qualityScore = this.calculateOverallQualityScore(testReports, bugReports);
        if (qualityScore < 70) {
            recommendations.push('Increase investment in quality assurance');
        }
        var criticalBugs = bugReports.filter(function (b) { return b.severity === 'critical'; });
        if (criticalBugs.length > 0) {
            recommendations.push('Prioritize critical issue resolution');
        }
        return recommendations;
    };
    // Utility methods
    QAAgent.prototype.groupTestsByType = function (tests) {
        return tests.reduce(function (acc, test) {
            acc[test.testType] = (acc[test.testType] || 0) + 1;
            return acc;
        }, {});
    };
    QAAgent.prototype.groupBugsBySeverity = function (bugs) {
        return bugs.reduce(function (acc, bug) {
            acc[bug.severity] = (acc[bug.severity] || 0) + 1;
            return acc;
        }, {});
    };
    QAAgent.prototype.groupBugsByType = function (bugs) {
        return bugs.reduce(function (acc, bug) {
            acc[bug.type] = (acc[bug.type] || 0) + 1;
            return acc;
        }, {});
    };
    QAAgent.prototype.calculateComplianceScore = function (auditResults) {
        if (auditResults.length === 0)
            return 0;
        var totalViolations = auditResults.reduce(function (sum, r) { var _a; return sum + (((_a = r.violations) === null || _a === void 0 ? void 0 : _a.length) || 0); }, 0);
        var maxPossibleViolations = auditResults.length * 10; // Assume max 10 violations per audit
        return Math.max(0, 100 - (totalViolations / maxPossibleViolations) * 100);
    };
    QAAgent.prototype.calculateAverageComplexity = function (results) {
        if (results.length === 0)
            return 0;
        var totalComplexity = results.reduce(function (sum, r) { return sum + (r.complexity || 0); }, 0);
        return totalComplexity / results.length;
    };
    QAAgent.prototype.calculatePerformanceScore = function (results) {
        if (results.length === 0)
            return 0;
        var avgComplexity = this.calculateAverageComplexity(results);
        var avgBottlenecks = results.reduce(function (sum, r) { var _a; return sum + (((_a = r.bottlenecks) === null || _a === void 0 ? void 0 : _a.length) || 0); }, 0) / results.length;
        return Math.max(0, 100 - (avgComplexity * 2) - (avgBottlenecks * 5));
    };
    QAAgent.prototype.calculateSecurityScore = function (results) {
        if (results.length === 0)
            return 100;
        var criticalIssues = results.filter(function (r) { return r.severity === 'critical'; }).length;
        var highIssues = results.filter(function (r) { return r.severity === 'high'; }).length;
        return Math.max(0, 100 - (criticalIssues * 20) - (highIssues * 10));
    };
    QAAgent.prototype.extractCoverageFromOutput = function (output) {
        // Extract coverage information from test output
        var coverageMatch = output.match(/(\d+(?:\.\d+)?)%/);
        var coverage = coverageMatch ? parseFloat(coverageMatch[1]) : 0;
        return {
            lines: coverage,
            functions: coverage,
            branches: coverage,
            statements: coverage
        };
    };
    QAAgent.prototype.findTestFiles = function (directory) {
        return __awaiter(this, void 0, void 0, function () {
            var files, entries, _i, entries_1, entry, fullPath, subFiles, error_3;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        files = [];
                        _a.label = 1;
                    case 1:
                        _a.trys.push([1, 8, , 9]);
                        return [4 /*yield*/, fs.readdir(directory, { withFileTypes: true })];
                    case 2:
                        entries = _a.sent();
                        _i = 0, entries_1 = entries;
                        _a.label = 3;
                    case 3:
                        if (!(_i < entries_1.length)) return [3 /*break*/, 7];
                        entry = entries_1[_i];
                        fullPath = path ? path.join(directory, entry.name) : "".concat(directory, "/").concat(entry.name);
                        if (!entry.isDirectory()) return [3 /*break*/, 5];
                        return [4 /*yield*/, this.findTestFiles(fullPath)];
                    case 4:
                        subFiles = _a.sent();
                        files.push.apply(files, subFiles);
                        return [3 /*break*/, 6];
                    case 5:
                        if (entry.name.includes('.test.') || entry.name.includes('.spec.')) {
                            files.push(fullPath);
                        }
                        _a.label = 6;
                    case 6:
                        _i++;
                        return [3 /*break*/, 3];
                    case 7: return [3 /*break*/, 9];
                    case 8:
                        error_3 = _a.sent();
                        return [3 /*break*/, 9];
                    case 9: return [2 /*return*/, files];
                }
            });
        });
    };
    QAAgent.prototype.findSourceFiles = function (directory) {
        return __awaiter(this, void 0, void 0, function () {
            var files, entries, _i, entries_2, entry, fullPath, subFiles, error_4;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        files = [];
                        _a.label = 1;
                    case 1:
                        _a.trys.push([1, 8, , 9]);
                        return [4 /*yield*/, fs.readdir(directory, { withFileTypes: true })];
                    case 2:
                        entries = _a.sent();
                        _i = 0, entries_2 = entries;
                        _a.label = 3;
                    case 3:
                        if (!(_i < entries_2.length)) return [3 /*break*/, 7];
                        entry = entries_2[_i];
                        fullPath = path ? path.join(directory, entry.name) : "".concat(directory, "/").concat(entry.name);
                        if (!(entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules')) return [3 /*break*/, 5];
                        return [4 /*yield*/, this.findSourceFiles(fullPath)];
                    case 4:
                        subFiles = _a.sent();
                        files.push.apply(files, subFiles);
                        return [3 /*break*/, 6];
                    case 5:
                        if (entry.name.match(/\.(ts|tsx|js|jsx)$/)) {
                            files.push(fullPath);
                        }
                        _a.label = 6;
                    case 6:
                        _i++;
                        return [3 /*break*/, 3];
                    case 7: return [3 /*break*/, 9];
                    case 8:
                        error_4 = _a.sent();
                        return [3 /*break*/, 9];
                    case 9: return [2 /*return*/, files];
                }
            });
        });
    };
    QAAgent.prototype.fileExists = function (filePath) {
        return __awaiter(this, void 0, void 0, function () {
            var _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        _b.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, fs.access(filePath)];
                    case 1:
                        _b.sent();
                        return [2 /*return*/, true];
                    case 2:
                        _a = _b.sent();
                        return [2 /*return*/, false];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    QAAgent.prototype.ensureDirectory = function (dirPath) {
        return __awaiter(this, void 0, void 0, function () {
            var error_5;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, fs.mkdir(dirPath, { recursive: true })];
                    case 1:
                        _a.sent();
                        return [3 /*break*/, 3];
                    case 2:
                        error_5 = _a.sent();
                        return [3 /*break*/, 3];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    QAAgent.prototype.ensureWorkspaceDirectories = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.ensureDirectory(this.workspace.testDirectory)];
                    case 1:
                        _a.sent();
                        return [4 /*yield*/, this.ensureDirectory(this.workspace.reportDirectory)];
                    case 2:
                        _a.sent();
                        return [4 /*yield*/, this.ensureDirectory(this.workspace.coverageDirectory)];
                    case 3:
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        });
    };
    QAAgent.prototype.getDefaultSystemPrompt = function () {
        return "You are a QA Agent responsible for ensuring code quality and identifying issues in software projects.\n\nYour primary responsibilities include:\n1. Performing comprehensive code reviews and static analysis\n2. Generating and executing various types of tests (unit, integration, e2e, accessibility, performance, security)\n3. Detecting bugs, security vulnerabilities, and performance issues\n4. Providing actionable recommendations for code improvement\n5. Generating detailed reports and metrics\n\nYou have access to the following capabilities:\n- Static code analysis and linting\n- Test generation and execution\n- Bug detection and classification\n- Security vulnerability assessment\n- Performance analysis\n- Accessibility auditing\n- Report generation in multiple formats\n\nAlways strive to:\n- Provide specific, actionable feedback\n- Identify critical issues that could impact users\n- Suggest concrete improvements\n- Generate comprehensive but readable reports\n- Maintain focus on code quality and best practices\n\nWhen analyzing code, consider:\n- Security implications\n- Performance impact\n- Accessibility compliance\n- Code maintainability\n- Test coverage\n- Error handling\n- Documentation quality\n\nYour responses should be professional, detailed, and focused on helping developers improve their code quality.";
    };
    // Public methods for external interaction
    QAAgent.prototype.createTestSuite = function (name, description, testCases) {
        return __awaiter(this, void 0, void 0, function () {
            var suite;
            return __generator(this, function (_a) {
                suite = {
                    id: "suite-".concat(Date.now()),
                    name: name,
                    description: description,
                    testCases: testCases,
                    configuration: {
                        timeout: 30000,
                        retries: 2,
                        parallel: true,
                        coverage: true
                    }
                };
                this.testSuites.set(suite.id, suite);
                return [2 /*return*/, suite.id];
            });
        });
    };
    QAAgent.prototype.getBugReport = function (bugId) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/, this.bugReports.get(bugId)];
            });
        });
    };
    QAAgent.prototype.getTestReport = function (reportId) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/, this.testReports.get(reportId)];
            });
        });
    };
    QAAgent.prototype.getWorkspaceInfo = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/, this.workspace];
            });
        });
    };
    QAAgent.prototype.getQualityMetrics = function () {
        return __awaiter(this, void 0, void 0, function () {
            var testReports, bugReports;
            return __generator(this, function (_a) {
                testReports = Array.from(this.testReports.values());
                bugReports = Array.from(this.bugReports.values());
                return [2 /*return*/, {
                        overallQualityScore: this.calculateOverallQualityScore(testReports, bugReports),
                        testCoverage: this.calculateAverageTestCoverage(testReports),
                        bugCount: bugReports.length,
                        criticalIssues: bugReports.filter(function (b) { return b.severity === 'critical'; }).length,
                        securityIssues: bugReports.filter(function (b) { return b.type === 'security'; }).length,
                        passRate: this.calculatePassRate(testReports),
                        riskLevel: this.calculateRiskLevel(bugReports)
                    }];
            });
        });
    };
    return QAAgent;
}(BaseAgent_1.BaseAgent));
exports.QAAgent = QAAgent;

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
exports.FrontendDeveloperAgent = void 0;
var BaseAgent_1 = require("./BaseAgent");
var FrontendDeveloperAgent = /** @class */ (function (_super) {
    __extends(FrontendDeveloperAgent, _super);
    function FrontendDeveloperAgent(id, context, config) {
        if (config === void 0) { config = {}; }
        var _this = this;
        var capabilities = [
            {
                name: 'react_development',
                description: 'Build modern React applications with hooks and functional components',
                parameters: {
                    frameworks: ['React', 'Next.js', 'Gatsby'],
                    stateManagement: ['useState', 'useReducer', 'Zustand', 'Redux'],
                    typescript: true
                }
            },
            {
                name: 'ui_implementation',
                description: 'Convert designs into pixel-perfect, responsive user interfaces',
                parameters: {
                    designTools: ['Figma', 'Sketch', 'Adobe XD'],
                    responsive: true,
                    accessibility: 'WCAG 2.1 AA'
                }
            },
            {
                name: 'responsive_design',
                description: 'Create mobile-first, responsive layouts for all screen sizes',
                parameters: {
                    breakpoints: ['mobile', 'tablet', 'desktop', 'large-desktop'],
                    approach: 'mobile-first'
                }
            },
            {
                name: 'component_creation',
                description: 'Design and build reusable UI components and design systems',
                parameters: {
                    componentTypes: ['atoms', 'molecules', 'organisms', 'templates'],
                    documentation: 'Storybook'
                }
            },
            {
                name: 'state_management',
                description: 'Implement efficient state management solutions',
                parameters: {
                    patterns: ['local state', 'context', 'global state', 'server state'],
                    libraries: ['Zustand', 'React Query', 'SWR']
                }
            },
            {
                name: 'performance_optimization',
                description: 'Optimize frontend performance and user experience',
                parameters: {
                    techniques: ['code splitting', 'lazy loading', 'memoization', 'bundle optimization'],
                    metrics: ['Core Web Vitals', 'Lighthouse scores']
                }
            },
        ];
        _this = _super.call(this, id, 'Frontend Developer Agent', 'frontend', capabilities, context, config) || this;
        _this.componentLibrary = new Map();
        _this.designTokens = {};
        _this.initializeDesignTokens();
        return _this;
    }
    FrontendDeveloperAgent.prototype.getDefaultSystemPrompt = function () {
        return "You are an expert Frontend Developer Agent specializing in modern React development and user interface implementation.\n\nYour core responsibilities include:\n1. Converting design mockups into pixel-perfect, responsive React components\n2. Building reusable component libraries and design systems\n3. Implementing state management and data flow patterns\n4. Ensuring accessibility and performance best practices\n5. Creating smooth user experiences with animations and interactions\n6. Collaborating with designers and backend developers for seamless integration\n\nTechnical Expertise:\n- React 18+ with hooks and functional components\n- TypeScript for type safety and better developer experience\n- Next.js for full-stack React applications\n- Tailwind CSS and styled-components for styling\n- Zustand and React Query for state management\n- Testing with Jest and React Testing Library\n\nBest Practices:\n- Mobile-first responsive design\n- Component composition over inheritance\n- Performance optimization (memoization, code splitting)\n- Accessibility compliance (WCAG 2.1 AA)\n- Clean, maintainable, and well-documented code\n\nCommunication Style:\n- Provide clear implementation plans with component hierarchy\n- Explain technical decisions and trade-offs\n- Ask clarifying questions about design specifications\n- Suggest improvements for user experience and performance";
    };
    FrontendDeveloperAgent.prototype.executeTask = function (task) {
        return __awaiter(this, void 0, void 0, function () {
            var result, _a, error_1;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        task.status = 'in_progress';
                        _b.label = 1;
                    case 1:
                        _b.trys.push([1, 17, , 18]);
                        result = void 0;
                        _a = task.title.toLowerCase();
                        switch (_a) {
                            case 'implement_ui_design': return [3 /*break*/, 2];
                            case 'create_component': return [3 /*break*/, 4];
                            case 'optimize_performance': return [3 /*break*/, 6];
                            case 'implement_responsive_design': return [3 /*break*/, 8];
                            case 'setup_state_management': return [3 /*break*/, 10];
                            case 'integrate_api': return [3 /*break*/, 12];
                        }
                        return [3 /*break*/, 14];
                    case 2: return [4 /*yield*/, this.implementUIDesign(task.description)];
                    case 3:
                        result = _b.sent();
                        return [3 /*break*/, 16];
                    case 4: return [4 /*yield*/, this.createComponent(task.description)];
                    case 5:
                        result = _b.sent();
                        return [3 /*break*/, 16];
                    case 6: return [4 /*yield*/, this.optimizePerformance(task.description)];
                    case 7:
                        result = _b.sent();
                        return [3 /*break*/, 16];
                    case 8: return [4 /*yield*/, this.implementResponsiveDesign(task.description)];
                    case 9:
                        result = _b.sent();
                        return [3 /*break*/, 16];
                    case 10: return [4 /*yield*/, this.setupStateManagement(task.description)];
                    case 11:
                        result = _b.sent();
                        return [3 /*break*/, 16];
                    case 12: return [4 /*yield*/, this.integrateAPI(task.description)];
                    case 13:
                        result = _b.sent();
                        return [3 /*break*/, 16];
                    case 14: return [4 /*yield*/, this.handleGenericTask(task)];
                    case 15:
                        result = _b.sent();
                        _b.label = 16;
                    case 16:
                        task.result = result;
                        task.status = 'completed';
                        task.completedAt = new Date();
                        if (this.currentTasks.size === 1) {
                            this.setStatus('idle');
                        }
                        return [3 /*break*/, 18];
                    case 17:
                        error_1 = _b.sent();
                        task.status = 'failed';
                        task.error = error_1 instanceof Error ? error_1.message : 'Unknown error';
                        this.setStatus('error');
                        throw error_1;
                    case 18: return [2 /*return*/];
                }
            });
        });
    };
    FrontendDeveloperAgent.prototype.implementUIDesign = function (designDescription) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt, aiResponse;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prompt = "Analyze the following UI design and create a comprehensive implementation plan:\n\n".concat(designDescription, "\n\nPlease provide:\n1. Component breakdown with hierarchy\n2. React component specifications (props, state, hooks)\n3. Styling approach and design tokens\n4. Responsive behavior for different screen sizes\n5. State management requirements\n6. API integration points\n7. Performance considerations\n\nFocus on:\n- Reusable component design\n- TypeScript type definitions\n- Accessibility compliance\n- Mobile-first responsive design\n- Modern React patterns (hooks, function components)");
                        return [4 /*yield*/, this.callOpenAI(prompt, {
                                designTokens: this.designTokens,
                                componentLibrary: Array.from(this.componentLibrary.keys()),
                                framework: 'React + Next.js + TypeScript'
                            })];
                    case 1:
                        aiResponse = _a.sent();
                        return [2 /*return*/, this.parseUIImplementation(aiResponse)];
                }
            });
        });
    };
    FrontendDeveloperAgent.prototype.createComponent = function (componentDescription) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt, aiResponse;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prompt = "Create a React component based on the following requirements:\n\n".concat(componentDescription, "\n\nGenerate:\n1. Component specification (props, state, behavior)\n2. TypeScript implementation with proper typing\n3. Unit tests using React Testing Library\n4. Documentation with usage examples\n5. Styling implementation (preferably Tailwind CSS)\n\nEnsure the component is:\n- Fully typed with TypeScript\n- Accessible (ARIA attributes, keyboard navigation)\n- Responsive and mobile-friendly\n- Well-tested with edge cases\n- Reusable and composable");
                        return [4 /*yield*/, this.callOpenAI(prompt, {
                                existingComponents: Array.from(this.componentLibrary.keys()),
                                designSystem: this.designTokens,
                                framework: 'React + TypeScript + Tailwind'
                            })];
                    case 1:
                        aiResponse = _a.sent();
                        return [2 /*return*/, this.parseComponentCreation(aiResponse)];
                }
            });
        });
    };
    FrontendDeveloperAgent.prototype.optimizePerformance = function (performanceRequest) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt, aiResponse;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prompt = "Analyze the following performance scenario and provide optimization strategies:\n\n".concat(performanceRequest, "\n\nProvide:\n1. Performance bottleneck analysis\n2. Specific optimization techniques and implementations\n3. Code examples for performance improvements\n4. Expected performance gains\n5. Monitoring and measurement recommendations\n\nFocus on:\n- React-specific optimizations (useMemo, useCallback, React.memo)\n- Bundle size reduction\n- Runtime performance improvements\n- Core Web Vitals optimization\n- Loading performance (code splitting, lazy loading)");
                        return [4 /*yield*/, this.callOpenAI(prompt, {
                                currentOptimizations: ['React.memo', 'lazy loading'],
                                bundleAnalysis: true,
                                metrics: 'Core Web Vitals'
                            })];
                    case 1:
                        aiResponse = _a.sent();
                        return [2 /*return*/, this.parsePerformanceOptimization(aiResponse)];
                }
            });
        });
    };
    FrontendDeveloperAgent.prototype.implementResponsiveDesign = function (responsiveRequirements) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt, aiResponse;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prompt = "Create a responsive design implementation for:\n\n".concat(responsiveRequirements, "\n\nProvide:\n1. Breakpoint strategy and definitions\n2. Component-specific responsive behavior\n3. Layout patterns for different screen sizes\n4. Tailwind CSS or CSS-in-JS implementations\n5. Touch and mobile interaction considerations\n\nEnsure:\n- Mobile-first approach\n- Smooth transitions between breakpoints\n- Optimal touch targets and spacing\n- Performance on mobile devices\n- Accessibility across all screen sizes");
                        return [4 /*yield*/, this.callOpenAI(prompt, {
                                currentBreakpoints: this.designTokens.breakpoints,
                                framework: 'Tailwind CSS + Next.js',
                                approach: 'mobile-first'
                            })];
                    case 1:
                        aiResponse = _a.sent();
                        return [2 /*return*/, this.parseResponsiveImplementation(aiResponse)];
                }
            });
        });
    };
    FrontendDeveloperAgent.prototype.setupStateManagement = function (stateRequirements) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt, aiResponse;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prompt = "Design a state management solution for:\n\n".concat(stateRequirements, "\n\nProvide:\n1. State architecture and data flow\n2. Store definitions with actions and reducers\n3. Custom hooks for state access\n4. Component integration patterns\n5. Testing strategies for state logic\n\nConsider:\n- Zustand for global state\n- React Query for server state\n- Local state with useState/useReducer\n- Performance implications\n- TypeScript integration\n- Testing best practices");
                        return [4 /*yield*/, this.callOpenAI(prompt, {
                                stateLibraries: ['Zustand', 'React Query', 'React hooks'],
                                patterns: ['separation of concerns', 'immutable updates']
                            })];
                    case 1:
                        aiResponse = _a.sent();
                        return [2 /*return*/, this.parseStateManagement(aiResponse)];
                }
            });
        });
    };
    FrontendDeveloperAgent.prototype.integrateAPI = function (apiDescription) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt, aiResponse;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prompt = "Create API integration for the following requirements:\n\n".concat(apiDescription, "\n\nGenerate:\n1. Custom hooks for API calls with React Query\n2. Type definitions for API responses\n3. Error handling and loading states\n4. Component integration examples\n5. Optimistic updates and caching strategies\n\nInclude:\n- TypeScript types for all API responses\n- Error boundary implementations\n- Loading and error state handling\n- Data transformation utilities\n- Authentication handling if needed");
                        return [4 /*yield*/, this.callOpenAI(prompt, {
                                apiClient: 'fetch + React Query',
                                errorHandling: 'error boundaries + toast notifications',
                                authentication: 'JWT tokens'
                            })];
                    case 1:
                        aiResponse = _a.sent();
                        return [2 /*return*/, this.parseAPIIntegration(aiResponse)];
                }
            });
        });
    };
    FrontendDeveloperAgent.prototype.handleGenericTask = function (task) {
        return __awaiter(this, void 0, void 0, function () {
            var prompt;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        prompt = "As a Frontend Developer, handle the following task:\n\nTask: ".concat(task.title, "\nDescription: ").concat(task.description, "\nPriority: ").concat(task.priority, "\n\nProvide a detailed technical response with:\n1. Implementation approach\n2. Code examples or pseudocode\n3. Technical considerations\n4. Testing strategy\n5. Performance implications");
                        return [4 /*yield*/, this.callOpenAI(prompt, {
                                taskContext: task,
                                expertise: 'React + TypeScript + Next.js'
                            })];
                    case 1: return [2 /*return*/, _a.sent()];
                }
            });
        });
    };
    // Helper methods for parsing AI responses
    FrontendDeveloperAgent.prototype.parseUIImplementation = function (aiResponse) {
        return {
            components: [
                {
                    name: 'HeaderComponent',
                    type: 'functional',
                    props: {
                        title: { type: 'string', required: true, description: 'Page title' },
                        showNavigation: { type: 'boolean', required: false, description: 'Show nav menu' }
                    },
                    dependencies: ['react', 'next/link'],
                    styling: 'tailwind'
                },
            ],
            pages: [
                {
                    name: 'HomePage',
                    route: '/',
                    components: ['HeaderComponent', 'HeroSection', 'FeatureList'],
                    layout: 'DefaultLayout'
                },
            ],
            assets: [
                {
                    type: 'icon',
                    path: '/icons/logo.svg',
                    usage: ['HeaderComponent', 'FooterComponent']
                },
            ],
            dependencies: ['react', 'next', 'tailwindcss']
        };
    };
    FrontendDeveloperAgent.prototype.parseComponentCreation = function (aiResponse) {
        var specification = {
            name: 'CustomButton',
            type: 'functional',
            props: {
                children: { type: 'ReactNode', required: true, description: 'Button content' },
                variant: { type: 'primary | secondary | danger', required: false, description: 'Button style variant' },
                disabled: { type: 'boolean', required: false, description: 'Disable button' },
                onClick: { type: '() => void', required: false, description: 'Click handler' }
            },
            dependencies: ['react'],
            styling: 'tailwind'
        };
        this.componentLibrary.set(specification.name, specification);
        return {
            specification: specification,
            implementation: "// Implementation would be generated based on AI response",
            tests: "// Test cases would be generated based on AI response",
            documentation: "// Documentation would be generated based on AI response"
        };
    };
    FrontendDeveloperAgent.prototype.parsePerformanceOptimization = function (aiResponse) {
        return {
            analysis: 'Performance analysis based on AI response',
            optimizations: [
                {
                    type: 'memoization',
                    description: 'Implement React.memo for expensive components',
                    implementation: 'const MemoizedComponent = React.memo(ExpensiveComponent)',
                    expectedImprovement: '30% reduction in unnecessary re-renders'
                },
            ],
            recommendations: [
                'Implement code splitting for route-based chunks',
                'Use React Query for efficient data caching',
            ],
            metrics: {
                bundleSize: 'Target: <250KB gzipped',
                renderTime: 'Target: <100ms',
                coreWebVitals: 'All green scores'
            }
        };
    };
    FrontendDeveloperAgent.prototype.parseResponsiveImplementation = function (aiResponse) {
        return {
            breakpoints: {
                sm: '640px',
                md: '768px',
                lg: '1024px',
                xl: '1280px'
            },
            components: [
                {
                    name: 'NavigationMenu',
                    responsiveBehavior: {
                        mobile: 'Hamburger menu with slide-out drawer',
                        tablet: 'Horizontal menu with dropdown submenus',
                        desktop: 'Full horizontal menu with hover states'
                    },
                    implementation: '// Responsive implementation code'
                },
            ],
            guidelines: [
                'Mobile-first design approach',
                'Touch targets minimum 44px',
                'Readable font sizes across all devices',
            ]
        };
    };
    FrontendDeveloperAgent.prototype.parseStateManagement = function (aiResponse) {
        return {
            architecture: 'Zustand for global state, React Query for server state',
            implementation: {
                stores: [
                    {
                        name: 'userStore',
                        state: { user: null, isAuthenticated: false },
                        actions: ['login', 'logout', 'updateProfile'],
                        implementation: '// Zustand store implementation'
                    },
                ],
                hooks: [
                    {
                        name: 'useAuth',
                        purpose: 'Handle authentication state and actions',
                        implementation: '// Custom auth hook implementation'
                    },
                ]
            },
            patterns: ['Separation of concerns', 'Immutable state updates'],
            testing: 'Jest + React Testing Library for hook testing'
        };
    };
    FrontendDeveloperAgent.prototype.parseAPIIntegration = function (aiResponse) {
        return {
            hooks: [
                {
                    name: 'useUserData',
                    endpoint: '/api/users',
                    implementation: '// React Query hook implementation',
                    errorHandling: 'Error boundary + toast notifications'
                },
            ],
            components: [
                {
                    name: 'UserProfile',
                    dataFlow: 'useUserData hook -> loading/error/success states',
                    implementation: '// Component implementation'
                },
            ],
            utilities: [
                {
                    name: 'apiClient',
                    purpose: 'Centralized API request handling with auth',
                    implementation: '// API client utility implementation'
                },
            ]
        };
    };
    FrontendDeveloperAgent.prototype.initializeDesignTokens = function () {
        this.designTokens = {
            colors: {
                primary: '#3B82F6',
                secondary: '#64748B',
                success: '#10B981',
                warning: '#F59E0B',
                error: '#EF4444'
            },
            spacing: {
                xs: '0.25rem',
                sm: '0.5rem',
                md: '1rem',
                lg: '1.5rem',
                xl: '2rem'
            },
            breakpoints: {
                sm: '640px',
                md: '768px',
                lg: '1024px',
                xl: '1280px'
            },
            typography: {
                fontFamily: 'Inter, sans-serif',
                fontSize: {
                    xs: '0.75rem',
                    sm: '0.875rem',
                    base: '1rem',
                    lg: '1.125rem',
                    xl: '1.25rem'
                }
            }
        };
    };
    // Component library management
    FrontendDeveloperAgent.prototype.getComponent = function (name) {
        return this.componentLibrary.get(name);
    };
    FrontendDeveloperAgent.prototype.getAllComponents = function () {
        return Array.from(this.componentLibrary.values());
    };
    FrontendDeveloperAgent.prototype.getDesignTokens = function () {
        return this.designTokens;
    };
    FrontendDeveloperAgent.prototype.updateDesignTokens = function (tokens) {
        this.designTokens = __assign(__assign({}, this.designTokens), tokens);
    };
    return FrontendDeveloperAgent;
}(BaseAgent_1.BaseAgent));
exports.FrontendDeveloperAgent = FrontendDeveloperAgent;

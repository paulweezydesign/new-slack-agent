# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Design Context

Before any UI work, read these two files at the project root — they are the
strategic and visual sources of truth for AgencyOS:

- [`PRODUCT.md`](./PRODUCT.md) — register, users, brand personality,
  anti-references, design principles, accessibility floor. Answers "who / what
  / why".
- [`DESIGN.md`](./DESIGN.md) — Stitch-format design system. YAML frontmatter
  carries machine-readable tokens (colors, typography, rounded, spacing,
  components); markdown body has the Overview, Colors, Typography, Elevation,
  Components, and Do's-and-Don'ts sections. Answers "how it looks".
- [`.impeccable/design.json`](./.impeccable/design.json) — renderer sidecar
  (tonal ramps, shadows, motion, component HTML/CSS) for the impeccable live
  panel.

Headline rules to remember without opening the files: dark-first canvas
(`#0D0D0D`), single accent **Indicator Pink** (`#FF1493`) used like a warning
light at ≤10% viewport coverage, `Sora` for hierarchy + `DM Mono` for IDs,
square brand mark + 8px-rounded controls, flat by default with real
shadows only on floating UI, WCAG 2.2 AA.

Re-run `/impeccable teach` to refresh `PRODUCT.md`, `/impeccable document` to
refresh `DESIGN.md`. Both files are normative — do not improvise around them.

## Development Agency Project

This is a development agency project that uses Task Master AI for structured development workflows. The project focuses on building applications using a task-driven development approach with AI assistance.

## Essential Commands

### Task Master Workflow Commands

```bash
# Daily Development Workflow
task-master list                     # Show current tasks and status
task-master next                     # Get next available task
task-master show <id>               # View detailed task information

# Task Management
task-master set-status --id=<id> --status=done    # Mark task complete
task-master expand --id=<id> --research           # Break task into subtasks
task-master update-subtask --id=<id> --prompt="progress notes"

# Project Analysis
task-master analyze-complexity --research         # Analyze task complexity
task-master research "query" --tree --files       # Research with project context
```

### Git & Development Commands

```bash
# Standard Git workflow
git status                          # Check working directory status
git add .                          # Stage changes
git commit -m "feat: description"  # Commit with conventional format
git push                           # Push to remote

# Development tools (when applicable)
npm install                        # Install dependencies
npm run dev                        # Start development server
npm run build                      # Build for production
npm run test                       # Run tests
npm run lint                       # Run linting
```

## Project Architecture

### Core Structure

```
dev-agency/
├── .taskmaster/              # Task Master AI configuration
│   ├── tasks/               # Task definitions and tracking
│   ├── docs/               # PRDs and documentation
│   └── config.json         # AI model configuration
├── .github/
│   └── instructions/       # Development workflow rules
├── .env                    # Environment variables
└── CLAUDE.md              # This file
```

### Development Workflow Integration

**Task-Driven Development**: This project uses Task Master AI to manage development workflows:

- Tasks are generated from Product Requirements Documents (PRDs)
- Complex tasks are broken down into implementable subtasks
- AI research capabilities provide up-to-date technical guidance
- Progress is tracked and logged systematically

**Tagged Task Management**: Tasks can be organized by context (features, branches, experiments):

- `master` - Main development tasks
- `feature-*` - Feature-specific task lists
- `experiment-*` - Experimental or research tasks

## Development Best Practices

### Workflow Process

1. **Start Each Session**: `task-master next` to identify work to do
2. **Understand Requirements**: `task-master show <id>` for detailed task info
3. **Research First**: Use `task-master research` for current best practices
4. **Plan Implementation**: `task-master update-subtask` to log detailed plan
5. **Implement Code**: Follow logged plan and project conventions
6. **Document Progress**: `task-master update-subtask` to log findings
7. **Complete Task**: `task-master set-status --id=<id> --status=done`

### Code Quality Standards

- Follow conventional commit messages (`feat:`, `fix:`, `docs:`, etc.)
- Use AI research for current best practices before implementation
- Log implementation decisions and discoveries in task details
- Maintain clean, readable code with appropriate comments
- Write tests for new functionality when applicable

### AI Research Integration

The `task-master research` command provides access to current information beyond AI training data:

- Research latest library versions and best practices
- Find implementation examples for new technologies
- Validate approaches against current industry standards
- Get security and performance recommendations

### File Organization

- Keep project structure clean and logical
- Use descriptive file and directory names
- Follow established patterns for similar functionality
- Document architectural decisions in task details

## Development Principles

- I always try and use JavaScript with a functional approach, when it makes sense.

## MCP Integration

This project includes MCP (Model Context Protocol) integration for enhanced Claude Code functionality:

- Task Master tools available directly in Claude Code
- Seamless task management without command line switching
- Integrated research capabilities
- Automatic project context awareness

## Configuration Files

### Environment Variables

API keys for AI services are configured in `.env`:

- `ANTHROPIC_API_KEY` - For Claude models (recommended)
- `PERPLEXITY_API_KEY` - For research features (highly recommended)
- Additional provider keys as needed

### Task Master Configuration

AI models and settings managed in `.taskmaster/config.json`:

- Use `task-master models --setup` for interactive configuration
- Main, research, and fallback model assignments
- Project-specific settings and preferences

## Development Rules Integration

This project includes structured development rules in `.github/instructions/`:

- **dev_workflow.md** - Task Master development workflow guidelines
- **taskmaster.md** - Complete Task Master command reference
- **vscode_rules.md** - VS Code rule structure guidelines
- **self_improve.md** - Guidelines for continuous rule improvement

These rules provide:

- Consistent development patterns
- AI agent guidance for complex workflows
- Quality standards and best practices
- Integration patterns for multi-context development

## Getting Started

### Initial Setup

1. Configure API keys in `.env` file
2. Run `task-master models --setup` to configure AI models
3. Review existing tasks with `task-master list`
4. Start development with `task-master next`

### For New Features

1. Create PRD document describing the feature
2. Parse with `task-master parse-prd <prd-file> --tag=feature-name`
3. Analyze complexity: `task-master analyze-complexity --tag=feature-name`
4. Expand tasks: `task-master expand --all --tag=feature-name --research`
5. Begin implementation workflow

### Project Context Research

Use the research command to understand project context:

```bash
task-master research "Current architecture and patterns" --tree --files
```

This provides AI-generated analysis of the project structure and existing patterns to inform development decisions.
# src/lib Audit, De-Mock, Feature Buildout — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. You MUST also follow test-driven-development, using-git-worktrees, writing-plans (for refining per-module plans), finishing-a-development-branch, and the parent design spec at docs/superpowers/specs/2026-06-05-lib-audit-buildout-tdd-design.md. Read those skill files (and their prompt templates) via the Read tool as your first actions.

**Goal:** Through isolated worktree + subagents + strict TDD, make every file in src/lib production-real (no mocks/stubs in prod), fully tested (new or expanded tests via TDD for all sources), clean (no duplicate .js), with test infra updated for real-code preference, producing a verified, reviewable result ready for merge/PR via finishing process.

**Architecture:** One coordinator (this plan owner) bootstraps git worktree if needed, writes/refines detailed bite-sized plans per workstream, dispatches fresh implementer subagents (Task tool, full text embedded), enforces two-stage reviews (spec then quality) in correct order with fix loops, parallelizes independent workstreams (security/auth, workflow, integrations/realtime, agents, cross-infra), runs verification gates, produces audit report, ends with finishing-a-development-branch. All per TDD (failing test first, real impls, minimal code).

**Tech Stack:** TypeScript/strict, Jest (real mongo-memory, narrow DI for AI/externals), Mongoose, OpenAI SDKs (real in prod paths), existing Retry/Rate/etc, git worktrees, Node/Next tooling.

---

## Overall Setup Tasks (Coordinator Owns, Do First)

### Task 0: Environment & Isolation Bootstrap (Coordinator)

**Files:**
- Modify: `.gitignore` (confirm worktrees entry)
- (git already inited + baseline committed in parent coordination)
- Create: `.worktrees/feat-lib-audit-tdd-2026-06-05` (via git worktree add -b ...)

- [ ] **Step 0.1: Read all required superpowers skills for exact process**
  Use Read tool (multiple in parallel ok):
  - C:\Users\weezyone\.cursor\plugins\cache\cursor-public\superpowers\b7a8f76985f1e93e75dd2f2a3b424dc731bd9d37\skills\using-git-worktrees\SKILL.md
  - C:\Users\weezyone\.cursor\plugins\cache\cursor-public\superpowers\b7a8f76985f1e93e75dd2f2a3b424dc731bd9d37\skills\subagent-driven-development\SKILL.md
  - C:\Users\weezyone\.cursor\plugins\cache\cursor-public\superpowers\b7a8f76985f1e93e75dd2f2a3b424dc731bd9d37\skills\subagent-driven-development\implementer-prompt.md
  - C:\Users\weezyone\.cursor\plugins\cache\cursor-public\superpowers\b7a8f76985f1e93e75dd2f2a3b424dc731bd9d37\skills\subagent-driven-development\spec-reviewer-prompt.md
  - C:\Users\weezyone\.cursor\plugins\cache\cursor-public\superpowers\b7a8f76985f1e93e75dd2f2a3b424dc731bd9d37\skills\subagent-driven-development\code-quality-reviewer-prompt.md
  - C:\Users\weezyone\.cursor\plugins\cache\cursor-public\superpowers\b7a8f76985f1e93e75dd2f2a3b424dc731bd9d37\skills\test-driven-development\SKILL.md
  - C:\Users\weezyone\.cursor\plugins\cache\cursor-public\superpowers\b7a8f76985f1e93e75dd2f2a3b424dc731bd9d37\skills\writing-plans\SKILL.md
  - C:\Users\weezyone\.cursor\plugins\cache\cursor-public\superpowers\b7a8f76985f1e93e75dd2f2a3b424dc731bd9d37\skills\finishing-a-development-branch\SKILL.md
  - C:\Users\weezyone\.cursor\plugins\cache\cursor-public\superpowers\b7a8f76985f1e93e75dd2f2a3b424dc731bd9d37\skills\requesting-code-review\code-reviewer.md
  (Also re-read the design spec and this plan after.)

- [ ] **Step 0.2: Verify .gitignore has worktrees entries (project-local)**
  ```bash
  git check-ignore -q .worktrees || echo "missing .worktrees in ignore"
  ```
  If missing, append and commit:
  ```bash
  echo -e "\n# Worktrees (superpowers)\n.worktrees/\nworktrees/\n" >> .gitignore
  git add .gitignore
  git commit -m "chore: ensure worktrees ignored for isolation"
  ```

- [ ] **Step 0.3: Create isolated worktree + baseline verification (follow using-git-worktrees exactly)**
  ```bash
  mkdir -p .worktrees
  git worktree add .worktrees/feat-lib-audit-tdd-2026-06-05 -b feat/lib-audit-tdd-2026-06-05
  cd .worktrees/feat-lib-audit-tdd-2026-06-05
  # Auto-detect setup
  npm install
  # Baseline tests (must be clean before any work)
  npm test -- --watchAll=false --coverage=false 2>&1 | tail -20
  npm run type-check 2>&1 | tail -5
  ```
  Report: "Worktree ready at ... Tests passing (X, 0 failures). Typecheck clean. Ready for Task 1."

- [ ] **Step 0.4: Quick duplicate .js scan + plan removal (if not part of later task)**
  Use Glob or Shell to list src/lib/**/*.js that have .ts twin. If 16 as explored, schedule deletion in a dedicated small task after first green workstream (or as Task 1 infra if safe).

- [ ] **Step 0.5: Write/refine per-workstream detailed plans**
  For each major area below, either extend this file with full bite-sized TDD tasks (exact failing test code, exact run cmd, exact minimal impl snippet, commit cmd) or write sibling plan files under docs/superpowers/plans/ named for the area. Embed full text when dispatching — never make subagent read plan file.

- [ ] **Step 0.6: Initial full audit report skeleton**
  Create docs/lib-audit-report.md with sections per workstream, "before" counts (grep for mock/for now etc), test file counts, to be updated at end of each workstream.

**After setup complete and baseline green: proceed to workstreams in this order — Infra/Cleanup pilot, then Security+Auth+Data (highest stub density), then Workflow, then Integrations+Realtime, then Agents, then mop-up + final verification + finishing.**

---

## Workstream 1: Cross-Cutting Infra, Test Harness, Cleanup, Reporting (High Parallel Potential Internally)

**Goal of this workstream:** Make the test + dev environment support "real code" TDD; remove obvious debt (dupe js); give coordinator tools for tracking.

### Task 1.1: Remove blanket OpenAI mock from jest.setup.js; introduce narrow TestAIProvider

**Files:**
- Modify: `jest.setup.js` (remove the jest.mock('openai'...) global)
- Create: `src/lib/__tests__/utils/test-ai-provider.ts` (or src/lib/agents/test-utils/...)
- Modify: any early tests that relied on global (will be updated in their tasks)
- Test: `src/lib/__tests__/utils/test-ai-provider.test.ts`

- [ ] **Step 1.1.1: Write failing test for the new provider contract**
  ```ts
  // src/lib/__tests__/utils/test-ai-provider.test.ts
  import { TestAIProvider } from '@/lib/agents/test-utils/test-ai-provider';
  test('TestAIProvider returns deterministic structured response for known prompt patterns', async () => {
    const p = new TestAIProvider();
    const res = await p.complete({ messages: [{ role: 'user', content: 'design a button' }] });
    expect(res.choices[0].message.content).toMatch(/wireframe|mockup|design/i);
    // more patterns...
  });
  ```
  Run: `npm test src/lib/__tests__/utils/test-ai-provider.test.ts --watchAll=false`
  Expected: FAIL (module not found or method not implemented).

- [ ] **Step 1.1.2: Minimal impl to pass**
  Implement the class with a map of prompt keywords -> canned but varied realistic responses. Export interface AIProvider { complete(...): Promise<...> } if not existing.

- [ ] **Step 1.1.3: Run test to green, commit**
  ```bash
  git add ... && git commit -m "test: add TestAIProvider with deterministic patterns for real-code agent tests"
  ```

- [ ] **Step 1.1.4: Update jest.setup.js (remove global, export helper to reset per test if needed)**
  Write the edit as part of a follow-up TDD test or directly since infra.

- [ ] **Step 1.1.5: Self-review + dispatch spec reviewer (embed this task text) + code quality after ✅**

(Continue similarly for other sub-tasks: update existing agent tests that break to use the new provider explicitly; add helper to easily swap in real OpenAI for integration tests when key present.)

### Task 1.2: Delete duplicate .js files (after verification no imports target them)

**Files:**
- Delete: src/lib/agents/*.js (the 16 listed in exploration), and any other

- [ ] Write a small test or script that asserts "no .js source is imported in the tree" or use grep.
- [ ] Run delete via git rm or shell, commit "chore: remove stale .js duplicates; .ts is source of truth".
- [ ] Reviews.

### Task 1.3: Add/expand coverage harness + final report generator script
(Details: a node script that greps for forbidden strings in non-test lib files, counts test files per source, runs coverage on lib only, appends to audit report. TDD the script itself.)

(Additional tasks for baseline re-runs, .worktree verification, etc.)

---

## Workstream 2: Security + Auth + Data Foundations (Pilot — Do This First for Process Validation)

**Rationale:** Highest concentration of explicit "Mock implementation" comments. Foundational for trust (zero trust, gdpr, audit, mfa, tenant isolation). Once real + tested, gives confidence for later layers.

**Key files (from grep + reads):**
- src/lib/security/zeroTrust.ts (getLocationInfo, analyzeRequestPatterns, calculate..., isKnown..., getCountryFromIP — all have mock comments + neutral returns)
- src/lib/security/gdpr.ts (multiple "for now")
- src/lib/security/auditLogger.ts, auditStreamer.ts, auditAlerts.ts, apiSecurity.ts, rateLimiter.ts, mfa.ts
- src/lib/auth/* (all 10 files)
- src/lib/middleware/*
- src/lib/database/*
- src/lib/encryption/*
- src/lib/filesystem/FileSystemManager.ts
- src/lib/models/* (ensure real, add missing tests)
- Related services/models that consume them.

**For each stubbed function:**
- Task N: "Implement real <behavior> + TDD test"
  - RED: test that calls the method with real inputs, asserts meaningful output (not always 0 / 'US' / false) or side effect (real DB write, real log entry).
  - Verify fails for right reason.
  - GREEN: minimal real code (e.g. fetch to https://ip-api.com/json/${ip}?fields=... with timeout, parse, map to shape; store known locations in a model or in-memory for test; combine signals with weights; etc. Use existing patterns like sanitizeForLogging).
  - For things requiring keys or external state: implement + document the provider interface, default real, test with fake provider or memory server.
  - Commit, self review, spec review (must match "remove all mock comments + do real work or explicit documented fallback"), code quality (real test, no magic numbers, error handling, etc.).

**Example concrete for zeroTrust getLocationInfo:**
- Test: calls with a known test IP, expects object with country, isVPN etc; for test IP use a provider that returns fixed but "real shaped" data or actual http call in a controlled test (node can fetch).
- Impl: try { const r = await fetch(`http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,country,city,lat,lon,proxy`); ... } catch { audit + return neutral + confidence low }
- Must delete the comment "Mock implementation - in production, use IP geolocation service"
- Similar for others: implement analyzeRequestPatterns using real recent AuditLog/TenantEvent queries (real mongo in test via memory server).

**Auth/Middleware/DB/Encryption:** Audit for any "for now", ensure tenant isolation is enforced in queries (real RLS or app-level), MFA real TOTP verify, etc. Add tests for every exported function if missing.

**End of workstream gate:** Full `npm test --testPathPatterns=security|auth|middleware|database|encryption` green, typecheck, spec+quality reviews done for all its tasks, update audit report with "Security: real, X new tests, 0 mock comments left", then coordinator can parallel launch next workstreams.

---

## Workstream 3: Workflow, TaskQueue, Orchestration, Templates

Similar structure: identify every "simplified", "for now", "mark as failed" placeholder.

For each:
- TDD a real implementation of the workflow step/automation/orchestration logic.
- Use real agent dispatch (via the AgentFactory etc — will be real by the time we get here or coordinated).
- Real file ops via FileSystemManager (real).
- Progress, deliverables, state transitions persisted to real models.
- Tests: use memory mongo + test AI provider + real (or test-double) sub-agents.

Add tests for WorkflowMethodologies, Engine automation paths, etc.

---

## Workstream 4: Integrations (All Providers + Framework), Realtime, Notifications

- For each provider (VersionControlIntegration etc): implement the interface methods with real API calls (use node-fetch or SDKs if present; handle auth via config, errors via existing RetryManager).
- WebhookFramework/Validator: ensure real signature validation (not stub).
- IntegrationManager/Health/Sync: real health pings, real sync logic that reads/writes models.
- Realtime: websocket server (remove mock user in dev paths or gate it; use real auth in tests), socket/useSocket (real connection behavior testable), optimizedUpdates, eventSchemas (validate they are used).
- Notifications: real multi-channel send (in-app + email stub or real if transport exists; at minimum real queuing + delivery status on model, not just "mark sent").

TDD each adapter + the manager glue. For network in tests: either use real test endpoints or a narrow nock/http-mock per test (but still call the real provider class code).

---

## Workstream 5: Agents Layer (All Specialized Agents, Factory, Comms, Capabilities)

This is large — break into sub-tasks per agent or per capability.

- BaseAgent, AgentFactory, AgentCommunication, AgentCoordination, AgentInterfaces, ClientAgentManager: ensure real (no test-only methods in prod).
- Each concrete: ProjectManagerAgent (real planning, real task creation on models), DesignerAgent (designMockups produces real assets or calls real rendering; the SVG is already somewhat real — make designMockups etc do full work without shortcuts), QAAgent, ResearchAgent (real search or integrated tool calls), SocialMediaAgent (real post scheduling via the Social provider), FrontendDeveloperAgent, BackendDeveloperAgent.
- Capabilities (FileCapabilities): already has some tests — make sure prod uses real fs/security/audit, expand tests.
- For "AI" parts: route all through the injectable AIProvider (Test in tests, real in prod). Tests must cover the agent's *logic* (e.g. "PM breaks large project into ordered tasks with dependencies", "Designer chooses palette per brand", "QA generates test cases from requirements") by feeding varied realistic responses and asserting the derived artifacts are correct and stored.

No more tests that only assert "called with the mocked response string".

Add test files for any agent without (e.g. Designer, Research, Social, Frontend/Backend, Coordination, etc.).

---

## Workstream 6: Mop-up, Cross-Checks, Full Verification, Report, Finishing

- Grep whole src/lib (non-test) for remaining forbidden patterns; open tasks for any found.
- For any remaining untested source files (api/agencyos.ts, services/*, i18n.ts, etc.): TDD minimal + key behavior tests.
- Run full:
  ```bash
  npm run type-check
  npm test -- --coverage --collectCoverageFrom='src/lib/**' --watchAll=false --testPathIgnorePatterns=e2e
  npm run lint -- --format compact | grep -E 'src/lib' | head -20 || echo "no lib lint issues"
  ```
- Update + finalize docs/lib-audit-report.md (before/after metrics, per-file table, remaining risks, how to run real externals).
- Coordinator self + final code reviewer dispatch for the entire diff (BASE_SHA of worktree branch start to HEAD).
- Then: use finishing-a-development-branch (verify tests on the branch, determine base (main), present the 4 options to the (human) user).

---

## General Rules for All Tasks (Embed in Every Implementer Dispatch)
- Follow TDD exactly (red-verify-green-verify-refactor; watch the specific test fail for the right reason).
- Real code only in prod; narrow explicit test doubles only when external/uncontrollable.
- Small focused files; one responsibility.
- Update the living audit report as you go.
- Conventional commit per task.
- Self-review before reporting.
- Ask (NEEDS_CONTEXT) instead of guessing.
- After your commit, the dispatcher will launch reviewers — do not consider done until both ✅ and you have addressed any re-reviews.

## How to Start (For the Launched Coordinator Subagent)
1. Read the skills + design + this plan (use Read tool calls first).
2. cd to the project root if needed.
3. Perform Task 0 (worktree etc). Report ready.
4. Execute Task 1.1 etc in sequence or parallel where safe.
5. For each implementer dispatch, use the exact Task tool format with full task text + context + "Work from: .worktrees/feat-...".
6. Use status notifications; when blocked or needs human (e.g. final finishing choice), surface clearly.
7. At very end, after finishing options presented, your work is complete.

This plan + the design + the skills give you everything needed to autonomously deliver the user's request.

Good luck — ship real, tested, mock-free lib code.

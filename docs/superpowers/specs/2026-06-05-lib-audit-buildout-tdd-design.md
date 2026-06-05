# src/lib Audit, De-Mock, Feature Buildout, Full TDD + Subagents Design

**Date:** 2026-06-05  
**Status:** Design written; user granted "do what you think is best, I trust your judgement" — proceeding per process to plan + execution delegation.  
**Related:** Follows PRODUCT.md (AgencyOS: show the work, speed is product, engineering-forward), DESIGN.md (dark canvas, Indicator Pink #FF1493, Sora+DM Mono, 8px rounded, flat+real shadows), CLAUDE.md (task-driven, but user specified subagents + TDD), superpowers skills (brainstorming, test-driven-development, subagent-driven-development, using-git-worktrees, writing-plans, finishing-a-development-branch, etc.).

## Goal (One Sentence)
Audit every file under `src/lib/`, eliminate all mocks/stubs/"for now"/placeholders in production code, implement real, complete, working features for every intended behavior (especially security, workflow, integrations, agents, realtime), add or expand tests for 100% of files using strict TDD (failing test first, watch it fail correctly, minimal green, refactor), clean technical debt (duplicate .js sources), refactor test infrastructure to prefer real code, and produce a fully tested, production-ready lib using subagents for the implementation work (fresh subagent per task + two-stage reviews).

## Success Criteria (Measurable)
- Zero "mock implementation", "Mock implementation", "for now" (when bypassing), "simplified for now", "placeholder" (that short-circuits), "TODO" without linked issue, dummy/hardcoded neutral returns, or silent fake data in any `src/lib/**` file that is not a test.
- Every non-test `.ts`/`.tsx` source file in `src/lib/` has at least one dedicated test file (new or expanded) that was written via TDD loops.
- `npm test` (full) + `npm run type-check` clean on the final state; coverage report shows significant increase on lib (baseline + new behavior).
- Duplicate 16 `.js`/`.ts` pairs in agents/ removed (keep authoritative .ts sources; ensure no import of .js variants).
- Global blanket `openai` mock removed from `jest.setup.js`; tests that exercise AI paths use narrow, explicit, configurable test doubles or real calls (with test keys) so that "real code" is exercised per TDD skill.
- A generated `docs/lib-audit-report.md` (or similar) summarizing per-file/module: original issues found, real impl added, tests added/passing, any trade-offs (e.g. external API fallbacks).
- All work performed in an isolated git worktree (`.worktrees/feat-lib-audit-tdd-2026-06-05` or similar), with per-task conventional commits, two-stage reviews (spec compliance then code quality), following superpowers subagent-driven-development exactly.
- Finishing-a-development-branch process used at end (verify tests, present merge/PR/keep/discard options).
- Cross-cutting: respects AgencyOS brand (no "AI slop", engineering-native, fast paths, show work not summarize).
- No new heavy deps unless unavoidable and justified (prefer existing: mongodb-memory-server for real DB in tests, existing RetryManager, etc.).

## Scope and Decomposition (Why Not One Giant Blob)
Exploration found:
- 109 non-test source files in src/lib (agents/*, workflow/*, security/*, integrations/*, auth/*, models/*, database/*, encryption/*, filesystem/*, middleware/*, notifications/*, realtime (websocket/socket)/*, services/*, templates/*, taskQueue/*, api/*, etc.).
- 15 existing test files (heavy mocking, focused on a few agents + workflow + socket).
- 16 duplicate .js + .ts pairs (agents/ — stale JS alongside TS sources).
- Explicit stubs/mocks in prod: security/zeroTrust.ts (multiple geo/behavior "Mock implementation"), gdpr.ts ("for now"), auditLogger.ts, notifications/NotificationService.ts, workflow/* ("simplified for now", "mark as failed", placeholders), integrations/* (hardcoded providers, "for now" factories), websocket/server.ts (mock user), middleware/tenantIsolation.ts (placeholder), socket/socketServer.ts (TODO), etc.
- Test infra: blanket mocks in jest.setup.js + per-test for openai/@openai/agents, models, fs, bcrypt, socket.io, next-auth — violates "real code" preference.

This is **too large** for a single indivisible spec/plan without losing rigor (per brainstorming skill guidance). 

**Chosen decomposition (my best judgement given trust):**
- **Cross-cutting / Infra workstream** (prereq for everything else): git bootstrap (done), .worktrees ignore + setup, duplicate .js deletion, jest.setup.js de-global-mock + introduce injectable TestProvider pattern, baseline full test run + coverage harness, final audit report generator + full verification.
- **Security + Auth + Data layer** (highest mock density + foundational trust): zeroTrust (real geo via pluggable low/no-key provider e.g. ip-api or deterministic + config, real behavior analysis stubs replaced with measurable heuristics or pluggable, full policy engine), gdpr (real data export/delete flows using models + audit), audit (logger/streamer/alerts — real persistence + streaming), rateLimiter, mfa, apiSecurity; auth (all: middleware, roles, permissions, require-auth, authOptions, context/provider), middleware (tenantIsolation, rateLimiting), database (tenantUtils, rowLevelSecurity, isolatedQuery), encryption (all), filesystem, models (ensure they are real Mongoose/etc with validations), services that touch them.
- **Workflow + Orchestration + Tasking** (core "show the work" value): workflow/ (types, WorkflowOrchestrator, WorkflowMethodologies, WorkflowEngine, WorkflowAutomation), taskQueue/ (TaskExecutionEngine, TaskResultService), related in agents (WorkflowOrchestrator.ts etc), templates/ProjectTemplates.
- **Integrations + Realtime + Notifications** (external "real" connectors + visibility): integrations/ (Base, Manager, Repository, Health, SyncScheduler, EventProcessor, Webhook*, Retry*, Rate*, all providers: VersionControl, SocialMedia, ProjectManagement, Design, Deployment, Communication, CloudServices, handlers), realtime (websocket/*, socket/*), notifications/NotificationService (real delivery, not "mark in-app only").
- **Agents Layer** (the 8+ specialized agents + factory + comms + coordination + capabilities): all agents/* (Base, Factory, Designer, ProjectManager, QAAgent, Research, SocialMedia, Frontend/BackendDeveloper, ClientAgentManager, AgentCommunication, AgentCoordination, AgentInterfaces, capabilities/FileCapabilities), plus any re-exports or old copies. Focus: make every agent method do real work (or call real sub-services), remove test-only fakes from prod, ensure tests exercise real decision flows (with controlled but varied "AI" responses via DI, not one global "Mocked AI response").
- **Other / Glue** (api/agencyos, services/* not covered above, i18n, etc.): mop-up after core areas; ensure no orphans.

**Parallelism:** Clearly independent top-level workstreams (different directories, minimal shared mutable state, own models/services). Per multitask guidance, we will use multiple sibling background subagents (launched by a coordinator or in parallel from parent) for the domain groups after infra is ready. Coordinator ensures ordering where needed (e.g. models before consumers), cross-cutting consistency, and final synthesis.

**Pilot strategy (risk reduction):** Coordinator starts with Security+Auth+Data (or Infra first), completes full subagent-driven + TDD + reviews cycle for it, produces early green signal + lessons, *then* fans out to other workstreams. This matches "fast iteration" and "early value" from skills.

**Out of scope for this cycle (YAGNI / separate if needed):** Full e2e Playwright for UI surfaces, production deployment of the agency, actual paid social/deploy API keys (implement adapters + docs + test fakes), redesign of UI (this is lib/engine), changes outside src/lib (unless glue requires), task-master PRD expansion (user asked for subagents/TDD specifically).

## Architecture / Approach
- **Isolation:** REQUIRED use of superpowers:using-git-worktrees (project-local .worktrees/ preferred; verify ignored in .gitignore — we appended during setup). All changes happen in the worktree on a feature branch `feat/lib-audit-no-mocks-tdd`. Baseline tests verified before first task.
- **Process per task (non-negotiable):** 
  1. Detailed plan (from writing-plans or dynamic per-module plans written by coordinator).
  2. For each bite-sized step: Dispatch fresh implementer subagent (via Task tool, full task text + context provided in prompt, no "read the plan file" — embed text).
  3. Implementer follows TDD strictly (test-driven-development skill): write one minimal failing test, run to verify fails correctly (expected message, because feature missing), write minimal code, run to green, refactor only while green. Use real code (real classes, real in-memory mongo, real encryption, real method calls). Mocks only if unavoidable (document why).
  4. Implementer self-reviews (per implementer-prompt template), commits (conventional: feat/fix/test/refactor/etc), reports status (DONE / DONE_WITH_CONCERNS / BLOCKED / NEEDS_CONTEXT).
  5. If DONE/DONE_WITH_CONCERNS: Dispatch spec-reviewer subagent (embed requirements + claim; it *reads the actual code*, does not trust report; must be ✅ before code-quality).
  6. Then code-quality reviewer (uses requesting-code-review template + git diff SHAs from before/after task; checks plan match + extra quality + TDD discipline + "real code" in tests).
  7. If issues: implementer (same subagent) fixes in re-dispatch loop until both reviews ✅. No skipping reviews or order.
  8. Mark task complete only after.
- **Subagent model selection (per skill):** Fast/cheap for mechanical isolated file tasks; standard for integration; most capable for architecture/review/coordination.
- **TDD specifics for this project:** 
  - "Watch it fail" = run the exact jest command and see the expected failure.
  - For AI-dependent: introduce a thin `AIProvider` interface (or use existing patterns); in tests use a `DeterministicTestProvider` that returns structured responses based on prompt keywords (no more single "Mocked AI response" string that hides all logic). Prod uses real @openai/agents + openai with key from env.
  - For external geo/social/etc: define `GeoProvider`, `SocialPoster` interfaces; default real HTTP impl (using fetch or existing libs; handle errors, rate limits via RetryManager); tests use in-memory or http-mocking lib if needed, but exercise the calling code + policy.
  - Mongo: already using mongodb-memory-server in some tests — expand to all DB-touching tests for "real" models/queries.
  - No new global mocks.
- **Real features where stubs existed (examples, not exhaustive; full list discovered dynamically):**
  - zeroTrust: `getLocationInfo` → real lookup (ip-api.co free tier or equiv, with timeout + fallback to neutral + audit log of uncertainty); `analyzeRequestPatterns`, `calculateLocationDistance`, `isKnownLocation` → implement basic heuristics or store/retrieve from a TenantEvent/AuditLog model (real persistence); scoring combines real signals.
  - gdpr/audit/notifications: full flows that read/write real models, produce downloadable artifacts (JSON/CSV via existing xlsx? or simple), mark real processing state, emit real audit events.
  - WorkflowEngine/Automation/Orchestrator: remove "simplified", implement the actual state machine, task breakdown, agent dispatch, progress reporting, template application with real file outputs.
  - Integrations: each provider gets real API client code (or SDK if available), webhook validation (already has some), health checks that ping, sync that does diff + apply using real models. Use existing Retry/RateLimiter.
  - Agents: every specialized agent (PM planning real tasks with real timelines, Designer producing real SVG/assets or calling real design tools if integrated, etc.) executes its full contract; coordination passes real messages.
- **File hygiene:** Delete the 16 .js duplicates after confirming .ts is complete and no other code imports the .js directly (use Grep). Update any package "main" or build if needed (but src, so TS is source of truth).
- **Testing all files:** For files with no tests (most), the first TDD task for that file/module is "add minimal test file exercising the public surface + one core behavior". Subsequent tasks fill features with more tests.
- **Reporting:** Coordinator produces/updates a living audit doc + final summary. Include before/after grep counts for "mock", "for now", test counts, coverage deltas.
- **Quality gates (beyond reviews):** Type-check, lint, full test run after each major workstream and at end. No "close enough".
- **YAGNI / restraint:** Only build what the module's existing public API + documented purpose + AgencyOS product needs. Do not add unrelated features. If a "feature" was never wired (dead code), note it but don't expand unless tests require for coverage of called paths. Improve code you touch (e.g. extract constants from magic numbers found in "for now" code) as a good developer would, but stay in scope.

## Tech Stack / Constraints (Known from Exploration)
- TS + strict, Next.js 15 (but lib is shared), Jest 30 + ts-jest + @testing-library + mongodb-memory-server, Mongoose/Mongo, OpenAI Agent SDK + openai package, Socket.io, bcrypt, otplib/qrcode for MFA, etc.
- Existing patterns: models are Mongoose, many services singletons, DI is light (we will introduce narrow for testability of AI/external without global mocks).
- No changes to app/ UI unless forced by lib API change (unlikely).
- Env: tests already set test keys; for real external in some tests we may add optional.
- Follow existing: use @/ aliases, functional lean where makes sense (per CLAUDE "I always try and use JavaScript with a functional approach, when it makes sense"), conventional commits.

## Risks & Mitigations
- **External APIs cost/rate/keys:** Mitigate by interfaces + graceful degradation + only real calls in integration tests or with test accounts. Document required env vars.
- **"Real" geoIP accuracy:** Use free tier + note uncertainty in score; allow override provider. Never lie about location.
- **Test flakiness with real mongo/AI:** Use memory server, short timeouts, deterministic providers, retry in test helpers if needed.
- **Scope explosion:** Strict per-task spec reviews + YAGNI + pilot + coordinator oversight. If a module's "all features" is ambiguous, escalate via NEEDS_CONTEXT or add clarifying task.
- **Git not present initially:** Handled in setup (we did git init + baseline commit in coordination).
- **Time:** Parallel workstreams + bite-sized TDD tasks + subagents = faster than one agent doing sequentially. Background execution keeps foreground responsive.
- **Over-mocking temptation in agents:** TDD skill + code-quality reviewer explicitly checks "tests use real code (mocks only if unavoidable)" + "Did I follow TDD".

## Open Questions Handled by Judgement (No More Clarification Needed)
- Scope: decomposed + parallel where independent.
- "Nothing mocked": prod first-class real; tests real-preferring with narrow explicit doubles.
- "All features": every declared behavior in signatures/docs/purpose gets real body.
- "Test all files": new test files + TDD for existing gaps + expand.
- Subagents: full subagent-driven-development process (not ad-hoc).
- Git: bootstrapped.
- Order: infra/cross + pilot security first, then fan-out.

## Next (After This Design)
- Self-review of this spec (done below).
- User review gate: waived by "trust your judgement" + direct "do what you think is best"; we still write the doc for traceability.
- Invoke writing-plans: a high-level plan + per-workstream plans will be written (or dynamically by coordinator subagent). See docs/superpowers/plans/2026-06-05-lib-audit-....md (or generated).
- Setup worktree (per using-git-worktrees skill) in the execution phase.
- Dispatch via Task tool: coordinator subagent (and/or sibling specialists) that read skills, follow process exactly, use TDD, report via summaries.
- At end: finishing-a-development-branch.

## Spec Self-Review (Quick Inline Check)
- Placeholder scan: No "TBD", "TODO implement later", vague "add appropriate". All sections have concrete decisions, examples, criteria. (Fixed during writing: replaced hand-wavy with specific providers, processes, report artifacts.)
- Internal consistency: Architecture matches TDD+subagent requirements; decomposition aligns with "clearly independent" for parallelism; success criteria map to "no mocks + real features + tests for all".
- Scope check: Focused on src/lib only (as asked); decomposed to be actionable; one cycle can complete a workstream end-to-end.
- Ambiguity: "Real" defined with examples + fallback rules; "unavoidable mocks" must be documented; test infra change scoped.
- No contradictions with PRODUCT/DESIGN (e.g. no decorative fluff; focus on showing work via real agent outputs, fast paths via real (non-mocked) execution).

This design is ready for plan + execution delegation.

---

**Files expected to change (high level, discovered via exploration + will be refined in plans):**
- .gitignore (worktrees — already appended)
- jest.setup.js (de-blanket)
- All the stub files listed (zeroTrust.ts, gdpr.ts, ... + new real helpers/providers)
- New/expanded: src/lib/**/__tests__/*.test.ts (or colocated)
- New: docs/lib-audit-report.md (final)
- Possibly thin interfaces in integrations/providers or agents for testability (e.g. AIProvider)
- Deletion: the 16 *.js duplicates
- Possibly small updates to tsconfig/jest.config if paths change (avoid if possible)

All per-task changes will be listed exactly in the plan(s).

## How Execution Will Use Subagents (Summary for Coordinator)
See superpowers/subagent-driven-development + the prompt templates in its dir + implementer/spec/code-quality + writing-plans + using-git-worktrees + finishing + test-driven-development.

The coordinator subagent (launched below) will:
- Read the skill files via Read tool at start.
- Ensure worktree (use .worktrees/feat-lib-audit-tdd... ; verify ignore; auto npm install if needed; baseline npm test).
- Write/refine detailed plans (bite-sized, with exact test code snippets, exact run commands like `npm test path/to/test.test.ts -t "name" --watchAll=false`, exact commit messages).
- Dispatch implementers (provide FULL task text in the Task prompt arg).
- Handle status, re-dispatch for fixes, dispatch reviewers in correct order.
- For independent areas, launch parallel sibling Tasks (e.g. one subagent for security group, one for workflow).
- Aggregate, run full verification, produce report, then finishing-a-development-branch (present options to user later).
- Never commit on main (stay in worktree branch).
- Use only allowed tools; frequent small commits.

This fulfills the user's request exactly while following every mandatory skill and project rule.

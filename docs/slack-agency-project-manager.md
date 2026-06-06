# Slack Agency Project Manager

The Slack agency project manager now has two entry paths:

- Mastra Slack channel: `POST /api/agents/agency-project-manager/channels/slack/webhook`
- Next.js fallback: `POST /api/slack/agency`

It accepts Slack app mentions or subscribed thread messages, turns the request into delegated agency tasks, creates any missing teammate records in the plan, assigns each task the tools it needs, and syncs the plan to Slack, Linear, and GitHub. The project manager does not implement the work itself. It delegates, monitors turn-ins, requires TDD verification, sends failed work back to the responsible teammate, and escalates when it cannot safely finish.

The Mastra runtime is defined in `src/mastra/index.ts`. It registers:

- `agency-project-manager` as the Slack-facing supervisor.
- Backend, frontend, designer, QA, research, and social subagents.
- MongoDB-backed Mastra storage and `Memory` with observational memory enabled.
- A local workspace with skill discovery roots and a local command sandbox.
- Agency tools for intake, workspace creation, skill installation, observation logging, and turn-in review.

## Environment

Set these in `.env.local` or the production environment:

```bash
AGENCY_MASTRA_MODEL=openai/gpt-5-mini
AGENCY_WORKSPACE_ROOT=.agency-workspaces
AGENCY_SKILL_ROOTS=C:\Users\weezyone\.agents\skills;C:\Users\weezyone\.codex\skills
MASTRA_MONGODB_URI=
MASTRA_MONGODB_DB=dev_agency_mastra
SLACK_SIGNING_SECRET=
SLACK_BOT_TOKEN=
SLACK_APP_TOKEN=
LINEAR_API_KEY=
LINEAR_TEAM_ID=
GITHUB_TOKEN=
GITHUB_REPOSITORY=owner/repo
AGENCY_TURN_IN_SECRET=
```

If Linear or GitHub credentials are missing, the manager still delegates and records skipped sync attempts so Slack can surface what needs configuration.

If `MASTRA_MONGODB_URI` is omitted, the runtime falls back to `MONGODB_URI`. MongoDB stores Mastra conversations, observational memory, agency observations, workspace records, installed skill records, and active agency plans.

## Slack App Setup

Configure the Slack app Events request URL to the Mastra channel endpoint:

```text
https://your-domain.example/api/agents/agency-project-manager/channels/slack/webhook
```

The existing Next fallback remains available at:

```text
https://your-domain.example/api/slack/agency
```

Subscribe to `app_mention` for direct requests. Message events can also be used for subscribed thread follow-ups.

Required bot scopes:

```text
app_mentions:read
chat:write
channels:history
groups:history
```

## Local Runtime

Run the Mastra agent server:

```bash
npm run mastra:dev
```

Run the React Router v7 RSC console:

```bash
npm run agency:dev
```

Build the console with:

```bash
npm run agency:build
```

## Verification Flow

Every delegated task includes this default quality gate:

```bash
npm run lint
npm run type-check
npm test
```

When a teammate turns work in, the project manager reviews the verification results. Passing work is accepted and synced. Failing work is returned for fixes and synced back to Slack, Linear, and GitHub.

Subagents can turn work in through:

```text
POST /api/agency/turn-in
Authorization: Bearer $AGENCY_TURN_IN_SECRET
```

Payload:

```json
{
  "requestId": "slack-event-id",
  "taskId": "task-id",
  "teammateId": "teammate-id",
  "summary": "Implemented with tests",
  "verification": [
    { "command": "npm test", "passed": true, "output": "All tests passed" }
  ]
}
```

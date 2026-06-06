import {
  buildAgencyRuntimeConfig,
  getAgencyRuntimeMissingEnv,
  type AgencyRuntimeEnv,
} from '../config';

describe('agency runtime config', () => {
  it('builds Mastra, MongoDB, Slack, integration, workspace, and skills config from env', () => {
    const env: AgencyRuntimeEnv = {
      AGENCY_MASTRA_MODEL: 'openai/gpt-5',
      AGENCY_SKILL_ROOTS: 'skills/core;C:\\Users\\weezyone\\.agents\\skills',
      AGENCY_WORKSPACE_ROOT: '.agency',
      GITHUB_REPOSITORY: 'owner/repo',
      GITHUB_TOKEN: 'github-token',
      LINEAR_API_KEY: 'linear-token',
      LINEAR_TEAM_ID: 'linear-team',
      MASTRA_MONGODB_DB: 'agency_test',
      MASTRA_MONGODB_URI: 'mongodb://localhost:27017',
      OPENAI_API_KEY: 'openai-token',
      SLACK_APP_TOKEN: 'xapp-token',
      SLACK_BOT_TOKEN: 'xoxb-token',
      SLACK_SIGNING_SECRET: 'slack-secret',
    };

    const config = buildAgencyRuntimeConfig(env);

    expect(config.mastra.model).toBe('openai/gpt-5');
    expect(config.mongo).toMatchObject({
      dbName: 'agency_test',
      storageId: 'agency-mastra-storage',
      uri: 'mongodb://localhost:27017',
    });
    expect(config.slack).toMatchObject({
      appToken: 'xapp-token',
      botToken: 'xoxb-token',
      mode: 'socket',
      signingSecret: 'slack-secret',
    });
    expect(config.workspace).toEqual({
      basePath: '.agency',
      skillRoots: ['skills/core', 'C:\\Users\\weezyone\\.agents\\skills'],
    });
    expect(getAgencyRuntimeMissingEnv(config)).toEqual([]);
  });

  it('defaults to webhook Slack mode and user skill roots when socket mode is not configured', () => {
    const config = buildAgencyRuntimeConfig({
      MONGODB_URI: 'mongodb://localhost:27017',
      OPENAI_API_KEY: 'openai-token',
      SLACK_BOT_TOKEN: 'xoxb-token',
      SLACK_SIGNING_SECRET: 'slack-secret',
      USERPROFILE: 'C:\\Users\\weezyone',
    });

    expect(config.slack.mode).toBe('webhook');
    expect(config.mongo.uri).toBe('mongodb://localhost:27017');
    expect(config.workspace.skillRoots).toEqual([
      'C:\\Users\\weezyone\\.agents\\skills',
      'C:\\Users\\weezyone\\.codex\\skills',
      'skills',
    ]);
    expect(getAgencyRuntimeMissingEnv(config)).toEqual([
      'LINEAR_API_KEY',
      'LINEAR_TEAM_ID',
      'GITHUB_TOKEN',
      'GITHUB_REPOSITORY',
    ]);
  });
});

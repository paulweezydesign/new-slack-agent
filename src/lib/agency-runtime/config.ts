export interface AgencyRuntimeEnv {
  AGENCY_MASTRA_MODEL?: string;
  AGENCY_SKILL_ROOTS?: string;
  AGENCY_WORKSPACE_ROOT?: string;
  GITHUB_REPOSITORY?: string;
  GITHUB_TOKEN?: string;
  LINEAR_API_KEY?: string;
  LINEAR_TEAM_ID?: string;
  MASTRA_MONGODB_DB?: string;
  MASTRA_MONGODB_URI?: string;
  MONGODB_URI?: string;
  OPENAI_API_KEY?: string;
  SLACK_APP_TOKEN?: string;
  SLACK_BOT_TOKEN?: string;
  SLACK_SIGNING_SECRET?: string;
  USERPROFILE?: string;
}

export interface AgencyRuntimeConfig {
  ai: {
    openaiApiKey?: string;
  };
  github: {
    repository?: string;
    token?: string;
  };
  linear: {
    apiKey?: string;
    teamId?: string;
  };
  mastra: {
    model: string;
  };
  mongo: {
    dbName: string;
    storageId: string;
    uri?: string;
  };
  slack: {
    appToken?: string;
    botToken?: string;
    mode: 'socket' | 'webhook';
    signingSecret?: string;
  };
  workspace: {
    basePath: string;
    skillRoots: string[];
  };
}

const splitList = (value?: string) =>
  value
    ?.split(/[;,]/)
    .map(item => item.trim())
    .filter(Boolean) ?? [];

const defaultSkillRoots = (env: AgencyRuntimeEnv) => {
  const home = env.USERPROFILE;
  return [
    ...(home ? [`${home}\\.agents\\skills`, `${home}\\.codex\\skills`] : []),
    'skills',
  ];
};

export const buildAgencyRuntimeConfig = (
  env: AgencyRuntimeEnv = process.env as AgencyRuntimeEnv
): AgencyRuntimeConfig => {
  const configuredSkillRoots = splitList(env.AGENCY_SKILL_ROOTS);

  return {
    ai: {
      openaiApiKey: env.OPENAI_API_KEY,
    },
    github: {
      repository: env.GITHUB_REPOSITORY,
      token: env.GITHUB_TOKEN,
    },
    linear: {
      apiKey: env.LINEAR_API_KEY,
      teamId: env.LINEAR_TEAM_ID,
    },
    mastra: {
      model: env.AGENCY_MASTRA_MODEL ?? 'openai/gpt-5-mini',
    },
    mongo: {
      dbName: env.MASTRA_MONGODB_DB ?? 'dev_agency_mastra',
      storageId: 'agency-mastra-storage',
      uri: env.MASTRA_MONGODB_URI ?? env.MONGODB_URI,
    },
    slack: {
      appToken: env.SLACK_APP_TOKEN,
      botToken: env.SLACK_BOT_TOKEN,
      mode: env.SLACK_APP_TOKEN ? 'socket' : 'webhook',
      signingSecret: env.SLACK_SIGNING_SECRET,
    },
    workspace: {
      basePath: env.AGENCY_WORKSPACE_ROOT ?? '.agency-workspaces',
      skillRoots: configuredSkillRoots.length > 0 ? configuredSkillRoots : defaultSkillRoots(env),
    },
  };
};

export const getAgencyRuntimeMissingEnv = (config: AgencyRuntimeConfig) =>
  [
    ['MONGODB_URI or MASTRA_MONGODB_URI', config.mongo.uri],
    ['OPENAI_API_KEY', config.ai.openaiApiKey],
    ['SLACK_BOT_TOKEN', config.slack.botToken],
    ['SLACK_SIGNING_SECRET', config.slack.signingSecret],
    ['LINEAR_API_KEY', config.linear.apiKey],
    ['LINEAR_TEAM_ID', config.linear.teamId],
    ['GITHUB_TOKEN', config.github.token],
    ['GITHUB_REPOSITORY', config.github.repository],
  ]
    .filter(([, value]) => !value)
    .map(([name]) => name);

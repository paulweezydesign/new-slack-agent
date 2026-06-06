import 'server-only';
import { buildAgencyRuntimeConfig, getAgencyRuntimeMissingEnv } from '@/lib/agency-runtime';

export const getAgencyConsoleSnapshot = () => {
  const config = buildAgencyRuntimeConfig();
  const missingEnv = getAgencyRuntimeMissingEnv(config);

  return {
    agents: [
      'agency-project-manager',
      'backend',
      'frontend',
      'designer',
      'qa',
      'research',
      'social',
    ],
    mastraWebhookPath: '/api/agents/agency-project-manager/channels/slack/webhook',
    nextFallbackWebhookPath: '/api/slack/agency',
    persistence: {
      dbName: config.mongo.dbName,
      hasMongoUri: Boolean(config.mongo.uri),
      storageId: config.mongo.storageId,
    },
    readiness: {
      missingEnv,
      status: missingEnv.length === 0 ? 'ready' : 'needs_configuration',
    },
    slackMode: config.slack.mode,
    workspace: {
      basePath: config.workspace.basePath,
      skillRoots: config.workspace.skillRoots,
    },
  };
};

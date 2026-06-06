import { MongoDBStore } from '@mastra/mongodb';
import { Memory } from '@mastra/memory';
import type { AgencyRuntimeConfig } from '@/lib/agency-runtime';

export const createAgencyMastraStorage = (config: AgencyRuntimeConfig) => {
  if (!config.mongo.uri) {
    throw new Error('MONGODB_URI or MASTRA_MONGODB_URI is required for Mastra storage.');
  }

  return new MongoDBStore({
    dbName: config.mongo.dbName,
    id: config.mongo.storageId,
    uri: config.mongo.uri,
  });
};

export const createAgencyMastraMemory = (storage: MongoDBStore, config: AgencyRuntimeConfig) =>
  new Memory({
    options: {
      lastMessages: 30,
      observationalMemory: {
        model: config.mastra.model,
        temporalMarkers: true,
      },
      generateTitle: true,
      workingMemory: {
        enabled: true,
        scope: 'resource',
        template:
          'Remember agency operating context, active Slack requests, created teammates, tools assigned, blockers, verification evidence, and user preferences.',
      },
    },
    storage,
  });

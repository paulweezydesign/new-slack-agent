import { buildAgencyRuntimeConfig, createLazyMongoAgencyRuntimeRepository } from '@/lib/agency-runtime';
import { createAgencyClients } from './clients';
import { createAgencyProjectManager, type AgencyProjectManager } from './manager';

type Env = Record<string, string | undefined>;

let defaultManager: AgencyProjectManager | undefined;

export const getDefaultAgencyProjectManager = (env: Env = process.env) => {
  if (!defaultManager) {
    const config = buildAgencyRuntimeConfig(env);
    defaultManager = createAgencyProjectManager({
      clients: createAgencyClients(env),
      planStore: config.mongo.uri ? createLazyMongoAgencyRuntimeRepository(config.mongo) : undefined,
    });
  }

  return defaultManager;
};

export const resetDefaultAgencyProjectManagerForTests = () => {
  defaultManager = undefined;
};

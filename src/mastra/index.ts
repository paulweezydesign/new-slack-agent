import { Mastra } from '@mastra/core';
import { buildAgencyRuntimeConfig, createLazyMongoAgencyRuntimeRepository } from '@/lib/agency-runtime';
import { createAgencyClients } from '@/lib/slack-agency';
import { createAgencyProjectManager } from '@/lib/slack-agency/manager';
import { createAgencyProjectManagerAgent } from './agents/project-manager-agent';
import { createAgencyMastraMemory, createAgencyMastraStorage } from './storage';
import { createAgencyTools } from './tools/agency-tools';
import { createAgencyWorkspace } from './workspace';

const config = buildAgencyRuntimeConfig();
const storage = createAgencyMastraStorage(config);
const memory = createAgencyMastraMemory(storage, config);
const repository = createLazyMongoAgencyRuntimeRepository(config.mongo);
const manager = createAgencyProjectManager({
  clients: createAgencyClients(process.env),
  planStore: repository,
});
const workspace = createAgencyWorkspace(config);
const tools = createAgencyTools({ config, manager, repository });
const { projectManagerAgent, specialists } = createAgencyProjectManagerAgent({
  config,
  memory,
  tools,
  workspace,
});

export const mastra = new Mastra({
  agents: {
    agencyProjectManager: projectManagerAgent,
    ...specialists,
  },
  storage,
});

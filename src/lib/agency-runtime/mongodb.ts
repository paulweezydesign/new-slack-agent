import { MongoClient, type MongoClientOptions } from 'mongodb';
import { createMongoAgencyRuntimeRepository, type MongoDatabaseLike } from './repository';
import type { AgencyRuntimeConfig } from './config';
import type { AgencyRuntimeRepository } from './types';

interface LazyMongoRepositoryOptions {
  mongoClientOptions?: MongoClientOptions;
  now?: () => Date;
}

interface MongoConnection {
  client: MongoClient;
  repository: AgencyRuntimeRepository;
}

const connectMongoRepository = async (
  config: AgencyRuntimeConfig['mongo'],
  options: LazyMongoRepositoryOptions
): Promise<MongoConnection> => {
  if (!config.uri) {
    throw new Error('MONGODB_URI or MASTRA_MONGODB_URI is required for agency runtime persistence.');
  }

  const client = new MongoClient(config.uri, options.mongoClientOptions);
  await client.connect();

  return {
    client,
    repository: createMongoAgencyRuntimeRepository(client.db(config.dbName) as unknown as MongoDatabaseLike, {
      now: options.now,
    }),
  };
};

export const createLazyMongoAgencyRuntimeRepository = (
  config: AgencyRuntimeConfig['mongo'],
  options: LazyMongoRepositoryOptions = {}
): AgencyRuntimeRepository => {
  let connectionPromise: Promise<MongoConnection> | undefined;

  const repository = async () => {
    connectionPromise ??= connectMongoRepository(config, options);
    return (await connectionPromise).repository;
  };

  return {
    getPlan: async requestId => (await repository()).getPlan(requestId),
    installSkill: async input => (await repository()).installSkill(input),
    listObservations: async filter => (await repository()).listObservations(filter),
    listWorkspaceSkills: async workspaceId => (await repository()).listWorkspaceSkills(workspaceId),
    recordObservation: async input => (await repository()).recordObservation(input),
    savePlan: async plan => (await repository()).savePlan(plan),
    upsertWorkspace: async input => (await repository()).upsertWorkspace(input),
  };
};

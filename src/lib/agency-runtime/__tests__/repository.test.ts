import { createMongoAgencyRuntimeRepository, type MongoDatabaseLike } from '../repository';
import type { AgencyPlan } from '@/lib/slack-agency/types';

type Query = Record<string, unknown>;
type Update = { $set?: Record<string, unknown> };

const matches = (document: Record<string, unknown>, query: Query) =>
  Object.entries(query).every(([key, value]) => document[key] === value);

const applySort = <TDocument extends Record<string, unknown>>(
  documents: TDocument[],
  sort: Record<string, 1 | -1>
) => {
  const [[key, direction]] = Object.entries(sort);

  return [...documents].sort((left, right) => {
    const leftValue = left[key];
    const rightValue = right[key];
    const leftTime = leftValue instanceof Date ? leftValue.getTime() : Number(leftValue);
    const rightTime = rightValue instanceof Date ? rightValue.getTime() : Number(rightValue);
    return (leftTime - rightTime) * direction;
  });
};

const createCollection = <TDocument extends Record<string, unknown>>() => {
  const documents = new Map<string, TDocument>();
  let sortState: Record<string, 1 | -1> | undefined;

  return {
    documents,
    find: (query: Query) => {
      const cursor = {
        limit: (limit: number) => ({
          toArray: async () => cursor.toArray().then(items => items.slice(0, limit)),
        }),
        sort: (sort: Record<string, 1 | -1>) => {
          sortState = sort;
          return cursor;
        },
        toArray: async () => {
          const matched = [...documents.values()].filter(document => matches(document, query));
          return sortState ? applySort(matched, sortState) : matched;
        },
      };
      return cursor;
    },
    findOne: async (query: Query) =>
      [...documents.values()].find(document => matches(document, query)) ?? null,
    insertOne: async (document: TDocument) => {
      documents.set(String(document._id), document);
      return { insertedId: document._id };
    },
    updateOne: async (query: Query, update: Update) => {
      const current =
        [...documents.values()].find(document => matches(document, query)) ??
        ({ _id: query._id ?? update.$set?._id } as TDocument);
      const next = { ...current, ...(update.$set ?? {}) } as TDocument;
      documents.set(String(next._id), next);
      return { upsertedId: next._id };
    },
  };
};

const createFakeMongo = (): MongoDatabaseLike => {
  const collections = new Map<string, ReturnType<typeof createCollection>>();

  return {
    collection: name => {
      if (!collections.has(name)) {
        collections.set(name, createCollection());
      }
      return collections.get(name) as ReturnType<typeof createCollection>;
    },
  };
};

const makePlan = (): AgencyPlan => ({
  channelId: 'C123',
  createdAt: new Date('2026-06-05T12:00:00.000Z'),
  createdTeammates: [],
  escalations: [],
  id: 'plan-1',
  requestId: 'request-1',
  requesterSlackUserId: 'U123',
  summary: 'Persisted plan',
  syncTargets: ['slack', 'linear', 'github'],
  tasks: [],
  teammates: [],
  threadTs: '1710000000.000100',
  title: 'Persisted request',
});

describe('Mongo agency runtime repository', () => {
  it('persists and recovers active agency plans by request id', async () => {
    const repository = createMongoAgencyRuntimeRepository(createFakeMongo(), {
      now: () => new Date('2026-06-05T12:00:00.000Z'),
    });
    const plan = makePlan();

    await repository.savePlan(plan);

    expect(await repository.getPlan('request-1')).toEqual(plan);
  });

  it('records observations newest first with request filtering', async () => {
    const repository = createMongoAgencyRuntimeRepository(createFakeMongo());

    await repository.recordObservation({
      createdAt: new Date('2026-06-05T12:00:00.000Z'),
      id: 'older',
      message: 'Delegated frontend task',
      requestId: 'request-1',
      source: 'mastra',
    });
    await repository.recordObservation({
      createdAt: new Date('2026-06-05T12:05:00.000Z'),
      id: 'newer',
      level: 'warning',
      message: 'Verification failed and task returned for fixes',
      requestId: 'request-1',
      source: 'verification',
    });
    await repository.recordObservation({
      id: 'other-request',
      message: 'Different request',
      requestId: 'request-2',
      source: 'slack',
    });

    const observations = await repository.listObservations({ requestId: 'request-1', limit: 10 });

    expect(observations.map(observation => observation.id)).toEqual(['newer', 'older']);
    expect(observations[0]).toMatchObject({
      level: 'warning',
      message: expect.stringContaining('Verification failed'),
    });
  });

  it('upserts workspaces and records installed skills for that workspace', async () => {
    const repository = createMongoAgencyRuntimeRepository(createFakeMongo(), {
      now: () => new Date('2026-06-05T12:00:00.000Z'),
    });

    await repository.upsertWorkspace({
      id: 'workspace-1',
      requestId: 'request-1',
      rootPath: '.agency-workspaces/request-1',
      skillIds: ['slack-agent'],
    });
    const workspace = await repository.upsertWorkspace({
      id: 'workspace-1',
      requestId: 'request-1',
      rootPath: '.agency-workspaces/request-1',
      skillIds: ['github'],
    });
    const skill = await repository.installSkill({
      assignedToRole: 'backend',
      skillName: 'github',
      sourcePath: 'C:\\Users\\weezyone\\.agents\\skills\\github',
      workspaceId: workspace.id,
    });

    expect(workspace.skillIds).toEqual(['slack-agent', 'github']);
    expect(skill.id).toBe('workspace-1:github');
    expect(await repository.listWorkspaceSkills('workspace-1')).toEqual([skill]);
  });
});

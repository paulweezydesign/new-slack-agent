import type { AgencyPlan } from '@/lib/slack-agency/types';
import type {
  AgencyObservation,
  AgencyRuntimeRepository,
  AgencySkillInstallation,
  AgencyWorkspace,
  InstallSkillInput,
  RecordObservationInput,
  UpsertWorkspaceInput,
} from './types';

type SortDirection = 1 | -1;
type Query = Record<string, unknown>;
type Update = Record<string, unknown>;

interface CursorLike<TDocument> {
  limit(limit: number): {
    toArray(): Promise<TDocument[]>;
  };
  sort(sort: Record<string, SortDirection>): CursorLike<TDocument>;
  toArray(): Promise<TDocument[]>;
}

interface CollectionLike<TDocument> {
  find(query: Query): CursorLike<TDocument>;
  findOne(query: Query): Promise<TDocument | null>;
  insertOne(document: TDocument): Promise<unknown>;
  updateOne(query: Query, update: Update, options?: { upsert?: boolean }): Promise<unknown>;
}

export interface MongoDatabaseLike {
  collection<TDocument>(name: string): CollectionLike<TDocument>;
}

type ObservationDocument = AgencyObservation & { _id: string };
type WorkspaceDocument = AgencyWorkspace & { _id: string };
type SkillInstallationDocument = AgencySkillInstallation & { _id: string };
type PlanDocument = {
  _id: string;
  plan: AgencyPlan;
  requestId: string;
  updatedAt: Date;
};

interface CreateMongoAgencyRuntimeRepositoryOptions {
  collectionPrefix?: string;
  now?: () => Date;
}

const unique = <T>(items: T[]) => [...new Set(items)];

const makeId = (prefix: string, now: Date) =>
  `${prefix}-${now.getTime()}-${Math.random().toString(36).slice(2, 10)}`;

const collectionName = (prefix: string, name: string) => `${prefix}_${name}`;

const toObservationDocument = (input: RecordObservationInput, now: Date): ObservationDocument => {
  const id = input.id ?? makeId('observation', now);

  return {
    _id: id,
    id,
    createdAt: input.createdAt ?? now,
    level: input.level ?? 'info',
    message: input.message,
    metadata: input.metadata,
    requestId: input.requestId,
    source: input.source,
    taskId: input.taskId,
  };
};

const toSkillDocument = (input: InstallSkillInput, now: Date): SkillInstallationDocument => {
  const id = input.id ?? `${input.workspaceId}:${input.skillName}`;

  return {
    _id: id,
    assignedToRole: input.assignedToRole,
    id,
    installedAt: input.installedAt ?? now,
    skillName: input.skillName,
    sourcePath: input.sourcePath,
    workspaceId: input.workspaceId,
  };
};

const toWorkspaceDocument = (
  input: UpsertWorkspaceInput,
  existing: WorkspaceDocument | null,
  now: Date
): WorkspaceDocument => ({
  _id: input.id,
  createdAt: existing?.createdAt ?? now,
  id: input.id,
  requestId: input.requestId,
  rootPath: input.rootPath,
  skillIds: unique([...(existing?.skillIds ?? []), ...(input.skillIds ?? [])]),
  status: input.status ?? existing?.status ?? 'active',
  updatedAt: now,
});

const stripMongoId = <TDocument extends { _id: string }>(document: TDocument) => {
  const { _id: _ignored, ...rest } = document;
  return rest;
};

export const createMongoAgencyRuntimeRepository = (
  db: MongoDatabaseLike,
  options: CreateMongoAgencyRuntimeRepositoryOptions = {}
): AgencyRuntimeRepository => {
  const prefix = options.collectionPrefix ?? 'agency_runtime';
  const now = options.now ?? (() => new Date());
  const observations = db.collection<ObservationDocument>(collectionName(prefix, 'observations'));
  const plans = db.collection<PlanDocument>(collectionName(prefix, 'plans'));
  const skills = db.collection<SkillInstallationDocument>(collectionName(prefix, 'skills'));
  const workspaces = db.collection<WorkspaceDocument>(collectionName(prefix, 'workspaces'));

  return {
    getPlan: async requestId => {
      const document = await plans.findOne({ requestId });
      return document?.plan;
    },
    installSkill: async input => {
      const document = toSkillDocument(input, now());
      await skills.updateOne({ _id: document._id }, { $set: document }, { upsert: true });
      return stripMongoId(document);
    },
    listObservations: async filter => {
      const query = filter?.requestId ? { requestId: filter.requestId } : {};
      const documents = await observations
        .find(query)
        .sort({ createdAt: -1 })
        .limit(filter?.limit ?? 50)
        .toArray();

      return documents.map(stripMongoId);
    },
    listWorkspaceSkills: async workspaceId => {
      const documents = await skills.find({ workspaceId }).sort({ installedAt: -1 }).toArray();
      return documents.map(stripMongoId);
    },
    recordObservation: async input => {
      const document = toObservationDocument(input, now());
      await observations.insertOne(document);
      return stripMongoId(document);
    },
    savePlan: async plan => {
      await plans.updateOne(
        { requestId: plan.requestId },
        {
          $set: {
            _id: plan.requestId,
            plan,
            requestId: plan.requestId,
            updatedAt: now(),
          },
        },
        { upsert: true }
      );
    },
    upsertWorkspace: async input => {
      const current = await workspaces.findOne({ _id: input.id });
      const document = toWorkspaceDocument(input, current, now());
      await workspaces.updateOne({ _id: document._id }, { $set: document }, { upsert: true });
      return stripMongoId(document);
    },
  };
};

import { LocalFilesystem, LocalSandbox, Workspace } from '@mastra/core/workspace';
import type { ProcessEnv } from 'node:process';
import type { AgencyRuntimeConfig } from '@/lib/agency-runtime';

export const createAgencyWorkspace = (config: AgencyRuntimeConfig) => {
  const sandboxEnv: ProcessEnv = {
    ...process.env,
    GITHUB_REPOSITORY: config.github.repository,
    GITHUB_TOKEN: config.github.token,
    LINEAR_API_KEY: config.linear.apiKey,
    LINEAR_TEAM_ID: config.linear.teamId,
  };

  return new Workspace({
    filesystem: new LocalFilesystem({
      allowedPaths: config.workspace.skillRoots,
      basePath: config.workspace.basePath,
      contained: true,
    }),
    id: 'agency-project-manager-workspace',
    name: 'Agency Project Manager Workspace',
    sandbox: new LocalSandbox({
      env: sandboxEnv,
      timeout: 120000,
      workingDirectory: config.workspace.basePath,
    }),
    skills: config.workspace.skillRoots,
  });
};

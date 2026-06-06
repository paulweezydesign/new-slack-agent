import { getAgencyConsoleSnapshot } from '../runtime.server';

export const loader = async () => getAgencyConsoleSnapshot();

export function meta() {
  return [{ title: 'Agency PM Console' }];
}

export default function AgencyConsole({
  loaderData,
}: {
  loaderData: Awaited<ReturnType<typeof loader>>;
}) {
  const configuredCount = 8 - loaderData.readiness.missingEnv.length;

  return (
    <main className="console-shell">
      <section className="status-band">
        <div>
          <p className="eyebrow">Slack Agency Project Manager</p>
          <h1>Agency command is {loaderData.readiness.status === 'ready' ? 'ready' : 'waiting on setup'}</h1>
        </div>
        <div className="status-pill" data-status={loaderData.readiness.status}>
          {loaderData.readiness.status === 'ready' ? 'Ready' : 'Needs config'}
        </div>
      </section>

      <section className="metric-grid" aria-label="Agency runtime status">
        <article>
          <span>Mastra agent</span>
          <strong>agency-project-manager</strong>
        </article>
        <article>
          <span>Slack mode</span>
          <strong>{loaderData.slackMode}</strong>
        </article>
        <article>
          <span>Configured env</span>
          <strong>{configuredCount}/8</strong>
        </article>
        <article>
          <span>Mongo memory</span>
          <strong>{loaderData.persistence.hasMongoUri ? 'connected config' : 'missing URI'}</strong>
        </article>
      </section>

      <section className="split-grid">
        <article className="panel">
          <h2>Subagents</h2>
          <div className="agent-list">
            {loaderData.agents.map(agent => (
              <span key={agent}>{agent}</span>
            ))}
          </div>
        </article>

        <article className="panel">
          <h2>Slack endpoints</h2>
          <dl>
            <div>
              <dt>Mastra channel</dt>
              <dd>{loaderData.mastraWebhookPath}</dd>
            </div>
            <div>
              <dt>Next fallback</dt>
              <dd>{loaderData.nextFallbackWebhookPath}</dd>
            </div>
          </dl>
        </article>
      </section>

      <section className="split-grid">
        <article className="panel">
          <h2>Workspace</h2>
          <dl>
            <div>
              <dt>Base path</dt>
              <dd>{loaderData.workspace.basePath}</dd>
            </div>
            <div>
              <dt>Skill roots</dt>
              <dd>{loaderData.workspace.skillRoots.join(' | ')}</dd>
            </div>
          </dl>
        </article>

        <article className="panel">
          <h2>Missing environment</h2>
          {loaderData.readiness.missingEnv.length > 0 ? (
            <div className="missing-list">
              {loaderData.readiness.missingEnv.map(item => (
                <span key={item}>{item}</span>
              ))}
            </div>
          ) : (
            <p className="quiet-copy">All required runtime values are present.</p>
          )}
        </article>
      </section>
    </main>
  );
}

import { getDefaultAgencyProjectManager } from '@/lib/slack-agency';
import type { AgencyProjectManager } from '@/lib/slack-agency/manager';
import {
  parseSlackEventBody,
  toAgencyRequest,
  verifySlackRequest,
} from '@/lib/slack-agency/slack-events';

export const runtime = 'nodejs';

type SlackAgencyEnv = Record<string, string | undefined>;

interface SlackAgencyRouteDependencies {
  env?: SlackAgencyEnv;
  manager?: AgencyProjectManager;
  nowSeconds?: number;
}

const json = (body: unknown, status = 200) =>
  new globalThis.Response(JSON.stringify(body), {
    headers: { 'content-type': 'application/json' },
    status,
  });

export const handleSlackAgencyRequest = async (
  request: globalThis.Request,
  dependencies: SlackAgencyRouteDependencies = {}
) => {
  const env = dependencies.env ?? process.env;
  const signingSecret = env.SLACK_SIGNING_SECRET;

  if (!signingSecret) {
    return json({ ok: false, error: 'SLACK_SIGNING_SECRET is not configured.' }, 500);
  }

  const body = await request.text();
  const validSignature = verifySlackRequest({
    body,
    nowSeconds: dependencies.nowSeconds,
    signature: request.headers.get('x-slack-signature'),
    signingSecret,
    timestamp: request.headers.get('x-slack-request-timestamp'),
  });

  if (!validSignature) {
    return json({ ok: false, error: 'Invalid Slack signature.' }, 401);
  }

  let slackBody: ReturnType<typeof parseSlackEventBody>;

  try {
    slackBody = parseSlackEventBody(body);
  } catch {
    return json({ ok: false, error: 'Invalid Slack payload.' }, 400);
  }

  if (slackBody.type === 'url_verification') {
    return new globalThis.Response(slackBody.challenge, {
      headers: { 'content-type': 'text/plain' },
      status: 200,
    });
  }

  const agencyRequest = toAgencyRequest(slackBody, {
    receivedAt: new Date(),
    requestId:
      slackBody.type === 'event_callback' && slackBody.event_id
        ? slackBody.event_id
        : `slack-${Date.now()}`,
  });

  if (!agencyRequest) {
    return json({ ok: true, ignored: true });
  }

  const manager = dependencies.manager ?? getDefaultAgencyProjectManager(env);
  await manager.handleSlackRequest(agencyRequest);

  return json({ ok: true });
};

export const POST = handleSlackAgencyRequest;

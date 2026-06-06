import { getDefaultAgencyProjectManager } from '@/lib/slack-agency';
import type { AgencyProjectManager } from '@/lib/slack-agency/manager';
import type { TurnInReview, VerificationResult } from '@/lib/slack-agency/types';

export const runtime = 'nodejs';

type TurnInEnv = Record<string, string | undefined>;

interface TurnInRouteDependencies {
  env?: TurnInEnv;
  manager?: AgencyProjectManager;
}

const json = (body: unknown, status = 200) =>
  new globalThis.Response(JSON.stringify(body), {
    headers: { 'content-type': 'application/json' },
    status,
  });

const isVerificationResult = (value: unknown): value is VerificationResult => {
  const candidate = value as Partial<VerificationResult>;
  return typeof candidate.command === 'string' && typeof candidate.passed === 'boolean';
};

const parseTurnInReview = (payload: unknown): TurnInReview | null => {
  const candidate = payload as Partial<TurnInReview>;

  if (
    typeof candidate.requestId !== 'string' ||
    typeof candidate.taskId !== 'string' ||
    typeof candidate.teammateId !== 'string' ||
    typeof candidate.summary !== 'string' ||
    !Array.isArray(candidate.verification) ||
    !candidate.verification.every(isVerificationResult)
  ) {
    return null;
  }

  return {
    requestId: candidate.requestId,
    taskId: candidate.taskId,
    teammateId: candidate.teammateId,
    summary: candidate.summary,
    verification: candidate.verification,
  };
};

export const handleAgencyTurnInRequest = async (
  request: globalThis.Request,
  dependencies: TurnInRouteDependencies = {}
) => {
  const env = dependencies.env ?? process.env;
  const secret = env.AGENCY_TURN_IN_SECRET;

  if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) {
    return json({ ok: false, error: 'Unauthorized.' }, 401);
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return json({ ok: false, error: 'Invalid JSON payload.' }, 400);
  }

  const review = parseTurnInReview(payload);

  if (!review) {
    return json({ ok: false, error: 'Invalid turn-in payload.' }, 400);
  }

  const manager = dependencies.manager ?? getDefaultAgencyProjectManager(env);
  const result = await manager.reviewTurnIn(review);

  return json({
    ok: result.status !== 'escalated',
    status: result.status,
    message: result.message,
    syncRecords: result.syncRecords,
  });
};

export const POST = handleAgencyTurnInRequest;

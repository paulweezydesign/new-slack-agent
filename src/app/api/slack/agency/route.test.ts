/**
 * @jest-environment node
 */

import { createHmac } from 'crypto';
import { handleSlackAgencyRequest } from './route';
import type { AgencyProjectManager } from '@/lib/slack-agency/manager';

const signSlackBody = (body: string, timestamp: string, secret: string) =>
  `v0=${createHmac('sha256', secret).update(`v0:${timestamp}:${body}`).digest('hex')}`;

const createSignedRequest = (body: string, secret = 'test-secret') => {
  const timestamp = '1770000000';
  return new globalThis.Request('https://example.com/api/slack/agency', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-slack-request-timestamp': timestamp,
      'x-slack-signature': signSlackBody(body, timestamp, secret),
    },
    body,
  });
};

describe('Slack agency route', () => {
  it('responds to Slack URL verification challenges', async () => {
    const body = JSON.stringify({ type: 'url_verification', challenge: 'challenge-token' });

    const response = await handleSlackAgencyRequest(createSignedRequest(body), {
      env: { SLACK_SIGNING_SECRET: 'test-secret' },
      nowSeconds: 1770000000,
    });

    await expect(response.text()).resolves.toBe('challenge-token');
    expect(response.status).toBe(200);
  });

  it('acknowledges app mentions after handing the request to the agency manager', async () => {
    const body = JSON.stringify({
      type: 'event_callback',
      event: {
        type: 'app_mention',
        channel: 'C123',
        user: 'U123',
        text: '<@U999> Build the dashboard',
        ts: '1710000000.000100',
      },
    });
    const handledRequests: string[] = [];
    const manager = {
      handleSlackRequest: jest.fn(async request => {
        handledRequests.push(request.text);
        return {
          plan: { id: 'plan-001', requestId: request.id, tasks: [] },
          status: 'delegated',
          syncRecords: [],
        };
      }),
    } as unknown as AgencyProjectManager;

    const response = await handleSlackAgencyRequest(createSignedRequest(body), {
      env: { SLACK_SIGNING_SECRET: 'test-secret' },
      manager,
      nowSeconds: 1770000000,
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(handledRequests).toEqual(['Build the dashboard']);
  });

  it('rejects invalid Slack signatures', async () => {
    const body = JSON.stringify({ type: 'event_callback', event: { type: 'app_mention' } });
    const request = createSignedRequest(body, 'different-secret');

    const response = await handleSlackAgencyRequest(request, {
      env: { SLACK_SIGNING_SECRET: 'test-secret' },
      nowSeconds: 1770000000,
    });

    expect(response.status).toBe(401);
  });
});

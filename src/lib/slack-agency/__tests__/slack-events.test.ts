import { createHmac } from 'crypto';
import {
  parseSlackEventBody,
  toAgencyRequest,
  verifySlackRequest,
} from '../slack-events';

const signSlackBody = (body: string, timestamp: string, secret: string) => {
  const base = `v0:${timestamp}:${body}`;
  return `v0=${createHmac('sha256', secret).update(base).digest('hex')}`;
};

describe('slack-events', () => {
  it('verifies Slack request signatures', () => {
    const body = JSON.stringify({ type: 'event_callback' });
    const timestamp = '1770000000';
    const secret = 'test-signing-secret';
    const signature = signSlackBody(body, timestamp, secret);

    expect(
      verifySlackRequest({
        body,
        nowSeconds: Number(timestamp),
        signature,
        signingSecret: secret,
        timestamp,
      })
    ).toBe(true);
  });

  it('rejects stale Slack request signatures', () => {
    const body = JSON.stringify({ type: 'event_callback' });
    const timestamp = '1770000000';
    const secret = 'test-signing-secret';
    const signature = signSlackBody(body, timestamp, secret);

    expect(
      verifySlackRequest({
        body,
        nowSeconds: Number(timestamp) + 301,
        signature,
        signingSecret: secret,
        timestamp,
      })
    ).toBe(false);
  });

  it('parses URL verification challenges', () => {
    expect(
      parseSlackEventBody(JSON.stringify({ type: 'url_verification', challenge: 'abc123' }))
    ).toEqual({ type: 'url_verification', challenge: 'abc123' });
  });

  it('turns app mentions into agency requests and strips the bot mention', () => {
    const event = parseSlackEventBody(
      JSON.stringify({
        type: 'event_callback',
        event: {
          type: 'app_mention',
          channel: 'C123',
          user: 'U123',
          text: '<@U999> Build the dashboard',
          ts: '1710000000.000100',
        },
      })
    );

    expect(toAgencyRequest(event, { requestId: 'request-001' })).toEqual(
      expect.objectContaining({
        channelId: 'C123',
        id: 'request-001',
        requesterSlackUserId: 'U123',
        text: 'Build the dashboard',
        threadTs: '1710000000.000100',
      })
    );
  });

  it('ignores bot messages', () => {
    const event = parseSlackEventBody(
      JSON.stringify({
        type: 'event_callback',
        event: {
          type: 'message',
          bot_id: 'B123',
          channel: 'C123',
          user: 'U123',
          text: 'ignore me',
          ts: '1710000000.000100',
        },
      })
    );

    expect(toAgencyRequest(event, { requestId: 'request-001' })).toBeNull();
  });
});

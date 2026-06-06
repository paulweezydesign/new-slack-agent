import { createHmac, timingSafeEqual } from 'crypto';
import type { AgencyRequest } from './types';

type SlackEventBody =
  | { type: 'url_verification'; challenge: string }
  | {
      type: 'event_callback';
      event_id?: string;
      event: {
        type: string;
        bot_id?: string;
        channel?: string;
        user?: string;
        text?: string;
        ts?: string;
        thread_ts?: string;
      };
    }
  | { type: 'unsupported'; raw: unknown };

interface VerifySlackRequestInput {
  body: string;
  nowSeconds?: number;
  signature?: string | null;
  signingSecret: string;
  timestamp?: string | null;
}

const maxSlackSkewSeconds = 60 * 5;

export const verifySlackRequest = ({
  body,
  nowSeconds = Math.floor(Date.now() / 1000),
  signature,
  signingSecret,
  timestamp,
}: VerifySlackRequestInput) => {
  if (!signature || !timestamp) return false;

  const timestampSeconds = Number(timestamp);
  if (!Number.isFinite(timestampSeconds)) return false;
  if (Math.abs(nowSeconds - timestampSeconds) > maxSlackSkewSeconds) return false;

  const expected = `v0=${createHmac('sha256', signingSecret)
    .update(`v0:${timestamp}:${body}`)
    .digest('hex')}`;

  const expectedBuffer = Buffer.from(expected, 'utf8');
  const actualBuffer = Buffer.from(signature, 'utf8');

  return expectedBuffer.length === actualBuffer.length && timingSafeEqual(expectedBuffer, actualBuffer);
};

export const parseSlackEventBody = (body: string): SlackEventBody => {
  const payload = JSON.parse(body) as SlackEventBody;

  if (payload.type === 'url_verification' && 'challenge' in payload) {
    return payload;
  }

  if (payload.type === 'event_callback' && 'event' in payload) {
    return payload;
  }

  return { type: 'unsupported', raw: payload };
};

const stripBotMentions = (text: string) => text.replace(/<@[A-Z0-9]+>\s*/g, '').trim();

export const toAgencyRequest = (
  body: SlackEventBody,
  options: { requestId: string; receivedAt?: Date } 
): AgencyRequest | null => {
  if (body.type !== 'event_callback') return null;

  const { event } = body;
  if (event.bot_id) return null;
  if (!['app_mention', 'message'].includes(event.type)) return null;
  if (!event.channel || !event.user || !event.ts || !event.text) return null;

  const text = stripBotMentions(event.text);
  if (!text) return null;

  return {
    id: options.requestId,
    channelId: event.channel,
    receivedAt: options.receivedAt ?? new Date(),
    requesterSlackUserId: event.user,
    text,
    threadTs: event.thread_ts ?? event.ts,
  };
};

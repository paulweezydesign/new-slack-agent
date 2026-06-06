/**
 * @jest-environment node
 */

import { handleAgencyTurnInRequest } from './route';
import type { AgencyProjectManager } from '@/lib/slack-agency/manager';

const createRequest = (body: unknown, token = 'turn-in-secret') =>
  new globalThis.Request('https://example.com/api/agency/turn-in', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });

describe('Agency turn-in route', () => {
  it('passes verified task turn-ins to the agency project manager', async () => {
    const manager = {
      reviewTurnIn: jest.fn(async () => ({
        message: 'Accepted',
        status: 'accepted',
        syncRecords: [],
      })),
    } as unknown as AgencyProjectManager;

    const response = await handleAgencyTurnInRequest(
      createRequest({
        requestId: 'request-001',
        taskId: 'task-001',
        teammateId: 'teammate-001',
        summary: 'Implemented with tests',
        verification: [{ command: 'npm test', passed: true }],
      }),
      {
        env: { AGENCY_TURN_IN_SECRET: 'turn-in-secret' },
        manager,
      }
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      message: 'Accepted',
      ok: true,
      status: 'accepted',
      syncRecords: [],
    });
    expect(manager.reviewTurnIn).toHaveBeenCalledWith(
      expect.objectContaining({
        requestId: 'request-001',
        taskId: 'task-001',
        teammateId: 'teammate-001',
      })
    );
  });

  it('rejects unauthorized turn-ins when a secret is configured', async () => {
    const response = await handleAgencyTurnInRequest(
      createRequest({
        requestId: 'request-001',
        taskId: 'task-001',
        teammateId: 'teammate-001',
        summary: 'Implemented with tests',
        verification: [{ command: 'npm test', passed: true }],
      }, 'wrong-secret'),
      {
        env: { AGENCY_TURN_IN_SECRET: 'turn-in-secret' },
      }
    );

    expect(response.status).toBe(401);
  });

  it('rejects malformed turn-ins', async () => {
    const response = await handleAgencyTurnInRequest(createRequest({ taskId: 'task-001' }), {
      env: { AGENCY_TURN_IN_SECRET: 'turn-in-secret' },
    });

    expect(response.status).toBe(400);
  });
});

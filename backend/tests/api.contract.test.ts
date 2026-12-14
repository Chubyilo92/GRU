import { describe, expect, it } from 'vitest';
import { apiErrorSchema, endpoints } from '@grumani/api';
import { createMockClock } from '@grumani/core';
import { handle } from '../supabase/functions/api/handler';

/** Contract tests (ARCHITECTURE-RULES 7): each Edge Function against the schema in packages/api, on the mocked clock. */
describe('GET /v1/health', () => {
  const clock = createMockClock('2026-12-14T21:30:00.000Z');
  const call = (path: string, method = 'GET') =>
    handle(new Request(`https://project.supabase.co${path}`, { method }), () => clock.now());

  it('answers with exactly the shape the shared schema promises', async () => {
    const res = await call('/api/v1/health');
    expect(res.status).toBe(200);
    const body = endpoints.health.response.parse(await res.json());
    expect(body.serverTime).toBe('2026-12-14T21:30:00.000Z');
    expect(body.journeyType).toBe('grumani');
  });

  it('works with or without the function-name prefix', async () => {
    expect((await call('/v1/health')).status).toBe(200);
  });

  it('follows the server clock, so a mocked day can be played', async () => {
    clock.advanceHours(7);
    const body = endpoints.health.response.parse(await (await call('/api/v1/health')).json());
    expect(body.serverTime).toBe('2026-12-15T04:30:00.000Z');
  });

  it('refuses other methods and unknown routes with the shared error shape', async () => {
    const wrongMethod = await call('/api/v1/health', 'POST');
    expect(wrongMethod.status).toBe(405);
    expect(apiErrorSchema.safeParse(await wrongMethod.json()).success).toBe(true);
    const missing = await call('/api/v1/nope');
    expect(missing.status).toBe(404);
    expect(apiErrorSchema.safeParse(await missing.json()).success).toBe(true);
  });
});

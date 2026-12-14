import { describe, expect, it } from 'vitest';
import { ApiRequestError, createApiClient, endpoints, healthResponseSchema } from './index';

const good = { ok: true, api: 'v1', journeyType: 'grumani', serverTime: '2026-12-14T21:30:00.000Z' };

describe('shared API schema', () => {
  it('accepts a good health response and rejects a wrong one', () => {
    expect(healthResponseSchema.safeParse(good).success).toBe(true);
    expect(healthResponseSchema.safeParse({ ...good, api: 'v2' }).success).toBe(false);
    expect(healthResponseSchema.safeParse({ ...good, journeyType: 'other' }).success).toBe(false);
  });

  it('every endpoint is under /v1', () => {
    for (const e of Object.values(endpoints)) expect(e.path.startsWith('/v1/')).toBe(true);
  });

  it('the client parses a good answer', async () => {
    const client = createApiClient({
      baseUrl: 'https://example.test/',
      fetch: async (url) => {
        expect(url).toBe('https://example.test/v1/health');
        return { ok: true, status: 200, json: async () => good };
      },
    });
    expect((await client.health()).journeyType).toBe('grumani');
  });

  it('the client refuses an answer that breaks the schema and reports server errors', async () => {
    const wrong = createApiClient({ baseUrl: 'x', fetch: async () => ({ ok: true, status: 200, json: async () => ({ ok: false }) }) });
    await expect(wrong.health()).rejects.toThrow();
    const down = createApiClient({
      baseUrl: 'x',
      fetch: async () => ({ ok: false, status: 500, json: async () => ({ error: { code: 'boom', message: 'Nope' } }) }),
    });
    await expect(down.health()).rejects.toBeInstanceOf(ApiRequestError);
  });
});

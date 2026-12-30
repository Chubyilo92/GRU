import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { endpoints } from '@grumani/api';
import { createTestServer, type TestServer } from './server';

/**
 * M7 security pass, "turn the test tools off for good" (owner, 30 Dec: "all those tests are not for go live"):
 * the store build is made without the test tools, no instant update with them can reach a store build, and with the
 * server's switch off every test route answers "not found".
 */
const root = resolve(__dirname, '../..');
const eas = JSON.parse(readFileSync(resolve(root, 'apps/mobile/eas.json'), 'utf8')) as { build: Record<string, { channel?: string; developmentClient?: boolean; distribution?: string; env?: Record<string, string> }> };

describe('the store build has no test tools', () => {
  it('the production profile is made without EXPO_PUBLIC_TEST_TOOLS, is not a development build and has its own update channel', () => {
    const production = eas.build.production!;
    expect(Object.keys(production.env ?? {})).not.toContain('EXPO_PUBLIC_TEST_TOOLS');
    expect(production.developmentClient).not.toBe(true);
    expect(production.distribution).not.toBe('internal');
    expect(production.channel).toBe('production');
    // No other profile shares the store build's channel, so a test update can never land on it.
    expect(Object.entries(eas.build).filter(([, p]) => p.channel === 'production').map(([name]) => name)).toEqual(['production']);
  });

  it('no workflow that switches the test tools on can build for, or send an update to, the store build', () => {
    const dir = resolve(root, '.github/workflows');
    for (const file of readdirSync(dir)) {
      const text = readFileSync(resolve(dir, file), 'utf8');
      if (!text.includes('EXPO_PUBLIC_TEST_TOOLS')) continue;
      expect(text, file).not.toMatch(/--profile[ =]production|--channel[ =]production|options:.*production/);
    }
  });
});

describe('the forced update number (M7: things that can lock everyone out, each with a way back)', () => {
  it('is read from the server on every ask, so a wrong number is undone there without a new build', async () => {
    const s = await createTestServer();
    try {
      const min = async () => (await s.call('GET', '/v1/health')).body.minAppVersion;
      expect(await min()).toBe('0.0.0');
      await s.db.query(`update public.app_config set value = '"99.0.0"' where key = 'min_app_version'`);
      expect(await min()).toBe('99.0.0');
      await s.db.query(`update public.app_config set value = '"1.0.0"' where key = 'min_app_version'`);
      expect(await min()).toBe('1.0.0');
      // A mistyped value is not passed on at all: the app then holds nobody back.
      await s.db.query(`update public.app_config set value = '"soon"' where key = 'min_app_version'`);
      expect(await min()).toBeUndefined();
    } finally {
      await s.db.close();
    }
  });
});

describe('the test routes are closed when the switch is off', () => {
  let s: TestServer;
  beforeAll(async () => {
    s = await createTestServer();
    await s.db.query(`update public.app_config set value = 'false' where key = 'dev_tools'`);
  });
  afterAll(async () => {
    await s.db.close();
  });

  it('every /v1/dev route answers 404 and changes nothing', async () => {
    const token = await s.person('00000000-0000-0000-0000-000000000001');
    const dev = Object.entries(endpoints).filter(([, e]) => e.path.includes('/dev/'));
    expect(dev.length).toBeGreaterThanOrEqual(5);
    for (const [name, e] of dev) {
      const res = await s.call(e.method, e.path.replace(':id', '00000000-0000-0000-0000-000000000009'), { token, body: name === 'devSkip' ? { to: 'jobs' } : {} });
      expect(res.status, name).toBe(404);
    }
    expect((await s.db.query(`select 1 from public.groups`)).rows).toHaveLength(0);
  });
});

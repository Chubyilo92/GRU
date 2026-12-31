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

describe("the store reviewers' group (owner, 30 Dec: one for testing)", () => {
  let s: TestServer;
  const CODE = 'RVW2345K';
  beforeAll(async () => {
    s = await createTestServer('2026-12-30T12:00:00.000Z');
    // As at launch: the test tools are off, and the reviewers' code is the only way to a pretend group.
    await s.db.query(`update public.app_config set value = 'false' where key = 'dev_tools'`);
  });
  afterAll(async () => {
    await s.db.close();
  });

  it('does nothing until a code is set: the code is then just a wrong code', async () => {
    const token = await s.person('00000000-0000-0000-0000-000000000021');
    expect((await s.call('POST', '/v1/codes/redeem', { token, body: { code: CODE } })).body.result).toBe('refused');
    expect((await s.db.query(`select 1 from public.groups`)).rows).toHaveLength(0);
  });

  it('with the code: a ready-made group on day 10, shop open, four others, messages in the chat, points to spend', async () => {
    await s.db.query(`insert into public.server_settings (key, value) values ('review_code', $1)`, [CODE]);
    const token = await s.person('00000000-0000-0000-0000-000000000022');
    const preview = await s.call('POST', '/v1/codes/redeem', { token, body: { code: CODE.toLowerCase() } });
    expect(preview.body).toMatchObject({ result: 'preview', groupName: 'The Lads' });
    const joined = await s.call('POST', '/v1/codes/redeem', { token, body: { code: CODE, nickname: 'Reviewer' } });
    expect(joined.status, JSON.stringify(joined.body)).toBe(200);
    expect(joined.body.result).toBe('joined');
    const g = joined.body.groupId as string;
    const care = await s.call('GET', `/v1/groups/${g}/care`, { token });
    expect(care.status, JSON.stringify(care.body)).toBe(200);
    expect(care.body.sam.day).toBe(10);
    const detail = await s.call('GET', `/v1/groups/${g}`, { token });
    expect(detail.body.members).toHaveLength(5);
    const shop = await s.call('GET', `/v1/groups/${g}/shop`, { token });
    expect(shop.status, JSON.stringify(shop.body)).toBe(200);
    expect(shop.body.points).toBeGreaterThanOrEqual(1000);
    const chat = await s.call('GET', `/v1/groups/${g}/chat`, { token });
    expect(chat.body.messages.length).toBeGreaterThanOrEqual(3);
    // A reviewer can report one of those messages, and block its sender.
    const theirs = chat.body.messages.find((m: { kind: string; from: string | null }) => m.kind === 'text' && m.from);
    expect((await s.call('POST', `/v1/groups/${g}/chat/report`, { token, body: { messageId: theirs.id } })).status).toBe(200);
    expect((await s.call('POST', '/v1/account/blocks', { token, body: { userId: theirs.from, blocked: true } })).status).toBe(200);
    // Typing the code again opens the same group; it is not made twice.
    const again = await s.call('POST', '/v1/codes/redeem', { token, body: { code: CODE, nickname: 'Reviewer' } });
    expect(again.body).toMatchObject({ result: 'joined', groupId: g, alreadyMember: true });
    expect((await s.db.query(`select 1 from public.groups`)).rows).toHaveLength(1);
  });

  it('each reviewer gets their own group (it can never fill up), and the test routes stay closed', async () => {
    const token = await s.person('00000000-0000-0000-0000-000000000023');
    const joined = await s.call('POST', '/v1/codes/redeem', { token, body: { code: CODE, nickname: 'Second' } });
    expect(joined.body.result).toBe('joined');
    expect((await s.db.query(`select 1 from public.groups`)).rows).toHaveLength(2);
    expect((await s.call('POST', `/v1/dev/groups/${joined.body.groupId}/skip`, { token, body: { to: 'next_day' } })).status).toBe(404);
    expect((await s.call('POST', '/v1/dev/seed', { token, body: {} })).status).toBe(404);
  });

  it('the live server never prints an alert\'s body, a request body or a chat text to its log', () => {
    const dir = 'backend/supabase/functions/api';
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.ts'))) {
      const printed = readFileSync(`${dir}/${file}`, 'utf8').split('\n').filter((l) => /console\.(log|error|warn|info)\(/.test(l));
      for (const line of printed) expect(line, `${file}: ${line.trim()}`).not.toMatch(/\bbody\b|\.text\b|nickname|payload|request\.json/);
    }
  });
});

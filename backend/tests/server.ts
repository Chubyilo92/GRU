import { randomUUID } from 'node:crypto';
import type { PGlite } from '@electric-sql/pglite';
import { createMockClock, type MockClock } from '@grumani/core';
import { handle } from '../supabase/functions/api/handler';
import type { Db, ServerDeps, Sql } from '../supabase/functions/api/ports';
import { createDatabase } from './harness';
import { createFakeStore, type FakeStore } from './fakeStore';

/**
 * The whole /v1 function, run against the real migrations in an in-memory Postgres, on the mocked clock, with fake
 * outside services. A person is signed in with the token `user:<id>` (anonymous) or `user:<id>:apple` (backed up).
 */
export interface TestServer {
  db: PGlite;
  clock: MockClock;
  deps: ServerDeps;
  apple: { revoked: string[]; exchanged: string[] };
  deletedUsers: string[];
  alerts: { subject: string; body: string }[];
  /** M5: the App Store, Google Play and RevenueCat, pretend. */
  store: FakeStore;
  /** M6a: the private storage for voice notes, pretend: the paths that hold a sound file right now. */
  sounds: Set<string>;
  /** M6a: every push the server sent, pretend. */
  /** M6a: Klipy, pretend. Set `down` to make it fail. */
  klipy: { down: boolean; asked: { query: string; contentFilter: string; customerId?: string }[] };
  pushes: { to: string; title: string; body: string; data: Record<string, string> }[];
  /** M7: the AI that reviews reports, pretend: text holding "BAD" is a violation, "SERIOUS" a serious one. Set `down` to make it fail. */
  /** `off: true` is how the live server runs (owner, 30 Dec): no AI, reports are emailed to the owner. */
  reviewer: { off?: boolean; down: boolean; asked: { kind: string; text: string | null; pictureUrl: string | null; soundUrl: string | null }[]; verdictFor: Map<string, 'ok' | 'violation' | 'serious'> };
  /** M7: every Contact us mail sent, pretend. Set `down` to make sending fail. */
  mail: { down: boolean; sent: { subject: string; body: string; replyTo: string | null }[] };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- test helper: each test reads the fields it checks
  call(method: string, path: string, opts?: { token?: string; body?: unknown; address?: string; headers?: Record<string, string> }): Promise<{ status: number; body: any }>;
  person(id: string): Promise<string>;
}

function asSql(db: PGlite | Parameters<Parameters<PGlite['transaction']>[0]>[0]): Sql {
  return {
    async query<T>(text: string, params: unknown[] = []) {
      const res = await db.query<T>(text, params as unknown[]);
      return res.rows;
    },
  };
}

export async function createTestServer(start = '2026-12-15T10:00:00.000Z'): Promise<TestServer> {
  const db = await createDatabase();
  const clock = createMockClock(start);
  const apple = { revoked: [] as string[], exchanged: [] as string[] };
  const deletedUsers: string[] = [];
  const alerts: { subject: string; body: string }[] = [];
  const store = createFakeStore(() => clock.now());
  const sounds = new Set<string>();
  const pushes: TestServer['pushes'] = [];
  const klipy: TestServer['klipy'] = { down: false, asked: [] };
  const reviewer: TestServer['reviewer'] = { down: false, asked: [], verdictFor: new Map() };
  const mail: TestServer['mail'] = { down: false, sent: [] };
  const aiReviewer: NonNullable<ServerDeps['reviewer']> = {
    async judge(item) {
      if (reviewer.down) throw new Error('the reviewer is down');
      reviewer.asked.push(item);
      const key = item.text ?? item.pictureUrl ?? item.soundUrl ?? '';
      return reviewer.verdictFor.get(key) ?? (key.includes('SERIOUS') ? 'serious' : key.includes('BAD') ? 'violation' : 'ok');
    },
  };
  let seed = 7;
  const wrapped: Db = {
    ...asSql(db),
    transaction: (fn) => db.transaction((tx) => fn(asSql(tx))),
  };
  const deps: ServerDeps = {
    db: wrapped,
    auth: {
      async verify(token) {
        const [kind, id, provider] = token.split(':');
        if (kind !== 'user' || !id) return null;
        return { userId: id, isAnonymous: !provider, providers: provider ? [provider] : [] };
      },
    },
    authAdmin: {
      async deleteUser(userId) {
        deletedUsers.push(userId);
        await db.query('delete from auth.users where id = $1', [userId]);
      },
      async createTestUser() {
        const id = randomUUID();
        await db.query('insert into auth.users (id) values ($1)', [id]);
        return id;
      },
    },
    alerts: {
      async send(subject, body) {
        alerts.push({ subject, body });
      },
    },
    store: store.port,
    get reviewer() {
      return reviewer.off ? null : aiReviewer;
    },
    mailer: {
      async send(m) {
        if (mail.down) throw new Error('mail is down');
        mail.sent.push(m);
      },
    },
    gifs: {
      async search(query, options) {
        klipy.asked.push({ query, contentFilter: options.contentFilter, customerId: options.customerId });
        if (klipy.down) throw new Error('Klipy is down');
        return [
          { id: 'well-done-1', preview: 'https://static.klipy.com/ii/a/sm.webp', width: 200, height: 150 },
          { id: 'somewhere-else', preview: 'https://evil.example/x.gif', width: 1, height: 1 },
        ];
      },
    },
    push: {
      async send(messages) {
        pushes.push(...messages);
      },
    },
    voices: {
      async uploadUrl(path) {
        sounds.add(path);
        return `https://storage.test/upload/${path}`;
      },
      async playUrl(path) {
        return sounds.has(path) ? `https://storage.test/play/${path}` : null;
      },
      async remove(paths) {
        for (const p of paths) sounds.delete(p);
      },
    },
    apple: {
      webClientId: 'app.grumani.signin',
      async exchangeCode(code) {
        apple.exchanged.push(code);
        return code === 'bad' ? null : { refreshToken: `refresh-${code}`, clientId: 'app.grumani' };
      },
      async revoke(token) {
        apple.revoked.push(token);
      },
      async readNotification(payload) {
        const [type, sub] = payload.split('|');
        return type && sub ? { type, appleUserId: sub } : null;
      },
    },
    botCheck: { verify: async (token) => token === 'human' },
    // A small fixed sequence so codes are predictable in tests (the real server uses crypto).
    randomInt: (n) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % n;
    },
  };

  return {
    db,
    clock,
    deps,
    apple,
    deletedUsers,
    alerts,
    store,
    sounds,
    pushes,
    klipy,
    reviewer,
    mail,
    async call(method, path, opts = {}) {
      const headers: Record<string, string> = { 'content-type': 'application/json', ...(opts.headers ?? {}) };
      if (opts.token) headers.authorization = `Bearer ${opts.token}`;
      if (opts.address) headers['x-forwarded-for'] = opts.address;
      const res = await handle(
        new Request(`https://project.supabase.co/functions/v1/api${path}`.replace('/functions/v1', ''), {
          method,
          headers,
          body: method === 'GET' ? undefined : JSON.stringify(opts.body ?? {}),
        }),
        () => clock.now(),
        deps,
      );
      return { status: res.status, body: await res.json() };
    },
    async person(id) {
      await db.query('insert into auth.users (id) values ($1) on conflict do nothing', [id]);
      return `user:${id}`;
    },
  };
}

/**
 * The test backend (never deployed): serves apps/web/public and answers the API with the real /v1 code on an
 * in-memory database with the mocked clock (backend/tests/server.ts), plus the two Supabase sign-in calls the app and
 * the web page make (anonymous sign-up and token refresh). The web screens are photographed against it, and the Phone
 * check runs the app on the emulators against it, so nothing touches the live project.
 * For the web page, build first with `WEB_DEV=1 node apps/web/build.mjs`.
 *   npx tsx apps/web/dev-server.ts            then open http://localhost:8787/start/
 *   POST /dev/advance?hours=8                 moves the clock (a journey that moves it puts it back: hours=-8)
 *   POST /dev/store?user=<uuid>&what=item|plus   pays in the pretend App Store
 *   POST /dev/as?user=<uuid>&path=/v1/...     calls the API as another person (body = JSON)
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { randomUUID } from 'node:crypto';
import { systemClock } from '@grumani/core';
import { createTestServer } from '../../backend/tests/server';

const PUBLIC = join(__dirname, 'public');
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
function user(id: string, now: Date) {
  return { id, aud: 'authenticated', role: 'authenticated', is_anonymous: true, app_metadata: { provider: 'anonymous', providers: [] }, user_metadata: {}, identities: [], created_at: now.toISOString(), updated_at: now.toISOString() };
}
function session(id: string, now: Date) {
  const exp = Math.floor(now.getTime() / 1000) + 3600;
  // An unsigned-looking JWT: only this test backend reads it.
  const access = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: id, role: 'authenticated', aud: 'authenticated', exp, is_anonymous: true })}.test`;
  return { access_token: access, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: id, user: user(id, now) };
}
/** The person behind "Bearer <jwt>" (or the older "Bearer user:<id>"). */
function subject(header: string | undefined): string | null {
  const token = (header ?? '').replace(/^Bearer /, '');
  if (token.startsWith('user:')) return token.slice(5);
  try {
    return (JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString()) as { sub?: string }).sub ?? null;
  } catch {
    return null;
  }
}

async function main() {
  const s = await createTestServer(process.env.START || systemClock.now().toISOString());
  // The test clock runs with real time (plus anything /dev/advance added), so things happen in order.
  // With START it runs from that moment instead: at night the Phone check sets it back to 5pm, so a journey plays
  // the same at night as by day (a run after 9pm used to land in the rescue hours and two journeys failed, 28 Dec).
  // Only ever back: a phone's time is believed when it is not ahead of the server (offline jobs).
  let offsetMs = process.env.START ? new Date(process.env.START).getTime() - systemClock.now().getTime() : 0;
  const server = createServer(async (req, res) => {
    s.clock.set(systemClock.now().getTime() + offsetMs);
    const url = new URL(req.url ?? '/', 'http://localhost');
    // One line per request in the Phone check's "Test backend log", so a journey that stops can be read from both sides.
    // A refusal also says why (its code, and for a job the time the phone gave), so a journey that stops can be explained.
    let why = '';
    res.on('finish', () => console.log(`${systemClock.now().toISOString().slice(11, 19)} ${req.method} ${url.pathname} ${res.statusCode}${why}`));
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString() || '{}') : undefined;
    const send = (status: number, data: unknown) => {
      if (status >= 400) why = ` ${(data as { error?: { code?: string } } | null)?.error?.code ?? ''} server=${s.clock.now().toISOString()}${body && typeof body === 'object' && 'doneAt' in body ? ` doneAt=${String((body as { doneAt?: unknown }).doneAt)}` : ''}`;
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(data));
    };
    // Supabase sign-in, as supabase-js expects it: a session with a JWT whose `sub` is the person.
    if (url.pathname === '/auth/v1/signup' || url.pathname === '/auth/v1/token') {
      const id = url.pathname === '/auth/v1/token' ? String((body as { refresh_token?: string } | undefined)?.refresh_token ?? randomUUID()) : randomUUID();
      await s.person(id);
      return send(200, session(id, s.clock.now()));
    }
    if (url.pathname === '/auth/v1/user') {
      const sub = subject(req.headers.authorization);
      return sub ? send(200, user(sub, s.clock.now())) : send(401, { msg: 'signed out' });
    }
    if (url.pathname === '/auth/v1/logout') return send(204, {});
    // The pretend App Store of the Phone check (apps/mobile vendors/revenuecat.ts): what was paid for, and by whom.
    if (url.pathname === '/dev/store') {
      const who = url.searchParams.get('user') ?? '';
      const what = url.searchParams.get('what');
      if (what === 'item') s.store.payItem(who);
      if (what === 'plus') s.store.subscribe(who);
      return send(200, { ok: true });
    }
    if (url.pathname === '/dev/advance') {
      offsetMs += Number(url.searchParams.get('hours') ?? 0) * 3600 * 1000;
      s.clock.set(systemClock.now().getTime() + offsetMs);
      return send(200, { now: s.clock.now() });
    }
    if (url.pathname === '/dev/as') {
      const token = await s.person(url.searchParams.get('user')!);
      const r = await s.call(req.method === 'GET' ? 'GET' : 'POST', url.searchParams.get('path')!, { token, body });
      return send(r.status, r.body);
    }
    if (url.pathname.startsWith('/functions/v1/api/')) {
      const sub = subject(req.headers.authorization);
      const r = await s.call(req.method ?? 'GET', url.pathname.replace('/functions/v1/api', ''), { token: sub ? `user:${sub}` : undefined, body });
      return send(r.status, r.body);
    }
    let path = normalize(url.pathname).replace(/^(\.\.[/\\])+/, '');
    if (path.endsWith('/')) path += 'index.html';
    try {
      const data = await readFile(join(PUBLIC, path));
      res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  server.listen(Number(process.env.PORT ?? 8787), () => console.log('http://localhost:8787/start/'));
}
void main();

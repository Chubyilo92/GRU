import postgres from 'npm:postgres@3.4.11';
import { createClient } from 'npm:@supabase/supabase-js@2.120.1';
import { handle } from './handler.ts';
import { createAppleTokens } from './apple.ts';
import { createRevenueCat } from './revenuecat.ts';
import { createReviewer } from './reviewer.ts';
import { createSes } from './ses.ts';
import type { Db, ServerDeps, Sql } from './ports.ts';

/**
 * Deno entry point (Supabase Edge Functions). All logic lives in handler.ts and groups.ts; this file only plugs the
 * real services into the ports (ARCHITECTURE-RULES 3). Environment: SUPABASE_URL, SUPABASE_ANON_KEY,
 * SUPABASE_SERVICE_ROLE_KEY and SUPABASE_DB_URL are provided by Supabase; APPLE_*, TURNSTILE_SECRET and REVENUECAT_* are set by
 * the "Deploy backend" workflow.
 */
declare const Deno: {
  serve(handler: (request: Request) => Response | Promise<Response>): unknown;
  env: { get(name: string): string | undefined };
};

const env = (name: string) => Deno.env.get(name) ?? '';

const pg = postgres(env('SUPABASE_DB_URL'), { prepare: false, max: 3, idle_timeout: 20 });

function asSql(conn: { unsafe: (text: string, params?: unknown[]) => Promise<unknown> }): Sql {
  return {
    async query<T>(text: string, params: unknown[] = []) {
      return (await conn.unsafe(text, params as never[])) as unknown as T[];
    },
  };
}

const db: Db = {
  ...asSql(pg as never),
  transaction: (fn) => pg.begin((tx) => fn(asSql(tx as never))) as never,
};

const supabaseUrl = env('SUPABASE_URL');
const authClient = createClient(supabaseUrl, env('SUPABASE_ANON_KEY'), { auth: { persistSession: false } });
const adminKey = env('SUPABASE_SERVICE_ROLE_KEY');
const admin = adminKey ? createClient(supabaseUrl, adminKey, { auth: { persistSession: false } }) : null;

const VOICE_BUCKET = 'voice-notes';

interface KlipyFile {
  url?: string;
  width?: number;
  height?: number;
}
interface KlipyItem {
  id?: number | string;
  slug?: string;
  file?: Record<string, { webp?: KlipyFile; gif?: KlipyFile } | undefined>;
}

function randomInt(n: number): number {
  // Unbiased: reject values that would make some results more likely.
  const limit = Math.floor(0x100000000 / n) * n;
  const buf = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buf);
    if (buf[0]! < limit) return buf[0]! % n;
  }
}

const ses = createSes({ accessKeyId: env('AWS_ACCESS_KEY_ID'), secretAccessKey: env('AWS_SECRET_ACCESS_KEY'), region: env('AWS_REGION') || 'eu-west-2', from: env('SES_FROM') || 'info@grumani.app', to: env('SES_TO') || 'info@grumani.app' });

const deps: ServerDeps = {
  db,
  randomInt,
  auth: {
    async verify(token) {
      const { data, error } = await authClient.auth.getClaims(token);
      if (error || !data?.claims?.sub) return null;
      const claims = data.claims as { sub: string; is_anonymous?: boolean; app_metadata?: { providers?: string[] } };
      return {
        userId: claims.sub,
        isAnonymous: claims.is_anonymous === true,
        providers: claims.app_metadata?.providers ?? [],
      };
    },
  },
  authAdmin: {
    async deleteUser(userId) {
      if (admin) {
        const { error } = await admin.auth.admin.deleteUser(userId);
        if (!error) return;
      }
      await db.query('delete from auth.users where id = $1', [userId]);
    },
    // Dev tools (M4a): a sign-in nobody uses, with an address on our own domain that receives no mail.
    async createTestUser() {
      if (!admin) throw new Error('no admin key: cannot make a test user');
      const { data, error } = await admin.auth.admin.createUser({ email: `test-member-${crypto.randomUUID()}@dev.grumani.app`, email_confirm: true });
      if (error || !data.user) throw new Error(`could not make a test user: ${error?.message ?? 'no user'}`);
      return data.user.id;
    },
  },
  alerts: {
    // The run is also written to job_runs, and the "Day close watch" on GitHub opens an issue (which emails the
    // owner) when /v1/jobs/status is not ok. Once SES is set up (M7) the alert is also emailed to the support inbox.
    async send(subject, body) {
      // Only the subject goes to the server log: a body can quote a reported message, and logs never hold chat text
      // (M7 security pass). The detail is in job_runs and in the email.
      console.error(`ALERT: ${subject}`);
      if (ses) await ses.send({ subject, body, replyTo: null });
    },
  },
  // Contact us (M7): mail to info@grumani.app through SES. Without the keys it throws and the form says so.
  mailer: {
    async send(mail) {
      if (!ses) throw new Error('no SES keys: mail cannot be sent');
      await ses.send(mail);
    },
  },
  // Reports are looked at by the owner (30 Dec): emailed with a link, decided on grumani.app/review. An AI takes
  // over only if its key is ever set ("if it grows").
  reviewer: env('REVIEW_API_KEY') ? createReviewer({ apiKey: env('REVIEW_API_KEY') }) : null,
  // Klipy (M6a). Version and last checked: docs.klipy.com "GIFs search API", 27 Dec 2026 (content_filter off, low,
  // medium, high; per_page 8 to 50). An empty search shows what is trending. Anything unexpected throws: fail open.
  gifs: {
    async search(query, options) {
      const key = env('KLIPY_API_KEY');
      if (!key) throw new Error('no Klipy key');
      const params = new URLSearchParams({ per_page: String(options.perPage), content_filter: options.contentFilter, customer_id: options.customerId, format_filter: 'webp,gif' });
      if (query) params.set('q', query);
      const res = await fetch(`https://api.klipy.com/api/v1/${key}/gifs/${query ? 'search' : 'trending'}?${params}`, { signal: AbortSignal.timeout(6000) });
      if (!res.ok) throw new Error(`Klipy answered ${res.status}`);
      const body = (await res.json()) as { result?: boolean; data?: { data?: KlipyItem[] } };
      if (!body.result || !Array.isArray(body.data?.data)) throw new Error('Klipy answered in a shape we do not know');
      return body.data.data.map((item) => {
        const small = item.file?.sm?.webp ?? item.file?.sm?.gif ?? item.file?.md?.webp ?? item.file?.md?.gif ?? item.file?.xs?.webp ?? item.file?.xs?.gif;
        return { id: String(item.slug ?? item.id ?? ''), preview: small?.url ?? '', width: small?.width ?? null, height: small?.height ?? null };
      });
    },
  },
  // Expo's push service (M6a): at most 100 messages a request; nothing here ever throws into a route.
  push: {
    async send(messages) {
      const headers: Record<string, string> = { 'content-type': 'application/json', accept: 'application/json' };
      if (env('EXPO_ACCESS_TOKEN')) headers.authorization = `Bearer ${env('EXPO_ACCESS_TOKEN')}`;
      for (let i = 0; i < messages.length; i += 100) {
        const batch = messages.slice(i, i + 100).map((m) => ({ to: m.to, title: m.title, body: m.body, data: m.data, sound: 'default' }));
        const res = await fetch('https://exp.host/--/api/v2/push/send', { method: 'POST', headers, body: JSON.stringify(batch) });
        if (!res.ok) throw new Error(`Expo push answered ${res.status}`);
      }
    },
  },
  // Voice notes (M6a): a private bucket; only these signed, short-lived addresses ever reach a phone.
  voices: {
    async uploadUrl(path) {
      if (!admin) return null;
      const { data, error } = await admin.storage.from(VOICE_BUCKET).createSignedUploadUrl(path);
      return error || !data ? null : data.signedUrl;
    },
    async playUrl(path) {
      if (!admin) return null;
      const { data, error } = await admin.storage.from(VOICE_BUCKET).createSignedUrl(path, 3600);
      return error || !data ? null : data.signedUrl;
    },
    async remove(paths) {
      if (!admin) throw new Error('no admin key: cannot delete voice notes');
      const { error } = await admin.storage.from(VOICE_BUCKET).remove(paths);
      if (error) throw new Error(`could not delete voice notes: ${error.message}`);
    },
  },
  store: createRevenueCat({ secretKey: env('REVENUECAT_SECRET_KEY'), webhookSecret: env('REVENUECAT_WEBHOOK_SECRET') }),
  apple: createAppleTokens({
    teamId: env('APPLE_TEAM_ID'),
    keyId: env('APPLE_KEY_ID'),
    privateKey: env('APPLE_PRIVATE_KEY'),
    bundleId: env('APPLE_BUNDLE_ID') || 'app.grumani',
    servicesId: env('APPLE_SERVICES_ID') || null,
  }),
  botCheck: {
    async verify(token, address) {
      const secret = env('TURNSTILE_SECRET');
      // Until the web page exists (M3) there is no bot-check key; the route stays rate limited per address.
      if (!secret) return token.length > 0;
      const form = new URLSearchParams({ secret, response: token });
      if (address) form.set('remoteip', address);
      try {
        const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
        const body = (await res.json()) as { success?: boolean };
        return body.success === true;
      } catch {
        return false;
      }
    },
  },
};

Deno.serve((request) => handle(request, undefined, deps));

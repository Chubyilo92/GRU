// Sets up and updates the live Supabase project from GitHub Actions, using only the Supabase access token
// (no database password): applies new migrations, sets the Edge Function secrets, switches on the sign-in
// providers and prints the public (publishable) key. Run by .github/workflows/backend-deploy.yml.
//
//   node scripts/supabase-deploy.mjs migrations|google-check|auth|secrets|settings|publishable-key
//
// Needs SUPABASE_ACCESS_TOKEN; `auth` also needs APPLE_PRIVATE_KEY and GOOGLE_CLIENT_SECRET; `secrets` needs
// APPLE_PRIVATE_KEY. Public ids come from backend/project.json. Management API checked 15 Dec 2026.
import { readFileSync, readdirSync } from 'node:fs';
import { createPrivateKey, sign } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const project = JSON.parse(readFileSync(resolve(root, 'backend/project.json'), 'utf8'));
const ref = project.supabase.projectRef;
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!token) throw new Error('SUPABASE_ACCESS_TOKEN is missing (GitHub secret)');
const api = `https://api.supabase.com/v1/projects/${ref}`;

async function call(method, path, body) {
  const res = await fetch(`${api}${path}`, {
    method,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} failed (${res.status}): ${text.slice(0, 500)}`);
  return text ? JSON.parse(text) : null;
}

const sql = (query) => call('POST', '/database/query', { query });

async function migrations() {
  await sql(`create schema if not exists supabase_migrations;
             create table if not exists supabase_migrations.schema_migrations (version text primary key, name text, statements text[])`);
  const done = new Set((await sql('select version from supabase_migrations.schema_migrations')).map((r) => r.version));
  const dir = resolve(root, 'backend/supabase/migrations');
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    const version = file.split('_')[0];
    if (done.has(version)) {
      console.log(`already applied: ${file}`);
      continue;
    }
    const body = readFileSync(resolve(dir, file), 'utf8');
    // One request = one transaction: the migration and its record land together or not at all.
    await sql(`begin;\n${body}\n;insert into supabase_migrations.schema_migrations (version, name) values ('${version}', '${file.replace(/'/g, "''")}');\ncommit;`);
    console.log(`applied: ${file}`);
  }
}

/** Apple's client secret for the web flow (Android): an ES256 JWT, valid for at most 6 months. */
function appleClientSecret() {
  const pem = (process.env.APPLE_PRIVATE_KEY ?? '').replace(/\\n/g, '\n');
  if (!pem.includes('PRIVATE KEY')) throw new Error('APPLE_PRIVATE_KEY is missing or not a .p8 key');
  const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const header = b64({ alg: 'ES256', kid: project.apple.signInKeyId });
  const claims = b64({ iss: project.apple.teamId, iat: now, exp: now + 150 * 24 * 3600, aud: 'https://appleid.apple.com', sub: project.apple.servicesId });
  const signature = sign('sha256', Buffer.from(`${header}.${claims}`), { key: createPrivateKey(pem), dsaEncoding: 'ieee-p1363' });
  return `${header}.${claims}.${signature.toString('base64url')}`;
}

/**
 * Asks Google whether the client secret is right, with a made-up sign-in code: "invalid_grant" means only the code was
 * refused, "invalid_client" means the secret is wrong (24 Dec: a wrong one broke every Google backup, unnoticed).
 */
async function checkGoogle(secret) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code: 'not-a-real-code',
      client_id: project.google.webClientId,
      client_secret: secret,
      redirect_uri: `https://${ref}.supabase.co/auth/v1/callback`,
      grant_type: 'authorization_code',
    }),
  });
  const { error } = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
  if (error === 'invalid_client') throw new Error('Google says GOOGLE_CLIENT_SECRET is wrong: make a new one in Google Cloud and save it as the GitHub secret');
  console.log(`Google accepts the client secret (it answered "${error}" to a made-up code, as it should)`);
}

async function auth() {
  const google = process.env.GOOGLE_CLIENT_SECRET;
  if (!google) throw new Error('GOOGLE_CLIENT_SECRET is missing (GitHub secret)');
  await checkGoogle(google);
  await call('PATCH', '/config/auth', {
    site_url: 'https://grumani.app',
    uri_allow_list: `${project.app.authRedirect},grumani://**`,
    external_anonymous_users_enabled: true,
    security_manual_linking_enabled: true,
    external_apple_enabled: true,
    // Native iPhone sign-in uses the bundle id; the web flow (Android) uses the Services ID.
    external_apple_client_id: `${project.apple.bundleId},${project.apple.servicesId}`,
    external_apple_secret: appleClientSecret(),
    external_google_enabled: true,
    external_google_client_id: project.google.webClientId,
    external_google_secret: google,
  });
  const now = await call('GET', '/config/auth');
  const check = {
    anonymous: now.external_anonymous_users_enabled,
    manualLinking: now.security_manual_linking_enabled,
    apple: now.external_apple_enabled,
    google: now.external_google_enabled,
  };
  console.log('auth settings now:', JSON.stringify(check));
  if (Object.values(check).some((v) => v !== true)) throw new Error('An auth setting did not stick');
}

// Optional secrets, sent once the owner has added them on GitHub: RevenueCat (M5) and Klipy (M6a, GIF search).
const REVENUECAT = ['REVENUECAT_SECRET_KEY', 'REVENUECAT_WEBHOOK_SECRET', 'KLIPY_API_KEY', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY'].filter((name) => process.env[name]);

async function secrets() {
  await call('POST', '/secrets', [
    { name: 'APPLE_TEAM_ID', value: project.apple.teamId },
    { name: 'APPLE_KEY_ID', value: project.apple.signInKeyId },
    { name: 'APPLE_BUNDLE_ID', value: project.apple.bundleId },
    { name: 'APPLE_SERVICES_ID', value: project.apple.servicesId },
    { name: 'APPLE_PRIVATE_KEY', value: (process.env.APPLE_PRIVATE_KEY ?? '').replace(/\\n/g, '\n') },
    // Cloudflare Turnstile (web bot check); only sent once the owner has added the GitHub secret.
    ...(process.env.TURNSTILE_SECRET ? [{ name: 'TURNSTILE_SECRET', value: process.env.TURNSTILE_SECRET }] : []),
    // RevenueCat (M5), once the owner has added the two GitHub secrets: until then buying with money stays off.
    ...REVENUECAT.map((name) => ({ name, value: process.env[name] })),
  ]);
  console.log('Edge Function secrets set (names only): APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_BUNDLE_ID, APPLE_SERVICES_ID, APPLE_PRIVATE_KEY' + (process.env.TURNSTILE_SECRET ? ', TURNSTILE_SECRET' : '') + REVENUECAT.map((n) => `, ${n}`).join(''));
}

/** The publishable key is public (it ships inside the app); printed so it can be put in eas.json. */
async function publishableKey() {
  const keys = await call('GET', '/api-keys?reveal=false');
  const key = keys.find((k) => k.type === 'publishable') ?? keys.find((k) => k.name === 'anon');
  if (!key) throw new Error('No publishable key found');
  console.log(`PUBLISHABLE_KEY=${key.api_key}`);
}

/**
 * Where the scheduler knocks for the 4am day close (M4a): the database calls the Edge Function every 15 minutes with
 * its own secret (made by the migration, never leaves the database). Only the address is set here.
 */
async function settings() {
  const url = `${project.supabase.url}/functions/v1/api`;
  await sql(`insert into public.server_settings (key, value) values ('function_url', '${url.replace(/'/g, "''")}')
             on conflict (key) do update set value = excluded.value`);
  // M6a: the private place for voice notes (only the server hands out short-lived addresses to it).
  // Storage itself refuses anything over 3 MB (config.chat.voiceNoteMaxBytes) or that is not sound.
  await sql(`insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('voice-notes', 'voice-notes', false, 3000000, array['audio/mp4', 'audio/m4a', 'audio/x-m4a', 'audio/aac', 'audio/mpeg'])
             on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types`);
  const jobs = await sql(`select jobname, schedule from cron.job where jobname like 'grumani-%' order by jobname`);
  console.log('server settings set: function_url. Scheduled jobs:', JSON.stringify(jobs));
}

/**
 * M6a: asks Klipy one search with the key, the way the server does, and says only whether the answer has the shape
 * the server reads (never the key). It never fails the deploy: GIF search fails open in the app anyway.
 */
async function klipyCheck() {
  const key = process.env.KLIPY_API_KEY;
  if (!key) return console.log('Klipy: no KLIPY_API_KEY secret yet, GIF search stays off.');
  try {
    const res = await fetch(`https://api.klipy.com/api/v1/${key}/gifs/search?q=hello&per_page=8&content_filter=high&customer_id=deploy-check&format_filter=webp,gif`);
    const body = await res.json().catch(() => null);
    const items = body?.data?.data;
    const first = Array.isArray(items) ? items[0] : null;
    const small = first?.file?.sm?.webp ?? first?.file?.sm?.gif ?? first?.file?.md?.webp ?? first?.file?.md?.gif;
    console.log(`Klipy: status ${res.status}, result ${body?.result}, items ${Array.isArray(items) ? items.length : 'none'}, id ${first?.slug || first?.id ? 'yes' : 'NO'}, small picture ${small?.url ? new URL(small.url).hostname : 'NOT FOUND'}; item keys: ${first ? Object.keys(first).join(',') : '-'}; file keys: ${first?.file ? Object.keys(first.file).join(',') : '-'}`);
  } catch (e) {
    console.log(`Klipy: could not be asked (${e instanceof Error ? e.message : e})`);
  }
}

const steps = { migrations, 'google-check': () => checkGoogle(process.env.GOOGLE_CLIENT_SECRET ?? ''), auth, secrets, settings, 'publishable-key': publishableKey, 'klipy-check': klipyCheck };
const step = steps[process.argv[2]];
if (!step) throw new Error(`Unknown step. Use one of: ${Object.keys(steps).join(', ')}`);
await step();

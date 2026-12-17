// Bundles the web build page (apps/web/src/main.ts) into apps/web/public/start/app.js (01 Flows 1 and 3).
// The website's first screen (public/index.html) needs no JavaScript; this file loads only on /start/ and invite links.
// The public ids come from backend/project.json (none is a secret).
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const project = JSON.parse(readFileSync(resolve(here, '../../backend/project.json'), 'utf8'));
// WEB_DEV=1: a copy for apps/web/dev-server.ts (screenshots against the real API code on an in-memory database).
const dev = process.env.WEB_DEV === '1';
const result = await build({
  entryPoints: [resolve(here, 'src/main.ts')],
  outfile: resolve(here, 'public/start/app.js'),
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020', 'safari15'],
  legalComments: 'none',
  metafile: true,
  define: {
    SUPABASE_URL: JSON.stringify(dev ? '' : project.supabase.url),
    SUPABASE_KEY: JSON.stringify(project.supabase.publishableKey),
    TURNSTILE_SITE_KEY: JSON.stringify(dev ? 'dev' : project.cloudflare.turnstileSiteKey),
  },
  alias: {
    '@grumani/config': resolve(here, '../../packages/config/src/index.ts'),
    '@grumani/core': resolve(here, '../../packages/core/src/index.ts'),
    '@grumani/api': resolve(here, '../../packages/api/src/index.ts'),
  },
});
const bytes = Object.values(result.metafile.outputs)[0].bytes;
console.log(`apps/web/public/start/app.js: ${(bytes / 1024).toFixed(0)} KB`);

/**
 * Plays "phone 1" for the owner when he has only one phone with him: a new invisible account starts a group
 * on the live server and prints its invite code, so the other phone can join with "Enter a code".
 * Run by the "Make a test group" GitHub workflow. Inputs (env): GROUP_NAME, NICKNAME, GROUP_SIZE.
 */
import { createClient } from '@supabase/supabase-js';
import { createApiClient } from '@grumani/api';
import { readFileSync } from 'node:fs';

const project = JSON.parse(readFileSync('backend/project.json', 'utf8'));
const url: string = project.supabase.url;
const key = process.env.PUBLISHABLE_KEY ?? '';

async function main() {
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.session) throw new Error(`anonymous sign-in failed: ${error?.message}`);
  const token = data.session.access_token;
  const api = createApiClient({ baseUrl: `${url}/functions/v1/api`, fetch: fetch as never, headers: { apikey: key }, getToken: async () => token });
  const group = await api.createGroup({
    nickname: process.env.NICKNAME || 'Phone1',
    groupName: process.env.GROUP_NAME || 'Test group',
    groupSize: Number(process.env.GROUP_SIZE || 5),
    timezone: 'Europe/London',
  });
  console.log(JSON.stringify(group, null, 2));
}

void main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});

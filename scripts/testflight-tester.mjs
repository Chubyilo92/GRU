// Adds a person to Grumani's TestFlight, or sends their TestFlight invitation again (owner, 19 Dec).
// Uses the App Store Connect API key the iPhone builds already use (GitHub secret ASC_PRIVATE_KEY); ids come from
// backend/project.json and apps/mobile/eas.json (none is a secret). Run by .github/workflows/testflight-tester.yml.
//
//   TESTER_EMAIL=someone@example.com node scripts/testflight-tester.mjs
//
// Internal testers (no Apple review, every build at once) must be members of the App Store Connect team. So:
//   1. already a tester of this app -> the invitation is sent again;
//   2. a team member -> added to the internal TestFlight group (Apple emails the invitation);
//   3. neither -> invited to the team as a Developer (Apple emails it); once accepted, run this again for step 2.
// The repository is public, so the address is masked in the log and nothing else about any person is printed.
import { createPrivateKey, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const eas = JSON.parse(readFileSync(resolve(root, 'apps/mobile/eas.json'), 'utf8'));
const submit = Object.values(eas.submit ?? {}).map((p) => p.ios).find((ios) => ios?.ascAppId);
if (!submit) throw new Error('No ascAppId in apps/mobile/eas.json');
const appId = submit.ascAppId;
const keyId = submit.ascApiKeyId;
const issuer = submit.ascApiKeyIssuerId;
const email = (process.env.TESTER_EMAIL ?? '').trim().toLowerCase();
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('TESTER_EMAIL is missing or not an email address');
const pem = (process.env.ASC_PRIVATE_KEY ?? '').replace(/\\n/g, '\n');
if (!pem.includes('PRIVATE KEY')) throw new Error('ASC_PRIVATE_KEY is missing (GitHub secret)');

function token() {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'ES256', kid: keyId, typ: 'JWT' });
  const body = b64({ iss: issuer, iat: now, exp: now + 15 * 60, aud: 'appstoreconnect-v1' });
  const sig = sign('sha256', Buffer.from(`${head}.${body}`), { key: createPrivateKey(pem), dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${sig.toString('base64url')}`;
}

const jwt = token();
async function api(method, path, body) {
  const res = await fetch(`https://api.appstoreconnect.apple.com${path}`, {
    method,
    headers: { authorization: `Bearer ${jwt}`, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  return { ok: res.ok, status: res.status, json, error: json?.errors?.map((e) => `${e.code}: ${e.detail ?? e.title}`).join('; ') };
}
const q = encodeURIComponent;
const say = (line) => console.log(line);
const fail = (line) => {
  console.log(`::error::${line}`);
  process.exitCode = 1;
};

const groups = await api('GET', `/v1/apps/${appId}/betaGroups?limit=50`);
if (!groups.ok) throw new Error(`Could not read the TestFlight groups (${groups.status}): ${groups.error}`);
const internal = groups.json.data.filter((g) => g.attributes.isInternalGroup);
say(`TestFlight groups for the app: ${groups.json.data.length} (${internal.length} internal).`);

// 1 · Already a tester of this app: send the invitation again.
const found = await api('GET', `/v1/betaTesters?filter[email]=${q(email)}&filter[apps]=${appId}&include=betaGroups&limit=5`);
const tester = found.ok ? found.json.data[0] : null;
if (tester) {
  const inGroups = (tester.relationships?.betaGroups?.data ?? []).map((g) => groups.json.data.find((x) => x.id === g.id)?.attributes.name ?? g.id);
  say(`Already a TestFlight tester of Grumani (state: ${tester.attributes.state ?? 'unknown'}; groups: ${inGroups.join(', ') || 'none'}).`);
  if (inGroups.length === 0 && internal[0]) {
    const add = await api('POST', `/v1/betaGroups/${internal[0].id}/relationships/betaTesters`, { data: [{ type: 'betaTesters', id: tester.id }] });
    say(add.ok ? `Added to the internal group "${internal[0].attributes.name}".` : `Could not add to the internal group (${add.status}): ${add.error}`);
  }
  const again = await api('POST', '/v1/betaTesterInvitations', {
    data: { type: 'betaTesterInvitations', relationships: { app: { data: { type: 'apps', id: appId } }, betaTester: { data: { type: 'betaTesters', id: tester.id } } } },
  });
  if (again.ok) say('RESULT: TestFlight invitation sent again. Apple emails it within a few minutes.');
  else fail(`Could not resend the invitation (${again.status}): ${again.error}`);
  process.exit();
}

// 2 · A member of the App Store Connect team: add to the internal group.
const users = await api('GET', `/v1/users?filter[username]=${q(email)}&limit=5`);
const user = users.ok ? users.json.data[0] : null;
if (!users.ok) say(`Could not read the team list (${users.status}): ${users.error}`);
if (user) {
  if (!internal[0]) {
    fail('There is no internal TestFlight group for Grumani; one must be made in App Store Connect first.');
    process.exit();
  }
  const add = await api('POST', '/v1/betaTesters', {
    data: { type: 'betaTesters', attributes: { email }, relationships: { betaGroups: { data: [{ type: 'betaGroups', id: internal[0].id }] } } },
  });
  if (add.ok) say(`RESULT: added to the internal TestFlight group "${internal[0].attributes.name}". Apple emails the invitation within a few minutes.`);
  else fail(`Could not add as a tester (${add.status}): ${add.error}`);
  process.exit();
}

// 3 · Not in the team yet: invite them (or say an invitation is already waiting).
const pending = await api('GET', `/v1/userInvitations?filter[email]=${q(email)}&limit=5`);
if (pending.ok && pending.json.data.length > 0) {
  say('RESULT: an App Store Connect team invitation is already waiting for this address (from Apple, subject "You have been invited to join..."). Accept it, then run this again to be added to TestFlight.');
  process.exit();
}
const invite = await api('POST', '/v1/userInvitations', {
  data: {
    type: 'userInvitations',
    attributes: { email, firstName: process.env.TESTER_FIRST_NAME || 'Grumani', lastName: process.env.TESTER_LAST_NAME || 'Tester', roles: ['DEVELOPER'], allAppsVisible: true, provisioningAllowed: false },
  },
});
if (invite.ok) say('RESULT: invited to the App Store Connect team as a Developer. Apple emails the invitation; accept it, then run this again to be added to TestFlight.');
else fail(`Could not invite to the team (${invite.status}): ${invite.error}. The key may not be allowed to invite people; then add the person by hand in App Store Connect > Users and Access.`);

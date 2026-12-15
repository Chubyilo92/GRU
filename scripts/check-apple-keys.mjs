// Diagnostic: says whether each Apple key secret is well formed and whether Apple's App Store Connect API accepts it.
// Prints only yes/no and status codes, never key contents.
import { createPrivateKey, sign } from 'node:crypto';
const p = JSON.parse((await import('node:fs')).readFileSync('backend/project.json', 'utf8')).apple;
const b64 = (b) => Buffer.from(b).toString('base64url');
for (const name of ['ASC_PRIVATE_KEY', 'APPLE_PRIVATE_KEY']) {
  const pem = process.env[name] ?? '';
  const info = { lines: pem.trim().split('\n').length, begins: pem.trim().startsWith('-----BEGIN PRIVATE KEY-----'), ends: pem.trim().endsWith('-----END PRIVATE KEY-----') };
  let key;
  try { key = createPrivateKey(pem); info.parses = key.asymmetricKeyType + ' ' + (key.asymmetricKeyDetails?.namedCurve ?? ''); } catch (e) { info.parses = 'no: ' + e.code; }
  if (key) {
    const now = Math.floor(Date.now() / 1000);
    const h = b64(JSON.stringify({ alg: 'ES256', kid: p.appStoreConnectKeyId, typ: 'JWT' }));
    const c = b64(JSON.stringify({ iss: p.appStoreConnectIssuerId, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' }));
    const s = sign('sha256', Buffer.from(h + '.' + c), { key, dsaEncoding: 'ieee-p1363' });
    const r = await fetch('https://api.appstoreconnect.apple.com/v1/apps?limit=1', { headers: { Authorization: `Bearer ${h}.${c}.${b64(s)}` } });
    info.appStoreConnectWithKeyId_R9PGHKD2LU = r.status;
  }
  console.log(name, JSON.stringify(info));
}

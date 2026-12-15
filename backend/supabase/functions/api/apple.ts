import { SignJWT, createRemoteJWKSet, importPKCS8, jwtVerify } from 'npm:jose@6.3.1';
import type { AppleTokens } from './ports.ts';

/**
 * Sign in with Apple REST API (Deno only). Version and last checked: 15 Dec 2026 (Apple guideline 5.1.1(v),
 * TN3194: "/auth/revoke is the only way to invalidate user tokens"). The client secret is a short JWT signed with the
 * Sign in with Apple key; it is made fresh for every call, so nothing here ever expires.
 */
const APPLE = 'https://appleid.apple.com';
const jwks = createRemoteJWKSet(new URL(`${APPLE}/auth/keys`));

export function createAppleTokens(cfg: { teamId: string; keyId: string; privateKey: string; bundleId: string; servicesId: string | null }): AppleTokens {
  const configured = Boolean(cfg.teamId && cfg.keyId && cfg.privateKey);

  async function clientSecret(clientId: string): Promise<string> {
    const key = await importPKCS8(cfg.privateKey.replace(/\\n/g, '\n'), 'ES256');
    return new SignJWT({})
      .setProtectedHeader({ alg: 'ES256', kid: cfg.keyId })
      .setIssuer(cfg.teamId)
      .setSubject(clientId)
      .setAudience(APPLE)
      .setIssuedAt()
      .setExpirationTime('5m')
      .sign(key);
  }

  return {
    webClientId: cfg.servicesId,
    async exchangeCode(code) {
      if (!configured) return null;
      const form = new URLSearchParams({
        client_id: cfg.bundleId,
        client_secret: await clientSecret(cfg.bundleId),
        code,
        grant_type: 'authorization_code',
      });
      const res = await fetch(`${APPLE}/auth/token`, { method: 'POST', body: form });
      if (!res.ok) return null;
      const body = (await res.json()) as { refresh_token?: string };
      return body.refresh_token ? { refreshToken: body.refresh_token, clientId: cfg.bundleId } : null;
    },
    async revoke(refreshToken, clientId) {
      if (!configured) throw new Error('Sign in with Apple key not configured');
      const form = new URLSearchParams({
        client_id: clientId,
        client_secret: await clientSecret(clientId),
        token: refreshToken,
        token_type_hint: 'refresh_token',
      });
      const res = await fetch(`${APPLE}/auth/revoke`, { method: 'POST', body: form });
      if (!res.ok) throw new Error(`Apple revoke failed: ${res.status}`);
    },
    async readNotification(payload) {
      try {
        const audience = [cfg.bundleId, ...(cfg.servicesId ? [cfg.servicesId] : [])];
        const { payload: claims } = await jwtVerify(payload, jwks, { issuer: APPLE, audience });
        const events = typeof claims.events === 'string' ? JSON.parse(claims.events) : claims.events;
        const type = (events as { type?: string; sub?: string })?.type;
        const sub = (events as { sub?: string })?.sub;
        return type && sub ? { type, appleUserId: sub } : null;
      } catch {
        return null;
      }
    },
  };
}

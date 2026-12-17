import type { BuildView, CreateGroupRequest, GroupDetail, InvitePreview, RedeemRequest, RedeemResponse } from '@grumani/api';
import type { CardId, BuildBase } from '@grumani/config';
import type { GroupType } from '@grumani/core';

/**
 * A light /v1 client for the web page. The app's client (packages/api) checks every answer with zod, which would make
 * the page download about 400 KB more; here the types come from the same schema file and the server still checks
 * every request with it (ARCHITECTURE-RULES 6). The paths are the same table: apps/web/src/api.test.ts compares them.
 */
export class WebApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message);
  }
}

export const PATHS = {
  webGuest: ['POST', '/v1/web/guest'],
  createGroup: ['POST', '/v1/groups'],
  redeem: ['POST', '/v1/codes/redeem'],
  invite: ['GET', '/v1/invites/:id'],
  build: ['GET', '/v1/groups/:id/build'],
  setBase: ['POST', '/v1/groups/:id/build/base'],
  pick: ['POST', '/v1/groups/:id/build/pick'],
  buildDone: ['POST', '/v1/groups/:id/build/done'],
  suggestName: ['POST', '/v1/groups/:id/build/suggest'],
  voteName: ['POST', '/v1/groups/:id/build/vote'],
  groupType: ['POST', '/v1/groups/:id/build/group-type'],
  finishEarly: ['POST', '/v1/groups/:id/build/finish'],
  revealSeen: ['POST', '/v1/groups/:id/reveal-seen'],
} as const;

export function createWebApi(base: string, apikey: string, token: () => Promise<string | null>) {
  async function call<T>(name: keyof typeof PATHS, id?: string, body?: unknown): Promise<T> {
    const [method, path] = PATHS[name];
    const headers: Record<string, string> = { apikey };
    const tok = await token();
    if (tok) headers.authorization = `Bearer ${tok}`;
    if (method === 'POST') headers['content-type'] = 'application/json';
    const res = await fetch(base + path.replace(':id', encodeURIComponent(id ?? '')), { method, headers, body: method === 'POST' ? JSON.stringify(body ?? {}) : undefined });
    const json = (await res.json().catch(() => ({}))) as { error?: { code: string; message: string } };
    if (!res.ok) throw new WebApiError(json.error?.message ?? 'Request failed', res.status, json.error?.code ?? 'unknown');
    return json as T;
  }
  return {
    webGuest: (botToken: string) => call<{ personalCode: string }>('webGuest', undefined, { botToken }),
    createGroup: (b: CreateGroupRequest) => call<GroupDetail>('createGroup', undefined, b),
    redeem: (b: RedeemRequest) => call<RedeemResponse>('redeem', undefined, b),
    invite: (code: string) => call<InvitePreview>('invite', code),
    build: (id: string) => call<BuildView>('build', id),
    setBase: (id: string, base: BuildBase) => call<BuildView>('setBase', id, { base }),
    pick: (id: string, card: CardId, option: string) => call<BuildView>('pick', id, { card, option }),
    buildDone: (id: string) => call<BuildView>('buildDone', id),
    suggestName: (id: string, name: string) => call<BuildView>('suggestName', id, { name }),
    voteName: (id: string, suggestionId: string) => call<BuildView>('voteName', id, { suggestionId }),
    setGroupType: (id: string, type: GroupType | null, other?: string) => call<BuildView>('groupType', id, other === undefined ? { type } : { type, other }),
    finishEarly: (id: string) => call<BuildView>('finishEarly', id),
    revealSeen: (id: string) => call<BuildView>('revealSeen', id),
  };
}

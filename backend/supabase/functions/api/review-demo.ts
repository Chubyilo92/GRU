import type { RedeemResponse } from '../_shared/api.ts';
import { config } from '../_shared/config.ts';
import { checkNickname, normalizeCode } from '../_shared/groups.ts';
import { devOthers, devSeed, devTalk } from './care.ts';
import { devShop } from './shop.ts';
import type { ServerDeps } from './ports.ts';

/**
 * The store reviewers' group (M7; owner, 30 Dec: "yes allow one for testing, we need to avoid unwarranted
 * rejections"). A reviewer alone on day 0 cannot see the shop, the purchases, the chat, report, block or rescue, so
 * the review notes give them one code. Typed under "I was invited", it makes that person their own ready-made group:
 * Sam on day 10 with the shop open, four pretend members, messages in the chat and points to spend. It is the only
 * pretend group that can be made once the test tools are off, and only with the code kept in the server's settings
 * (`review_code`); with no code set, this does nothing at all.
 */
export const REVIEW_GROUP_NAME = 'The Lads';

export async function reviewDemo(deps: ServerDeps, userId: string, body: { code: string; nickname?: string }, timezone: string | null, now: Date): Promise<RedeemResponse | null> {
  const key = (await deps.db.query<{ value: string }>(`select value from public.server_settings where key = 'review_code'`))[0]?.value;
  if (!key || normalizeCode(body.code) !== normalizeCode(key)) return null;
  // Like any invite: first what the group is, then the nickname.
  if (body.nickname === undefined) return { result: 'preview', groupId: '00000000-0000-4000-8000-000000000000', groupName: REVIEW_GROUP_NAME, memberCount: 4, maxMembers: config.groups.maxMembers };
  const nickname = checkNickname(body.nickname);
  if (!nickname.ok) return { result: 'invalid' };
  await deps.db.query('update public.users set nickname = $2 where id = $1', [userId, nickname.value]);
  const care = await devSeed(deps, userId, timezone ?? undefined, now, 5, true, REVIEW_GROUP_NAME);
  const groupId = care.groupId;
  const fresh = (await deps.db.query<{ sam_day: number }>('select sam_day from public.groups where id = $1', [groupId]))[0];
  // Only the first time: day 10, points, the others' messages and today's jobs done by the others.
  const first = Boolean(fresh && Number(fresh.sam_day) < 10);
  if (first) {
    await devShop(deps, userId, groupId, now, true);
    await devTalk(deps, userId, groupId, now, true);
    await devOthers(deps, userId, groupId, now, true).catch(() => null); // before 7am there is nothing to do yet
  }
  return { result: 'joined', groupId, alreadyMember: !first };
}

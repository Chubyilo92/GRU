import { config } from '@grumani/config';

/**
 * Identity and groups: the rules (M2). GRUMANI.md section 5, BLUEPRINT sections 5 and 6, 01 sections 2, 3b and 3c,
 * 02 section 4. Pure functions only: no clock, no network, no database. The Edge Function runs this same file
 * (copied by scripts/sync-edge-shared.mjs), so the phone, the web page and the server can never disagree.
 *
 * This file must stay self-contained (no relative imports): the copy for the server has to work on its own.
 */

// ---------------------------------------------------------------------------------------------------------------
// State machines (BLUEPRINT 6)
// ---------------------------------------------------------------------------------------------------------------

export const GROUP_STATES = ['building', 'born', 'active', 'archived'] as const;
export type GroupState = (typeof GROUP_STATES)[number];
export type GroupEvent = 'birth' | 'start_days' | 'delete';

/**
 * Group: building -> born -> active -> archived (creator deletes). Never goes backwards.
 * Returns the new state, or null when the event is not allowed from this state.
 */
export function nextGroupState(from: GroupState, event: GroupEvent): GroupState | null {
  if (from === 'archived') return null;
  switch (event) {
    case 'birth':
      return from === 'building' ? 'born' : null;
    case 'start_days':
      return from === 'born' ? 'active' : null;
    case 'delete':
      return 'archived';
  }
}

export const MEMBER_STATES = ['guest', 'installed', 'active', 'away', 'left', 'removed'] as const;
export type MemberState = (typeof MEMBER_STATES)[number];
export type MemberEvent = 'install' | 'start' | 'go_away' | 'come_back' | 'leave' | 'remove' | 'rejoin_app' | 'rejoin_web';

/** Member states that count as "in the group" (they see it, they count towards the 12 and the 10). */
export const IN_GROUP_STATES: readonly MemberState[] = ['guest', 'installed', 'active', 'away'];

export function isInGroup(state: MemberState): boolean {
  return IN_GROUP_STATES.includes(state);
}

/**
 * Member: guest (web only) -> installed (has the app) -> active <-> away -> left. `removed` is a creator action on
 * anyone in the group. A person who left may come back with the link; a removed person may not (GRUMANI 5).
 */
export function nextMemberState(from: MemberState, event: MemberEvent): MemberState | null {
  switch (event) {
    case 'install':
      return from === 'guest' ? 'installed' : null;
    case 'start':
      return from === 'installed' ? 'active' : null;
    case 'go_away':
      // M4a: a web guest is on the rota too, so one who never gets the app goes away like anyone else.
      return from === 'active' || from === 'guest' ? 'away' : null;
    case 'come_back':
      return from === 'away' ? 'active' : null;
    case 'leave':
      return isInGroup(from) ? 'left' : null;
    case 'remove':
      return isInGroup(from) ? 'removed' : null;
    case 'rejoin_app':
      return from === 'left' ? 'installed' : null;
    case 'rejoin_web':
      return from === 'left' ? 'guest' : null;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Codes: invite codes (8) and personal codes (5)
// ---------------------------------------------------------------------------------------------------------------

export type CodeKind = 'invite' | 'personal';

/** Upper-case, and drop spaces, dashes and anything else a person might type or paste around a code. */
export function normalizeCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Which kind of code this is, or null if it cannot be one (wrong length or a confusing character). */
export function classifyCode(input: string): CodeKind | null {
  const code = normalizeCode(input);
  const alphabet = config.identity.codeAlphabet;
  for (const ch of code) if (!alphabet.includes(ch)) return null;
  if (code.length === config.identity.inviteCodeLength) return 'invite';
  if (code.length === config.identity.personalCodeLength) return 'personal';
  return null;
}

/** A new code. `randomInt(n)` returns a whole number from 0 to n-1 (the server passes a cryptographic one). */
export function generateCode(kind: CodeKind, randomInt: (n: number) => number): string {
  const length = kind === 'invite' ? config.identity.inviteCodeLength : config.identity.personalCodeLength;
  const alphabet = config.identity.codeAlphabet;
  let out = '';
  for (let i = 0; i < length; i++) out += alphabet[randomInt(alphabet.length)];
  return out;
}

/** Guess limits: too many wrong codes in the window from one person or one network address. */
export function tooManyWrongGuesses(wrongByPerson: number, wrongByAddress: number): boolean {
  return (
    wrongByPerson >= config.identity.wrongCodeGuessesPerPerson ||
    wrongByAddress >= config.identity.wrongCodeGuessesPerAddress
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Names
// ---------------------------------------------------------------------------------------------------------------

export type NameCheck = { ok: true; value: string } | { ok: false; reason: 'empty' | 'too_long' };

/** Nickname: required, trimmed, single spaces. */
export function checkNickname(input: string): NameCheck {
  const value = input.trim().replace(/\s+/g, ' ');
  if (!value) return { ok: false, reason: 'empty' };
  if ([...value].length > config.identity.nicknameMaxLength) return { ok: false, reason: 'too_long' };
  return { ok: true, value };
}

/** 01 section 3b.6: the same nickname twice in a group (ignoring case). */
export function nicknameTaken(nickname: string, others: readonly string[]): boolean {
  const n = nickname.trim().toLocaleLowerCase();
  return others.some((o) => o.trim().toLocaleLowerCase() === n);
}

/** Group name: optional; empty means "[creator's name]'s group" (01 section 2). Up to 30 characters (02 section 4). */
export function groupNameOrDefault(input: string | undefined | null, creatorNickname: string): NameCheck {
  const value = (input ?? '').trim().replace(/\s+/g, ' ');
  if (!value) return { ok: true, value: `${creatorNickname}'s group` };
  if ([...value].length > config.identity.groupNameMaxLength) return { ok: false, reason: 'too_long' };
  return { ok: true, value };
}

/** Rename by the creator: required, up to 30 characters. */
export function checkGroupName(input: string): NameCheck {
  const value = input.trim().replace(/\s+/g, ' ');
  if (!value) return { ok: false, reason: 'empty' };
  if ([...value].length > config.identity.groupNameMaxLength) return { ok: false, reason: 'too_long' };
  return { ok: true, value };
}

/** "How many of you?" 1 to 12. */
export function checkGroupSize(n: number): boolean {
  return Number.isInteger(n) && n >= config.groups.minMembers && n <= config.groups.maxMembers;
}

// ---------------------------------------------------------------------------------------------------------------
// Joining (01 sections 2, 3b, 3c)
// ---------------------------------------------------------------------------------------------------------------

export type JoinRefusal =
  | 'not_found' // no group has this code
  | 'link_changed' // 3c.3: an old code after "Reset invite link"
  | 'group_deleted' // 3c.4
  | 'removed' // 3c.5: the creator removed this person
  | 'too_many_groups' // 3b.9 and 02 section 13: already in 10 groups
  | 'full'; // 3c.2: 12 members

export type JoinDecision = { ok: true; alreadyMember: boolean } | { ok: false; reason: JoinRefusal };

export interface JoinFacts {
  /** 'current' = the group's live code, 'old' = a code retired by a reset, 'unknown' = no such code. */
  code: 'current' | 'old' | 'unknown';
  groupState: GroupState | null;
  /** How many people are in the group now (in-group states only). */
  memberCount: number;
  /** This person's row in the group, if any. */
  myState: MemberState | null;
  /** How many groups this person is in now. */
  myGroupCount: number;
}

/** Every dead end is checked in this order; someone already in the group is never refused. */
export function decideJoin(f: JoinFacts): JoinDecision {
  if (f.code === 'unknown' || f.groupState === null) return { ok: false, reason: 'not_found' };
  if (f.code === 'old') return { ok: false, reason: 'link_changed' };
  if (f.groupState === 'archived') return { ok: false, reason: 'group_deleted' };
  if (f.myState === 'removed') return { ok: false, reason: 'removed' };
  if (f.myState !== null && isInGroup(f.myState)) return { ok: true, alreadyMember: true };
  if (f.myGroupCount >= config.groups.maxGroupsPerPerson) return { ok: false, reason: 'too_many_groups' };
  if (f.memberCount >= config.groups.maxMembers) return { ok: false, reason: 'full' };
  return { ok: true, alreadyMember: false };
}

/** Starting a new Grumani at 10 groups is refused (3c.6). */
export function canStartGroup(myGroupCount: number): boolean {
  return myGroupCount < config.groups.maxGroupsPerPerson;
}

// ---------------------------------------------------------------------------------------------------------------
// Roles: creator transfer, remove, leave, delete
// ---------------------------------------------------------------------------------------------------------------

export interface MemberFacts {
  userId: string;
  role: 'creator' | 'member';
  state: MemberState;
  /** ISO time they joined the group. */
  joinedAt: string;
}

/**
 * Who inherits the group when the creator leaves or deletes their account (GRUMANI 5: "the longest-active member").
 * Read as: the person who has been in the group longest, preferring people who have the app and are not away;
 * web guests only if nobody else is left. Null when nobody else is in the group.
 */
export function nextCreator(members: readonly MemberFacts[], leavingUserId: string): string | null {
  const rank: Record<MemberState, number> = { active: 0, installed: 0, away: 1, guest: 2, left: 9, removed: 9 };
  const candidates = members
    .filter((m) => m.userId !== leavingUserId && isInGroup(m.state))
    .sort((a, b) => rank[a.state] - rank[b.state] || a.joinedAt.localeCompare(b.joinedAt) || a.userId.localeCompare(b.userId));
  return candidates[0]?.userId ?? null;
}

export type GroupAction = 'remove_member' | 'reset_invite' | 'rename' | 'change_timezone' | 'delete_group' | 'leave' | 'invite';

/** Who may do what (02 section 4). Anyone in the group may invite and leave; the rest is the creator's. */
export function mayDo(action: GroupAction, me: { role: 'creator' | 'member'; state: MemberState }): boolean {
  if (!isInGroup(me.state)) return false;
  if (action === 'invite' || action === 'leave') return true;
  return me.role === 'creator';
}

/** The creator removes anyone but themselves; the person must be in the group. */
export function canRemove(me: MemberFacts, target: MemberFacts | undefined): boolean {
  if (!target || target.userId === me.userId) return false;
  return mayDo('remove_member', me) && isInGroup(target.state);
}

/** "Change the group's time zone": creator only, once ever. */
export function canChangeTimezone(me: { role: 'creator' | 'member'; state: MemberState }, alreadyChanged: boolean): boolean {
  return mayDo('change_timezone', me) && !alreadyChanged;
}

/** "Delete group" needs the group name typed exactly (ignoring outer spaces and case). */
export function deleteConfirmationMatches(typed: string, groupName: string): boolean {
  return typed.trim().toLocaleLowerCase() === groupName.trim().toLocaleLowerCase();
}

// ---------------------------------------------------------------------------------------------------------------
// Away (GRUMANI 5): 2 days with no job and no caress
// ---------------------------------------------------------------------------------------------------------------

const DAY_MS = 24 * 60 * 60 * 1000;

/** True when an active member has done no job and no caress for 2 days. `lastCareAt` falls back to when they joined. */
export function shouldGoAway(state: MemberState, lastCareAt: string, now: Date): boolean {
  if (state !== 'active') return false;
  return now.getTime() - new Date(lastCareAt).getTime() >= config.groups.awayAfterDaysWithoutJob * DAY_MS;
}

/** After 14 days away the creator is prompted "Remove?". Nobody is removed automatically. */
export function removePromptDue(state: MemberState, awaySince: string | null, now: Date): boolean {
  if (state !== 'away' || !awaySince) return false;
  return now.getTime() - new Date(awaySince).getTime() >= config.groups.removePromptAfterAwayDays * DAY_MS;
}

// ---------------------------------------------------------------------------------------------------------------
// Restoring a backup (01 section 3b.4): combine groups up to 10, newest dropped past 10
// ---------------------------------------------------------------------------------------------------------------

export interface HeldGroup {
  groupId: string;
  name: string;
  /** ISO time this person last used or joined the group. */
  lastUsedAt: string;
  /** true when the group came from the backed-up account. */
  fromBackup: boolean;
}

/**
 * Keep the groups the person used most recently, up to 10 (the drawn sheet: "We kept the 10 you used most
 * recently"). A group in both accounts counts once. Returns what is kept and the names left out.
 */
export function combineGroups(groups: readonly HeldGroup[]): { kept: HeldGroup[]; leftOut: HeldGroup[] } {
  const byId = new Map<string, HeldGroup>();
  for (const g of groups) {
    const seen = byId.get(g.groupId);
    if (!seen || g.lastUsedAt > seen.lastUsedAt) byId.set(g.groupId, seen ? { ...g, fromBackup: seen.fromBackup || g.fromBackup } : g);
  }
  const sorted = [...byId.values()].sort((a, b) => b.lastUsedAt.localeCompare(a.lastUsedAt) || a.groupId.localeCompare(b.groupId));
  const max = config.groups.maxGroupsPerPerson;
  return { kept: sorted.slice(0, max), leftOut: sorted.slice(max) };
}

// ---------------------------------------------------------------------------------------------------------------
// Cleanup job
// ---------------------------------------------------------------------------------------------------------------

/** A web guest who never linked an app account for 30 days. */
export function isAbandonedGuest(createdAt: string, linked: boolean, now: Date): boolean {
  return !linked && now.getTime() - new Date(createdAt).getTime() >= config.identity.cleanupAfterDays * DAY_MS;
}

/** A group still being built 30 days after it was created. */
export function isAbandonedUnbornGroup(state: GroupState, createdAt: string, now: Date): boolean {
  return state === 'building' && now.getTime() - new Date(createdAt).getTime() >= config.identity.cleanupAfterDays * DAY_MS;
}

// ---------------------------------------------------------------------------------------------------------------
// Age signals (TECH-COMPLIANCE 4b): what the store's age range means for this app
// ---------------------------------------------------------------------------------------------------------------

export type AgeVerdict = 'allowed' | 'too_young' | 'unknown';

/** Only a store signal whose whole range is under 13 says "too young". Anything else is allowed or unknown. */
export function ageVerdict(signal: { lowerBound: number | null; upperBound: number | null } | null): AgeVerdict {
  if (!signal) return 'unknown';
  const min = config.identity.minAgeFromStoreSignal;
  if (signal.upperBound !== null && signal.upperBound < min) return 'too_young';
  if (signal.lowerBound !== null && signal.lowerBound >= min) return 'allowed';
  return 'unknown';
}

// ---------------------------------------------------------------------------------------------------------------
// Part allowance (01 section 2): B = 12 / N rounded down, the first R = 12 mod N people take B + 1
// ---------------------------------------------------------------------------------------------------------------

export const PART_CARDS = 12;

export function partAllowance(groupSize: number): { base: number; extraFor: number } {
  const n = Math.max(1, Math.min(PART_CARDS, Math.floor(groupSize)));
  return { base: Math.floor(PART_CARDS / n), extraFor: PART_CARDS % n };
}

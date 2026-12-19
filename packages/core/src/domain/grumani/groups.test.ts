import { describe, expect, it } from 'vitest';
import { config } from '@grumani/config';
import {
  GROUP_STATES,
  MEMBER_STATES,
  ageVerdict,
  canChangeTimezone,
  canRemove,
  canStartGroup,
  checkGroupName,
  checkGroupSize,
  checkNickname,
  classifyCode,
  combineGroups,
  decideJoin,
  deleteConfirmationMatches,
  generateCode,
  groupNameOrDefault,
  isAbandonedGuest,
  isAbandonedUnbornGroup,
  mayDo,
  nextCreator,
  nextGroupState,
  nextMemberState,
  nicknameTaken,
  normalizeCode,
  removePromptDue,
  shouldGoAway,
  tooManyWrongGuesses,
  type JoinFacts,
  type MemberFacts,
} from './groups';

describe('group state machine: building -> born -> active -> archived, never backwards', () => {
  it('follows the path', () => {
    expect(nextGroupState('building', 'birth')).toBe('born');
    expect(nextGroupState('born', 'start_days')).toBe('active');
    expect(nextGroupState('active', 'delete')).toBe('archived');
  });

  it('the creator can delete the group at any stage', () => {
    for (const s of ['building', 'born', 'active'] as const) expect(nextGroupState(s, 'delete')).toBe('archived');
  });

  it('never goes backwards and never leaves archived', () => {
    expect(nextGroupState('born', 'birth')).toBeNull();
    expect(nextGroupState('active', 'birth')).toBeNull();
    expect(nextGroupState('active', 'start_days')).toBeNull();
    expect(nextGroupState('building', 'start_days')).toBeNull();
    for (const e of ['birth', 'start_days', 'delete'] as const) expect(nextGroupState('archived', e)).toBeNull();
  });

  it('matches the states the database allows', () => {
    expect([...GROUP_STATES]).toEqual(['building', 'born', 'active', 'archived']);
  });
});

describe('member state machine: guest -> installed -> active <-> away -> left; removed by the creator', () => {
  it('follows the path', () => {
    expect(nextMemberState('guest', 'install')).toBe('installed');
    expect(nextMemberState('installed', 'start')).toBe('active');
    expect(nextMemberState('active', 'go_away')).toBe('away');
    expect(nextMemberState('away', 'come_back')).toBe('active');
    expect(nextMemberState('active', 'leave')).toBe('left');
  });

  it('anyone in the group can leave or be removed', () => {
    for (const s of ['guest', 'installed', 'active', 'away'] as const) {
      expect(nextMemberState(s, 'leave')).toBe('left');
      expect(nextMemberState(s, 'remove')).toBe('removed');
    }
  });

  it('someone who left may come back; someone removed may not', () => {
    expect(nextMemberState('left', 'rejoin_app')).toBe('installed');
    expect(nextMemberState('left', 'rejoin_web')).toBe('guest');
    expect(nextMemberState('removed', 'rejoin_app')).toBeNull();
    expect(nextMemberState('removed', 'rejoin_web')).toBeNull();
  });

  it('refuses every move that is not on the path', () => {
    // M4a: a web guest on the rota who never gets the app goes away too.
    expect(nextMemberState('guest', 'go_away')).toBe('away');
    expect(nextMemberState('away', 'go_away')).toBeNull();
    expect(nextMemberState('active', 'come_back')).toBeNull();
    expect(nextMemberState('left', 'leave')).toBeNull();
    expect(nextMemberState('removed', 'remove')).toBeNull();
    expect(nextMemberState('active', 'install')).toBeNull();
  });

  it('matches the states the database allows', () => {
    expect([...MEMBER_STATES]).toEqual(['guest', 'installed', 'active', 'away', 'left', 'removed']);
  });
});

describe('codes: 8-character invite codes and 5-character personal codes, no confusing letters', () => {
  it('has no 0, O, 1, I or L', () => {
    for (const ch of '0O1IL') expect(config.identity.codeAlphabet).not.toContain(ch);
  });

  it('makes codes of the right length from the alphabet', () => {
    let i = 0;
    const seq = (n: number) => i++ % n;
    const invite = generateCode('invite', seq);
    expect(invite).toHaveLength(8);
    expect(classifyCode(invite)).toBe('invite');
    const personal = generateCode('personal', seq);
    expect(personal).toHaveLength(5);
    expect(classifyCode(personal)).toBe('personal');
  });

  it('accepts what people type: lower case, spaces and dashes', () => {
    expect(normalizeCode(' k7q-2m ')).toBe('K7Q2M');
    expect(classifyCode('k7q 2m')).toBe('personal');
    expect(classifyCode('abcd-efgh')).toBe('invite');
  });

  it('refuses the wrong length or a confusing character', () => {
    expect(classifyCode('ABC')).toBeNull();
    expect(classifyCode('ABCDEFG0')).toBeNull();
    expect(classifyCode('K7Q2O')).toBeNull();
  });

  it('guess limits: 10 wrong codes per person or 30 per address in the window', () => {
    expect(tooManyWrongGuesses(9, 29)).toBe(false);
    expect(tooManyWrongGuesses(10, 0)).toBe(true);
    expect(tooManyWrongGuesses(0, 30)).toBe(true);
  });
});

describe('names', () => {
  it('nickname is required and up to 20 characters', () => {
    expect(checkNickname('  Sara  ')).toEqual({ ok: true, value: 'Sara' });
    expect(checkNickname('   ')).toEqual({ ok: false, reason: 'empty' });
    expect(checkNickname('x'.repeat(21))).toEqual({ ok: false, reason: 'too_long' });
  });

  it('the same nickname twice in a group is spotted, whatever the case', () => {
    expect(nicknameTaken('sara', ['Mark', 'Sara'])).toBe(true);
    expect(nicknameTaken('Sara B', ['Sara'])).toBe(false);
  });

  it('an empty group name becomes "[creator]\'s group"; up to 30 characters', () => {
    expect(groupNameOrDefault('', 'Mark')).toEqual({ ok: true, value: "Mark's group" });
    expect(groupNameOrDefault(' The Lads ', 'Mark')).toEqual({ ok: true, value: 'The Lads' });
    expect(groupNameOrDefault('x'.repeat(31), 'Mark')).toEqual({ ok: false, reason: 'too_long' });
    expect(checkGroupName('')).toEqual({ ok: false, reason: 'empty' });
  });

  it('group size is 1 to 12', () => {
    expect(checkGroupSize(1)).toBe(true);
    expect(checkGroupSize(12)).toBe(true);
    expect(checkGroupSize(0)).toBe(false);
    expect(checkGroupSize(13)).toBe(false);
    expect(checkGroupSize(2.5)).toBe(false);
  });
});

describe('joining: every dead end, and nobody already in is refused', () => {
  const base: JoinFacts = { code: 'current', groupState: 'building', memberCount: 3, myState: null, myGroupCount: 0 };

  it('joins when there is room', () => {
    expect(decideJoin(base)).toEqual({ ok: true, alreadyMember: false });
  });

  it('a 13th person is "a bit late"', () => {
    expect(decideJoin({ ...base, memberCount: 12 })).toEqual({ ok: false, reason: 'full' });
  });

  it('a person in 10 groups is told to leave one', () => {
    expect(decideJoin({ ...base, myGroupCount: 10 })).toEqual({ ok: false, reason: 'too_many_groups' });
    expect(canStartGroup(9)).toBe(true);
    expect(canStartGroup(10)).toBe(false);
  });

  it('an old code after a reset, a deleted group, a removed person, an unknown code', () => {
    expect(decideJoin({ ...base, code: 'old' })).toEqual({ ok: false, reason: 'link_changed' });
    expect(decideJoin({ ...base, groupState: 'archived' })).toEqual({ ok: false, reason: 'group_deleted' });
    expect(decideJoin({ ...base, myState: 'removed' })).toEqual({ ok: false, reason: 'removed' });
    expect(decideJoin({ ...base, code: 'unknown', groupState: null })).toEqual({ ok: false, reason: 'not_found' });
  });

  it('someone already in the group is let through even when it is full or they are in 10 groups', () => {
    expect(decideJoin({ ...base, myState: 'active', memberCount: 12, myGroupCount: 10 })).toEqual({ ok: true, alreadyMember: true });
  });

  it('someone who left can come back with the link', () => {
    expect(decideJoin({ ...base, myState: 'left' })).toEqual({ ok: true, alreadyMember: false });
  });

  it('people can join after birth too, up to 12', () => {
    expect(decideJoin({ ...base, groupState: 'active' })).toEqual({ ok: true, alreadyMember: false });
  });
});

describe('roles', () => {
  const m = (userId: string, state: MemberFacts['state'], joinedAt: string, role: MemberFacts['role'] = 'member'): MemberFacts => ({
    userId,
    state,
    joinedAt,
    role,
  });

  it('the longest-active member inherits the group when the creator leaves', () => {
    const members = [
      m('creator', 'active', '2026-12-01T10:00:00Z', 'creator'),
      m('late', 'active', '2026-12-03T10:00:00Z'),
      m('early', 'active', '2026-12-02T10:00:00Z'),
    ];
    expect(nextCreator(members, 'creator')).toBe('early');
  });

  it('prefers people with the app who are not away, then away, then web guests', () => {
    const members = [
      m('creator', 'active', '2026-12-01T10:00:00Z', 'creator'),
      m('guest', 'guest', '2026-12-01T11:00:00Z'),
      m('away', 'away', '2026-12-01T12:00:00Z'),
      m('installed', 'installed', '2026-12-05T10:00:00Z'),
    ];
    expect(nextCreator(members, 'creator')).toBe('installed');
    expect(nextCreator(members.filter((x) => x.userId !== 'installed'), 'creator')).toBe('away');
    expect(nextCreator([members[0]!, members[1]!], 'creator')).toBe('guest');
  });

  it('nobody inherits when nobody else is in the group', () => {
    expect(nextCreator([m('creator', 'active', '2026-12-01T10:00:00Z', 'creator'), m('gone', 'left', '2026-11-01T10:00:00Z')], 'creator')).toBeNull();
  });

  it('anyone may invite and leave; only the creator removes, resets, renames, changes the time zone or deletes', () => {
    const member = { role: 'member' as const, state: 'active' as const };
    const creator = { role: 'creator' as const, state: 'active' as const };
    expect(mayDo('invite', member)).toBe(true);
    expect(mayDo('leave', member)).toBe(true);
    for (const a of ['remove_member', 'reset_invite', 'rename', 'change_timezone', 'delete_group'] as const) {
      expect(mayDo(a, member)).toBe(false);
      expect(mayDo(a, creator)).toBe(true);
    }
    expect(mayDo('invite', { role: 'creator', state: 'left' })).toBe(false);
  });

  it('the creator cannot remove themselves or someone already gone', () => {
    const me = m('me', 'active', '2026-12-01T10:00:00Z', 'creator');
    expect(canRemove(me, m('jon', 'away', '2026-12-02T10:00:00Z'))).toBe(true);
    expect(canRemove(me, me)).toBe(false);
    expect(canRemove(me, m('jon', 'left', '2026-12-02T10:00:00Z'))).toBe(false);
    expect(canRemove(m('jon', 'active', '2026-12-02T10:00:00Z'), me)).toBe(false);
  });

  it('the time zone changes once, ever', () => {
    expect(canChangeTimezone({ role: 'creator', state: 'active' }, false)).toBe(true);
    expect(canChangeTimezone({ role: 'creator', state: 'active' }, true)).toBe(false);
  });

  it('delete needs the group name typed', () => {
    expect(deleteConfirmationMatches(' the lads ', 'The Lads')).toBe(true);
    expect(deleteConfirmationMatches('The Lad', 'The Lads')).toBe(false);
  });
});

describe('away: 2 days with no job and no caress; "Remove?" after 14 days away', () => {
  const joined = '2026-12-01T10:00:00.000Z';
  it('marks away after exactly 2 days, not before', () => {
    expect(shouldGoAway('active', joined, new Date('2026-12-03T09:59:59.000Z'))).toBe(false);
    expect(shouldGoAway('active', joined, new Date('2026-12-03T10:00:00.000Z'))).toBe(true);
    expect(shouldGoAway('installed', joined, new Date('2026-12-30T10:00:00.000Z'))).toBe(false);
  });

  it('prompts the creator after 14 days away; never removes anyone by itself', () => {
    expect(removePromptDue('away', joined, new Date('2026-12-14T10:00:00.000Z'))).toBe(false);
    expect(removePromptDue('away', joined, new Date('2026-12-15T10:00:00.000Z'))).toBe(true);
    expect(removePromptDue('active', joined, new Date('2027-01-15T10:00:00.000Z'))).toBe(false);
  });
});

describe('restoring a backup combines groups up to 10, keeping the most recently used', () => {
  it('drops the oldest past 10 and counts a shared group once', () => {
    const groups = Array.from({ length: 12 }, (_, i) => ({
      groupId: `g${i}`,
      name: `Group ${i}`,
      lastUsedAt: `2026-12-${String(i + 1).padStart(2, '0')}T10:00:00Z`,
      fromBackup: i % 2 === 0,
    }));
    groups.push({ ...groups[11]!, fromBackup: false });
    const { kept, leftOut } = combineGroups(groups);
    expect(kept).toHaveLength(10);
    expect(leftOut.map((g) => g.name)).toEqual(['Group 1', 'Group 0']);
    expect(kept.filter((g) => g.groupId === 'g11')).toHaveLength(1);
  });
});

describe('cleanup: abandoned web guests and unborn groups after 30 days', () => {
  const created = '2026-11-01T00:00:00.000Z';
  it('removes after 30 days, never a linked guest or a born group', () => {
    expect(isAbandonedGuest(created, false, new Date('2026-11-30T23:59:00.000Z'))).toBe(false);
    expect(isAbandonedGuest(created, false, new Date('2026-12-01T00:00:00.000Z'))).toBe(true);
    expect(isAbandonedGuest(created, true, new Date('2027-01-01T00:00:00.000Z'))).toBe(false);
    expect(isAbandonedUnbornGroup('building', created, new Date('2026-12-01T00:00:00.000Z'))).toBe(true);
    expect(isAbandonedUnbornGroup('active', created, new Date('2027-12-01T00:00:00.000Z'))).toBe(false);
  });
});

describe('age signals from the store', () => {
  it('only a range wholly under 13 is too young', () => {
    expect(ageVerdict({ lowerBound: 0, upperBound: 12 })).toBe('too_young');
    expect(ageVerdict({ lowerBound: 13, upperBound: 15 })).toBe('allowed');
    expect(ageVerdict({ lowerBound: 18, upperBound: null })).toBe('allowed');
    expect(ageVerdict({ lowerBound: null, upperBound: null })).toBe('unknown');
    expect(ageVerdict(null)).toBe('unknown');
  });
});

import { partAllowance } from './groups';

describe('part allowance (01 section 2 examples)', () => {
  it('9 people: the first 3 take up to 2, the other 6 take 1', () => {
    expect(partAllowance(9)).toEqual({ base: 1, extraFor: 3 });
  });
  it('5 people: the first 2 take up to 3, the other 3 take up to 2', () => {
    expect(partAllowance(5)).toEqual({ base: 2, extraFor: 2 });
  });
  it('12 people: everyone takes 1; 1 person takes all 12', () => {
    expect(partAllowance(12)).toEqual({ base: 1, extraFor: 0 });
    expect(partAllowance(1)).toEqual({ base: 12, extraFor: 0 });
  });
});

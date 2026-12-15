import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { config } from '@grumani/config';
import { endpoints, groupDetailSchema, meSchema, redeemResponseSchema } from '@grumani/api';
import { isAbandonedGuest, isAbandonedUnbornGroup, shouldGoAway } from '@grumani/core';
import { createTestServer, type TestServer } from './server';

/**
 * M2 "Done when": the member and group state machines, row-level security, two phones create and join one group,
 * and deletion removes a test person's data. Every route runs against the real migrations on the mocked clock.
 */
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;

let s: TestServer;
beforeEach(async () => {
  s = await createTestServer();
});
afterEach(async () => {
  await s.db.close();
});

async function create(token: string, body: Partial<{ nickname: string; groupName: string; groupSize: number; timezone: string }> = {}) {
  return s.call('POST', '/v1/groups', { token, body: { nickname: 'Mark', groupName: 'The Lads', groupSize: 5, timezone: 'Europe/London', ...body } });
}

async function join(token: string, code: string, nickname = 'Sara') {
  return s.call('POST', '/v1/codes/redeem', { token, body: { code, nickname } });
}

describe('two phones create and join one group', () => {
  it('phone 1 creates, phone 2 joins with the code, both see the same two members', async () => {
    const mark = await s.person(id(1));
    const sara = await s.person(id(2));

    const created = await create(mark);
    expect(created.status).toBe(200);
    const group = groupDetailSchema.parse(created.body);
    expect(group.name).toBe('The Lads');
    expect(group.state).toBe('building');
    expect(group.role).toBe('creator');
    expect(group.inviteCode).toHaveLength(8);
    expect(group.inviteLink).toBe(`https://grumani.app/i/${group.inviteCode}`);

    // Without a nickname the code only previews the group ("What's your nickname?").
    const preview = redeemResponseSchema.parse((await s.call('POST', '/v1/codes/redeem', { token: sara, body: { code: group.inviteCode.toLowerCase() } })).body);
    expect(preview).toMatchObject({ result: 'preview', groupName: 'The Lads', memberCount: 1, maxMembers: 12 });

    const joined = redeemResponseSchema.parse((await join(sara, group.inviteCode)).body);
    expect(joined).toEqual({ result: 'joined', groupId: group.id, alreadyMember: false });

    for (const [token, me] of [[mark, 'Mark'], [sara, 'Sara']] as const) {
      const view = groupDetailSchema.parse((await s.call('GET', `/v1/groups/${group.id}`, { token })).body);
      expect(view.memberCount).toBe(2);
      expect(view.members.map((m) => m.nickname).sort()).toEqual(['Mark', 'Sara']);
      expect(view.members[0]).toMatchObject({ nickname: me, isMe: true });
      expect(view.members.find((m) => m.nickname === 'Mark')).toMatchObject({ role: 'creator', initial: 'M' });
    }
    const me = meSchema.parse((await s.call('GET', '/v1/me', { token: sara })).body);
    expect(me.groups.map((g) => g.name)).toEqual(['The Lads']);
    expect(me.nickname).toBe('Sara');
  });

  it('an empty group name becomes "[nickname]\'s group"', async () => {
    const res = await create(await s.person(id(1)), { groupName: '' });
    expect(res.body.name).toBe("Mark's group");
  });

  it('joining twice is harmless, and the same nickname twice is spotted', async () => {
    const mark = await s.person(id(1));
    const sara = await s.person(id(2));
    const g = (await create(mark)).body;
    expect((await join(sara, g.inviteCode, 'mark')).body).toEqual({ result: 'nickname_taken', nickname: 'mark' });
    await join(sara, g.inviteCode, 'Sara');
    expect((await join(sara, g.inviteCode, 'Sara')).body).toEqual({ result: 'joined', groupId: g.id, alreadyMember: true });
  });

  it('a stranger cannot open a group they are not in', async () => {
    const g = (await create(await s.person(id(1)))).body;
    const res = await s.call('GET', `/v1/groups/${g.id}`, { token: await s.person(id(9)) });
    expect(res.status).toBe(404);
  });

  it('refuses a request without a sign-in', async () => {
    expect((await s.call('GET', '/v1/me')).status).toBe(401);
  });
});

describe('the caps: 12 per group, 10 groups per person', () => {
  it('a 13th person is "a bit late to this one"', async () => {
    const g = (await create(await s.person(id(1)), { groupSize: 12 })).body;
    for (let i = 2; i <= 12; i++) expect((await join(await s.person(id(i)), g.inviteCode, `P${i}`)).body.result).toBe('joined');
    expect((await join(await s.person(id(13)), g.inviteCode, 'Late')).body).toEqual({ result: 'refused', reason: 'full', groupName: 'The Lads' });
  });

  it('a person in 10 groups cannot start or join an 11th', async () => {
    const busy = await s.person(id(1));
    for (let i = 0; i < 10; i++) expect((await create(busy, { groupName: `G${i}` })).status).toBe(200);
    const eleventh = await create(busy, { groupName: 'G10' });
    expect(eleventh.status).toBe(409);
    expect(eleventh.body.error.code).toBe('too_many_groups');
    const other = (await create(await s.person(id(2)), { groupName: 'Other' })).body;
    expect((await join(busy, other.inviteCode, 'Busy')).body).toMatchObject({ result: 'refused', reason: 'too_many_groups' });
  });

  it('the database itself refuses a 13th member even if a server bug skipped the check', async () => {
    const g = (await create(await s.person(id(1)))).body;
    for (let i = 2; i <= 12; i++) await join(await s.person(id(i)), g.inviteCode, `P${i}`);
    await s.person(id(13));
    await s.db.query('insert into public.users (id) values ($1)', [id(13)]);
    await expect(s.db.query(`insert into public.members (group_id, user_id, nickname) values ($1, $2, 'X')`, [g.id, id(13)])).rejects.toThrow(/group_full/);
  });
});

describe('invite codes: reset, removed people, deleted groups, guessing', () => {
  it('after a reset the old code says the link changed; members stay', async () => {
    const mark = await s.person(id(1));
    const g = (await create(mark)).body;
    await join(await s.person(id(2)), g.inviteCode);
    const reset = groupDetailSchema.parse((await s.call('POST', `/v1/groups/${g.id}/reset-invite`, { token: mark })).body);
    expect(reset.inviteCode).not.toBe(g.inviteCode);
    expect(reset.memberCount).toBe(2);
    expect((await join(await s.person(id(3)), g.inviteCode, 'Late')).body).toEqual({ result: 'refused', reason: 'link_changed', groupName: 'The Lads' });
    expect((await join(await s.person(id(3)), reset.inviteCode, 'Late')).body.result).toBe('joined');
  });

  it('only the creator can reset, rename, remove, change the time zone or delete', async () => {
    const mark = await s.person(id(1));
    const sara = await s.person(id(2));
    const g = (await create(mark)).body;
    await join(sara, g.inviteCode);
    for (const [path, body] of [
      ['reset-invite', {}],
      ['rename', { name: 'Mine' }],
      ['remove', { userId: id(1) }],
      ['timezone', { timezone: 'Europe/Rome' }],
      ['delete', { confirmName: 'The Lads' }],
    ] as const) {
      expect((await s.call('POST', `/v1/groups/${g.id}/${path}`, { token: sara, body })).status).toBe(403);
    }
  });

  it('someone removed cannot come back with the link and gets the one-time sheet', async () => {
    const mark = await s.person(id(1));
    const jon = await s.person(id(2));
    const g = (await create(mark)).body;
    await join(jon, g.inviteCode, 'Jon');
    expect((await s.call('POST', `/v1/groups/${g.id}/remove`, { token: mark, body: { userId: id(2) } })).status).toBe(200);
    const me = meSchema.parse((await s.call('GET', '/v1/me', { token: jon })).body);
    expect(me.groups).toEqual([]);
    expect(me.notices).toMatchObject([{ kind: 'no_longer_in', groupName: 'The Lads' }]);
    expect((await join(jon, g.inviteCode, 'Jon')).body).toEqual({ result: 'refused', reason: 'removed', groupName: null });
    await s.call('POST', `/v1/notices/${me.notices[0]!.id}/seen`, { token: jon });
    expect(meSchema.parse((await s.call('GET', '/v1/me', { token: jon })).body).notices).toEqual([]);
  });

  it('a person who left may come back with the link', async () => {
    const mark = await s.person(id(1));
    const sara = await s.person(id(2));
    const g = (await create(mark)).body;
    await join(sara, g.inviteCode);
    await s.call('POST', `/v1/groups/${g.id}/leave`, { token: sara });
    expect((await join(sara, g.inviteCode)).body.result).toBe('joined');
  });

  it('a deleted group says so; delete needs the name typed', async () => {
    const mark = await s.person(id(1));
    const sara = await s.person(id(2));
    const g = (await create(mark)).body;
    await join(sara, g.inviteCode);
    expect((await s.call('POST', `/v1/groups/${g.id}/delete`, { token: mark, body: { confirmName: 'Lads' } })).status).toBe(400);
    expect((await s.call('POST', `/v1/groups/${g.id}/delete`, { token: mark, body: { confirmName: 'the lads' } })).status).toBe(200);
    expect((await join(await s.person(id(3)), g.inviteCode, 'New')).body).toEqual({ result: 'refused', reason: 'group_deleted', groupName: 'The Lads' });
    const me = meSchema.parse((await s.call('GET', '/v1/me', { token: sara })).body);
    expect(me.groups).toEqual([]);
    expect(me.notices[0]).toMatchObject({ kind: 'no_longer_in', groupName: 'The Lads' });
  });

  it('guess limits: after 10 wrong codes in an hour, even a right code waits', async () => {
    const mark = await s.person(id(1));
    const g = (await create(mark)).body;
    const guesser = await s.person(id(2));
    for (let i = 0; i < 10; i++) expect((await join(guesser, 'ZZZZZZZZ')).body.result).toBe('refused');
    expect((await join(guesser, g.inviteCode)).body).toEqual({ result: 'too_many_guesses' });
    s.clock.advanceHours(1);
    expect((await join(guesser, g.inviteCode)).body.result).toBe('joined');
  });

  it('guess limits also count per network address', async () => {
    const g = (await create(await s.person(id(1)))).body;
    for (let i = 0; i < 30; i++) {
      await s.call('POST', '/v1/codes/redeem', { token: await s.person(id(100 + i)), address: '9.9.9.9', body: { code: 'ZZZZZZZZ', nickname: 'x' } });
    }
    const res = await s.call('POST', '/v1/codes/redeem', { token: await s.person(id(200)), address: '9.9.9.9', body: { code: g.inviteCode, nickname: 'y' } });
    expect(res.body).toEqual({ result: 'too_many_guesses' });
  });

  it('nonsense is "invalid", never a crash', async () => {
    expect((await join(await s.person(id(1)), '!!')).body).toEqual({ result: 'invalid' });
  });
});

describe('roles: the creator leaves, rename, time zone once', () => {
  it('the longest-active member inherits and gets "You\'re now in charge of [group]"', async () => {
    const mark = await s.person(id(1));
    const g = (await create(mark)).body;
    const sara = await s.person(id(2));
    await join(sara, g.inviteCode, 'Sara');
    s.clock.advanceHours(1);
    await join(await s.person(id(3)), g.inviteCode, 'Luke');
    const left = await s.call('POST', `/v1/groups/${g.id}/leave`, { token: mark });
    expect(left.body).toEqual({ ok: true, newCreatorNickname: 'Sara' });
    const me = meSchema.parse((await s.call('GET', '/v1/me', { token: sara })).body);
    expect(me.groups[0]).toMatchObject({ role: 'creator', memberCount: 2 });
    expect(me.notices[0]).toMatchObject({ kind: 'now_in_charge', groupName: 'The Lads' });
  });

  it('the last person leaving archives the group', async () => {
    const mark = await s.person(id(1));
    const g = (await create(mark)).body;
    await s.call('POST', `/v1/groups/${g.id}/leave`, { token: mark });
    expect((await join(await s.person(id(2)), g.inviteCode)).body).toMatchObject({ result: 'refused', reason: 'group_deleted' });
  });

  it('rename up to 30 characters; the time zone changes once, ever', async () => {
    const mark = await s.person(id(1));
    const g = (await create(mark)).body;
    expect((await s.call('POST', `/v1/groups/${g.id}/rename`, { token: mark, body: { name: 'x'.repeat(31) } })).status).toBe(400);
    expect((await s.call('POST', `/v1/groups/${g.id}/rename`, { token: mark, body: { name: 'Uni flat' } })).body.name).toBe('Uni flat');
    const tz = await s.call('POST', `/v1/groups/${g.id}/timezone`, { token: mark, body: { timezone: 'Europe/Rome' } });
    expect(tz.body).toMatchObject({ timezone: 'Europe/Rome', timezoneChanged: true });
    expect((await s.call('POST', `/v1/groups/${g.id}/timezone`, { token: mark, body: { timezone: 'Europe/London' } })).status).toBe(403);
    expect((await s.call('POST', `/v1/groups/${g.id}/timezone`, { token: mark, body: { timezone: 'Mars/Base' } })).status).toBe(400);
  });
});

describe('account deletion removes a test person\'s data', () => {
  it('the person fades out, the group and Grumani stay, the Apple token is revoked, every row about them goes', async () => {
    const mark = await s.person(id(1));
    const sara = await s.person(id(2));
    const g = (await create(mark)).body;
    await join(sara, g.inviteCode, 'Sara');
    // Mark backed up with Apple: the code was swapped for a revocable token.
    const markApple = `user:${id(1)}:apple`;
    expect((await s.call('POST', '/v1/account/backup', { token: markApple, body: { provider: 'apple', appleAuthorizationCode: 'code1' } })).body.backupProvider).toBe('apple');

    expect((await s.call('POST', '/v1/account/delete', { token: markApple })).status).toBe(200);
    expect(s.apple.revoked).toEqual(['refresh-code1']);
    expect(s.deletedUsers).toEqual([id(1)]);
    for (const table of ['users', 'members', 'notices', 'apple_tokens', 'guests']) {
      const col = table === 'users' ? 'id' : 'user_id';
      const rows = await s.db.query(`select 1 from public.${table} where ${col} = $1`, [id(1)]);
      expect(rows.rows, `${table} still has Mark`).toEqual([]);
    }
    expect((await s.db.query('select 1 from public.groups where creator = $1', [id(1)])).rows).toEqual([]);
    // The group stays with Sara, who is now in charge; Mark is simply gone from the list.
    const view = groupDetailSchema.parse((await s.call('GET', `/v1/groups/${g.id}`, { token: sara })).body);
    expect(view.members.map((m) => m.nickname)).toEqual(['Sara']);
    expect(view.role).toBe('creator');
  });

  it('a group with nobody else in it goes with its last person', async () => {
    const mark = await s.person(id(1));
    const g = (await create(mark)).body;
    await s.call('POST', '/v1/account/delete', { token: mark });
    expect((await s.db.query('select 1 from public.groups where id = $1', [g.id])).rows).toEqual([]);
  });

  it('deletion still goes ahead when Apple cannot revoke', async () => {
    s.deps.apple.revoke = async () => {
      throw new Error('apple down');
    };
    const mark = `user:${id(1)}:apple`;
    await s.person(id(1));
    await s.call('POST', '/v1/account/backup', { token: mark, body: { provider: 'apple', appleAuthorizationCode: 'x' } });
    expect((await s.call('POST', '/v1/account/delete', { token: mark })).status).toBe(200);
    expect(s.deletedUsers).toEqual([id(1)]);
  });

  it('Apple\'s "account-delete" notification deletes the account; "consent-revoked" stops the backup', async () => {
    await s.person(id(1));
    await s.person(id(2));
    await s.db.query(`insert into auth.identities (user_id, provider, provider_id) values ($1, 'apple', 'apple-1'), ($2, 'apple', 'apple-2')`, [id(1), id(2)]);
    await s.call('POST', '/v1/account/backup', { token: `user:${id(1)}:apple`, body: { provider: 'apple', appleAuthorizationCode: 'a' } });
    await s.call('POST', '/v1/account/backup', { token: `user:${id(2)}:apple`, body: { provider: 'apple', appleAuthorizationCode: 'b' } });
    const post = (payload: string) =>
      handleForm(s, payload);
    expect((await post('consent-revoked|apple-1')).status).toBe(200);
    expect(meSchema.parse((await s.call('GET', '/v1/me', { token: `user:${id(1)}` })).body).backupProvider).toBeNull();
    expect((await post('account-delete|apple-2')).status).toBe(200);
    expect(s.deletedUsers).toContain(id(2));
    expect((await post('garbage')).status).toBe(400);
  });
});

async function handleForm(server: TestServer, payload: string) {
  const { handle } = await import('../supabase/functions/api/handler');
  const res = await handle(
    new Request('https://project.supabase.co/api/v1/apple/notifications', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: `payload=${encodeURIComponent(payload)}`,
    }),
    () => server.clock.now(),
    server.deps,
  );
  return { status: res.status };
}

describe('backup and restore', () => {
  it('a backup only counts once the provider is really linked', async () => {
    await s.person(id(1));
    const res = await s.call('POST', '/v1/account/backup', { token: `user:${id(1)}`, body: { provider: 'google' } });
    expect(res.status).toBe(409);
    expect((await s.call('POST', '/v1/account/backup', { token: `user:${id(1)}:google`, body: { provider: 'google' } })).body.backupProvider).toBe('google');
  });

  it('signing in to a backup merges the fresh account, up to 10 groups, newest used kept', async () => {
    const backup = await s.person(id(1));
    for (let i = 0; i < 8; i++) {
      await create(backup, { groupName: `Old ${i}` });
      s.clock.advanceHours(1);
    }
    const fresh = await s.person(id(2));
    for (let i = 0; i < 3; i++) {
      await create(fresh, { groupName: `New ${i}`, nickname: 'Fresh' });
      s.clock.advanceHours(1);
    }
    const { ticket } = (await s.call('POST', '/v1/account/merge-ticket', { token: fresh })).body;
    const merged = await s.call('POST', '/v1/account/merge', { token: `user:${id(1)}:google`, body: { ticket } });
    expect(merged.status).toBe(200);
    expect(merged.body.leftOut).toEqual(['Old 0']);
    expect(s.deletedUsers).toEqual([id(2)]);
    const me = meSchema.parse((await s.call('GET', '/v1/me', { token: backup })).body);
    expect(me.groups).toHaveLength(10);
    expect(me.groups.filter((g) => g.name.startsWith('New')).every((g) => g.role === 'creator')).toBe(true);
    expect(me.notices[0]).toMatchObject({ kind: 'groups_left_out', leftOut: ['Old 0'] });
  });

  it('a merge ticket expires after 15 minutes', async () => {
    const fresh = await s.person(id(2));
    await s.person(id(1));
    const { ticket } = (await s.call('POST', '/v1/account/merge-ticket', { token: fresh })).body;
    s.clock.advance(config.identity.mergeTicketMinutes * 60 * 1000 + 1);
    expect((await s.call('POST', '/v1/account/merge', { token: `user:${id(1)}:apple`, body: { ticket } })).status).toBe(410);
  });
});

describe('web guests and personal codes', () => {
  it('a web guest needs the bot check, gets a 5-character code, and the app takes the seat with it', async () => {
    const web = await s.person(id(5));
    expect((await s.call('POST', '/v1/web/guest', { token: web, body: { botToken: 'robot' } })).status).toBe(403);
    const { personalCode } = (await s.call('POST', '/v1/web/guest', { token: web, body: { botToken: 'human' } })).body;
    expect(personalCode).toHaveLength(5);

    // M3 builds the web join; here the seat is placed as the server would place it.
    const mark = await s.person(id(1));
    const g = (await create(mark)).body;
    await s.db.query(`insert into public.members (group_id, user_id, state, nickname) values ($1, $2, 'guest', 'Sara')`, [g.id, id(5)]);

    const phone = await s.person(id(6));
    const merged = redeemResponseSchema.parse((await s.call('POST', '/v1/codes/redeem', { token: phone, body: { code: personalCode } })).body);
    expect(merged).toEqual({ result: 'merged', groupIds: [g.id], leftOut: [] });
    const view = groupDetailSchema.parse((await s.call('GET', `/v1/groups/${g.id}`, { token: phone })).body);
    expect(view.members.find((m) => m.isMe)).toMatchObject({ nickname: 'Sara', state: 'installed' });
    // Used once: someone else typing it gets nothing.
    expect((await s.call('POST', '/v1/codes/redeem', { token: await s.person(id(7)), body: { code: personalCode } })).body).toEqual({ result: 'invalid' });
  });

  it('web guests are rate limited per address', async () => {
    for (let i = 0; i < config.identity.webGuestsPerAddressPerHour; i++) {
      expect((await s.call('POST', '/v1/web/guest', { token: await s.person(id(300 + i)), address: '1.2.3.4', body: { botToken: 'human' } })).status).toBe(200);
    }
    expect((await s.call('POST', '/v1/web/guest', { token: await s.person(id(399)), address: '1.2.3.4', body: { botToken: 'human' } })).status).toBe(429);
  });
});

describe('daily maintenance: cleanup after 30 days and away after 2 days (the same rules as packages/core)', () => {
  it('removes an unborn group and an abandoned web guest at exactly 30 days, not before', async () => {
    const start = new Date('2026-11-01T00:00:00.000Z');
    await s.person(id(1));
    await s.db.query('insert into public.users (id) values ($1)', [id(1)]);
    await s.db.query(`insert into public.groups (id, creator, timezone, created_at, name) values ('${id(500)}', $1, 'Europe/London', $2, 'Unborn')`, [id(1), start.toISOString()]);
    await s.db.query(`insert into public.members (group_id, user_id, role) values ('${id(500)}', $1, 'creator')`, [id(1)]);
    await s.person(id(5));
    await s.db.query(`insert into public.users (id, kind) values ($1, 'web')`, [id(5)]);
    await s.db.query(`insert into public.guests (user_id, personal_code, created_at) values ($1, 'ABCDE', $2)`, [id(5), start.toISOString()]);

    const before = new Date('2026-11-30T23:59:00.000Z');
    expect(isAbandonedUnbornGroup('building', start.toISOString(), before)).toBe(false);
    expect((await s.db.query<{ r: { groups: number; guests: number } }>('select public.cleanup_abandoned($1) as r', [before.toISOString()])).rows[0]!.r).toEqual({ groups: 0, guests: 0 });

    const at = new Date('2026-12-01T00:00:00.000Z');
    expect(isAbandonedGuest(start.toISOString(), false, at)).toBe(true);
    expect((await s.db.query<{ r: { groups: number; guests: number } }>('select public.cleanup_abandoned($1) as r', [at.toISOString()])).rows[0]!.r).toEqual({ groups: 1, guests: 1 });
    expect((await s.db.query('select 1 from auth.users where id = $1', [id(5)])).rows).toEqual([]);
  });

  it('an abandoned web guest who created a group hands it on before going', async () => {
    const start = '2026-11-01T00:00:00.000Z';
    await s.person(id(5));
    await s.db.query(`insert into public.users (id, kind) values ($1, 'web')`, [id(5)]);
    await s.db.query(`insert into public.guests (user_id, personal_code, created_at) values ($1, 'ABCDE', $2)`, [id(5), start]);
    await s.db.query(`insert into public.groups (id, creator, timezone, created_at, name, state) values ('${id(501)}', $1, 'Europe/London', $2, 'Born', 'active')`, [id(5), start]);
    await s.db.query(`insert into public.members (group_id, user_id, role, state, joined_at) values ('${id(501)}', $1, 'creator', 'guest', $2)`, [id(5), start]);
    const sara = await s.person(id(2));
    await s.db.query('insert into public.users (id) values ($1)', [id(2)]);
    await s.db.query(`insert into public.members (group_id, user_id, state, nickname, joined_at) values ('${id(501)}', $1, 'active', 'Sara', '2026-11-02T00:00:00Z')`, [id(2)]);
    await s.db.query('select public.cleanup_abandoned($1)', ['2026-12-05T00:00:00.000Z']);
    const view = groupDetailSchema.parse((await s.call('GET', `/v1/groups/${id(501)}`, { token: sara })).body);
    expect(view.role).toBe('creator');
    expect(meSchema.parse((await s.call('GET', '/v1/me', { token: sara })).body).notices[0]).toMatchObject({ kind: 'now_in_charge', groupName: 'Born' });
  });

  it('marks an active member away after exactly 2 days with no job or caress, like shouldGoAway', async () => {
    const joined = '2026-12-01T10:00:00.000Z';
    await s.person(id(1));
    await s.db.query('insert into public.users (id) values ($1)', [id(1)]);
    await s.db.query(`insert into public.groups (id, creator, timezone, state, name) values ('${id(600)}', $1, 'Europe/London', 'active', 'G')`, [id(1)]);
    await s.db.query(`insert into public.members (group_id, user_id, role, state, joined_at) values ('${id(600)}', $1, 'creator', 'active', $2)`, [id(1), joined]);
    const justBefore = new Date('2026-12-03T09:59:59.000Z');
    expect(shouldGoAway('active', joined, justBefore)).toBe(false);
    expect((await s.db.query<{ n: number }>('select public.mark_away($1) as n', [justBefore.toISOString()])).rows[0]!.n).toBe(0);
    const at = new Date('2026-12-03T10:00:00.000Z');
    expect(shouldGoAway('active', joined, at)).toBe(true);
    expect((await s.db.query<{ n: number }>('select public.mark_away($1) as n', [at.toISOString()])).rows[0]!.n).toBe(1);
    expect((await s.db.query<{ state: string }>('select state from public.members where user_id = $1', [id(1)])).rows[0]!.state).toBe('away');
  });

  it('the numbers the database enforces match packages/config', async () => {
    const rows = (await s.db.query<{ key: string; value: number }>(`select key, value from public.app_config where key in ('max_members','max_groups_per_person','cleanup_after_days','away_after_days')`)).rows;
    const byKey = Object.fromEntries(rows.map((r) => [r.key, Number(r.value)]));
    expect(byKey).toEqual({
      max_members: config.groups.maxMembers,
      max_groups_per_person: config.groups.maxGroupsPerPerson,
      cleanup_after_days: config.identity.cleanupAfterDays,
      away_after_days: config.groups.awayAfterDaysWithoutJob,
    });
  });
});

describe('contract: every M2 route answers with its schema', () => {
  it('lists the routes in the shared table', () => {
    for (const name of ['me', 'createGroup', 'group', 'redeem', 'leave', 'removeMember', 'resetInvite', 'rename', 'timezone', 'deleteGroup', 'noticeSeen', 'backup', 'mergeTicket', 'merge', 'deleteAccount', 'webGuest']) {
      expect(endpoints).toHaveProperty(name);
    }
  });

  it('a malformed body is a 400, not a crash', async () => {
    const res = await s.call('POST', '/v1/groups', { token: await s.person(id(1)), body: { nickname: 5 } });
    expect(res.status).toBe(400);
  });
});

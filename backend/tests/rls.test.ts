import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { config } from '@grumani/config';
import { asPerson, asVisitor, createDatabase } from './harness';

const alice = '00000000-0000-0000-0000-00000000000a';
const bob = '00000000-0000-0000-0000-00000000000b';
const carol = '00000000-0000-0000-0000-00000000000c';
const groupA = '10000000-0000-0000-0000-00000000000a';
const groupB = '10000000-0000-0000-0000-00000000000b';

let db: PGlite;

beforeAll(async () => {
  db = await createDatabase();
  // Seeded as the server (superuser), like the Edge Functions do with the service role.
  await db.exec(`
    insert into auth.users (id) values ('${alice}'), ('${bob}'), ('${carol}');
    insert into public.users (id) values ('${alice}'), ('${bob}'), ('${carol}');
    insert into public.groups (id, creator, timezone) values ('${groupA}', '${alice}', 'Europe/London'), ('${groupB}', '${carol}', 'Europe/Rome');
    insert into public.members (group_id, user_id, role) values
      ('${groupA}', '${alice}', 'creator'), ('${groupA}', '${bob}', 'member'), ('${groupB}', '${carol}', 'creator');
    insert into public.events (name) values ('DayClosed');
  `);
});

afterAll(async () => {
  await db.close();
});

const ids = (rows: { id?: string; group_id?: string }[]) => rows.map((r) => r.id ?? r.group_id).sort();

describe('row-level security: a person cannot read another group\'s rows', () => {
  it('every table in the public schema has row-level security switched on', async () => {
    const { rows } = await db.query<{ tablename: string }>(
      "select tablename from pg_tables where schemaname = 'public' and not rowsecurity",
    );
    expect(rows).toEqual([]);
  });

  it('a member sees their own group and nobody else\'s', async () => {
    const groups = await asPerson(db, alice, () => db.query<{ id: string }>('select id from public.groups'));
    expect(ids(groups.rows)).toEqual([groupA]);
    const forCarol = await asPerson(db, carol, () => db.query<{ id: string }>('select id from public.groups'));
    expect(ids(forCarol.rows)).toEqual([groupB]);
  });

  it('members of a group see its member list, never another group\'s', async () => {
    const asBob = await asPerson(db, bob, () => db.query<{ group_id: string }>('select group_id from public.members'));
    expect(asBob.rows).toHaveLength(2);
    expect(new Set(asBob.rows.map((r) => r.group_id))).toEqual(new Set([groupA]));
  });

  it('asking for another group by its exact id still returns nothing', async () => {
    const res = await asPerson(db, alice, () => db.query('select * from public.groups where id = $1', [groupB]));
    expect(res.rows).toEqual([]);
    const members = await asPerson(db, alice, () => db.query('select * from public.members where group_id = $1', [groupB]));
    expect(members.rows).toEqual([]);
  });

  it('a person who left stops seeing the group', async () => {
    await db.exec(`update public.members set state = 'left' where group_id = '${groupA}' and user_id = '${bob}'`);
    const res = await asPerson(db, bob, () => db.query('select id from public.groups'));
    expect(res.rows).toEqual([]);
    await db.exec(`update public.members set state = 'active' where group_id = '${groupA}' and user_id = '${bob}'`);
  });

  it('a person sees only their own account row', async () => {
    const res = await asPerson(db, alice, () => db.query<{ id: string }>('select id from public.users'));
    expect(ids(res.rows)).toEqual([alice]);
  });

  it('an anonymous visitor sees the public config and nothing else', async () => {
    const cfg = await asVisitor(db, () => db.query('select key from public.app_config'));
    expect(cfg.rows.length).toBeGreaterThan(0);
    for (const table of ['groups', 'members', 'users']) {
      const res = await asVisitor(db, () => db.query(`select * from public.${table}`));
      expect(res.rows).toEqual([]);
    }
  });

  it('the domain events table cannot be read by any phone', async () => {
    await expect(asPerson(db, alice, () => db.query('select * from public.events'))).rejects.toThrow(/permission denied/);
    await expect(asVisitor(db, () => db.query('select * from public.events'))).rejects.toThrow(/permission denied/);
  });
});

describe('phones can only read; the server owns every write', () => {
  const attempts: [string, string][] = [
    ['create a group', `insert into public.groups (creator, timezone) values ('${alice}', 'UTC')`],
    ['join any group by id', `insert into public.members (group_id, user_id) values ('${groupB}', '${alice}')`],
    ['change a member row', `update public.members set role = 'creator' where user_id = '${bob}'`],
    ['delete a group', `delete from public.groups where id = '${groupA}'`],
    ['change the public config', `update public.app_config set value = 'false'::jsonb where key = 'gifs_enabled'`],
    ['write an event', `insert into public.events (name) values ('Forged')`],
  ];
  for (const [what, sql] of attempts) {
    it(`a signed-in person cannot ${what}`, async () => {
      await expect(asPerson(db, alice, () => db.query(sql))).rejects.toThrow(/permission denied|row-level security/);
    });
  }
});

describe('the journey seam in the database', () => {
  it('journey_type defaults to grumani and nothing else is accepted yet', async () => {
    const g = await db.query<{ journey_type: string }>('select journey_type from public.groups where id = $1', [groupA]);
    expect(g.rows[0]?.journey_type).toBe('grumani');
    const e = await db.query<{ journey_type: string }>('select journey_type from public.events limit 1');
    expect(e.rows[0]?.journey_type).toBe(config.defaultJourneyType);
    await expect(
      db.query(`insert into public.groups (journey_type, creator, timezone) values ('youmani', '${alice}', 'UTC')`),
    ).rejects.toThrow();
  });
});

describe('the config the database hands out matches packages/config', () => {
  it('gifs_enabled', async () => {
    const res = await db.query<{ value: boolean }>("select value from public.app_config where key = 'gifs_enabled'");
    expect(res.rows[0]?.value).toBe(config.flags.gifsEnabled);
  });
});

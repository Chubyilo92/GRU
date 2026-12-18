import { describe, expect, it } from 'vitest';
import { config } from '@grumani/config';
import { jobsFor, needOf, type Need } from './care';
import { buildRota, oneRealJobADay, withinRealJobLimit, type Rota, type RotaMember } from './rota';

const names = ['ana', 'ben', 'cat', 'dan', 'eve', 'fay', 'gus', 'hal', 'ivy', 'jon', 'kim', 'leo'];

/** Plays the rota for a group of `size` over `days` days, feeding each day's result into the next. */
function play(size: number, days: number): { rotas: Rota[]; longestWait: number; kindsDone: Map<string, Need[]> } {
  const waits = new Map<string, number>();
  const lastNeed = new Map<string, Need | null>();
  const kindsDone = new Map<string, Need[]>();
  const rotas: Rota[] = [];
  let longestWait = 0;
  for (let day = 0; day < days; day++) {
    const members: RotaMember[] = names.slice(0, size).map((userId, i) => ({ userId, joinedAt: `2026-12-01T00:00:${String(i).padStart(2, '0')}Z`, daysWithoutRealJob: waits.get(userId) ?? 0, lastNeed: lastNeed.get(userId) ?? null }));
    const rota = buildRota(members, day);
    rotas.push(rota);
    for (const m of members) {
      const mine = rota.jobs.filter((j) => j.userId === m.userId);
      if (mine.length > 0) {
        waits.set(m.userId, 0);
        lastNeed.set(m.userId, needOf(mine[mine.length - 1]!.kind));
        kindsDone.set(m.userId, [...(kindsDone.get(m.userId) ?? []), ...mine.map((j) => needOf(j.kind))]);
      } else {
        waits.set(m.userId, (waits.get(m.userId) ?? 0) + 1);
        longestWait = Math.max(longestWait, waits.get(m.userId)!);
      }
    }
  }
  return { rotas, longestWait, kindsDone };
}

describe('GRUMANI 4 "Who does what": the rota', () => {
  it('every size from 1 to 12 gets exactly the day\'s jobs, each once', () => {
    for (let size = 1; size <= config.groups.maxMembers; size++) {
      const { rotas } = play(size, 14);
      for (const rota of rotas) expect(rota.jobs.map((j) => j.kind)).toEqual([...jobsFor(size)]);
    }
  });

  it('small groups double up so all 5 get done: a solo player does all five', () => {
    const { rotas } = play(1, 3);
    for (const rota of rotas) {
      expect(rota.jobs.every((j) => j.userId === 'ana')).toBe(true);
      expect(rota.caress).toEqual([]);
    }
    const three = play(3, 1).rotas[0]!;
    expect(new Set(three.jobs.map((j) => j.userId)).size).toBe(3);
    const perPerson = names.slice(0, 3).map((n) => three.jobs.filter((j) => j.userId === n).length).sort();
    expect(perPerson).toEqual([1, 2, 2]);
  });

  it('groups of 5 to 8: everyone gets one real job and nobody caresses', () => {
    for (const size of [5, 6, 7, 8]) {
      for (const rota of play(size, 10).rotas) {
        expect(new Set(rota.jobs.map((j) => j.userId)).size).toBe(size);
        expect(rota.caress).toEqual([]);
      }
    }
  });

  it('8 people get a real job each day; anyone left over (up to 4 in a group of 12) caresses Sam instead', () => {
    for (const size of [9, 10, 11, 12]) {
      for (const rota of play(size, 12).rotas) {
        expect(rota.jobs).toHaveLength(8);
        expect(new Set(rota.jobs.map((j) => j.userId)).size).toBe(8);
        expect(rota.caress).toHaveLength(size - 8);
        expect(rota.caress.length).toBeLessThanOrEqual(4);
        expect(rota.jobs.some((j) => rota.caress.includes(j.userId))).toBe(false);
      }
    }
  });

  it('caress today means a real job tomorrow', () => {
    const { rotas } = play(12, 30);
    for (let d = 1; d < rotas.length; d++) {
      for (const person of rotas[d - 1]!.caress) expect(rotas[d]!.jobs.some((j) => j.userId === person), `day ${d}: ${person}`).toBe(true);
    }
  });

  it('nobody ever goes more than 2 days without a real job', () => {
    for (let size = 1; size <= 12; size++) expect(play(size, 60).longestWait, `group of ${size}`).toBeLessThanOrEqual(config.groups.maxDaysWithoutRealJob);
    expect(withinRealJobLimit(2)).toBe(true);
    expect(withinRealJobLimit(3)).toBe(false);
  });

  it('the caress goes round: over 12 days in a group of 12 everyone caresses and everyone works', () => {
    const { rotas } = play(12, 12);
    const caressed = new Set(rotas.flatMap((r) => r.caress));
    const worked = new Set(rotas.flatMap((r) => r.jobs.map((j) => j.userId)));
    expect(caressed.size).toBe(12);
    expect(worked.size).toBe(12);
  });

  it('the rota spreads job types around: nobody gets the same kind of job two working days in a row', () => {
    for (const size of [5, 6, 7, 8, 9, 10, 11, 12]) {
      const { kindsDone } = play(size, 24);
      for (const [person, needs] of kindsDone) {
        for (let i = 1; i < needs.length; i++) expect(needs[i], `group of ${size}: ${person} on working day ${i}`).not.toBe(needs[i - 1]);
      }
    }
  });

  it('over 8 days in a group of 8 everyone has done all five kinds of job', () => {
    const { kindsDone } = play(8, 8);
    for (const needs of kindsDone.values()) expect(new Set(needs).size).toBe(5);
  });

  it('away members are skipped and their jobs go to the active ones: the rota is made from who is on it today', () => {
    const active: RotaMember[] = ['ana', 'ben', 'cat'].map((userId, i) => ({ userId, joinedAt: `2026-12-01T00:00:0${i}Z`, daysWithoutRealJob: 0, lastNeed: null }));
    const rota = buildRota(active, 0);
    expect(rota.jobs).toHaveLength(5);
    expect(rota.jobs.every((j) => ['ana', 'ben', 'cat'].includes(j.userId))).toBe(true);
    expect(buildRota([], 0)).toEqual({ jobs: [], caress: [] });
  });

  it('the same day always gives the same rota (it is fixed at 4am for the whole day)', () => {
    const members: RotaMember[] = names.map((userId, i) => ({ userId, joinedAt: `2026-12-01T00:00:${String(i).padStart(2, '0')}Z`, daysWithoutRealJob: i % 2, lastNeed: null }));
    expect(buildRota(members, 5)).toEqual(buildRota([...members].reverse(), 5));
  });
});

describe('GRUMANI 4: people in several groups get at least one real job a day in total', () => {
  const rota: Rota = { jobs: jobsFor(12).map((kind, i) => ({ kind, userId: names[i]! })), caress: ['ivy', 'jon', 'kim', 'leo'] };

  it('someone whose jobs today are all caresses takes a real job from a member who has a real job somewhere else', () => {
    const out = oneRealJobADay(rota, { onlyCaressesElsewhere: new Set(['ivy']), realJobElsewhere: new Set(['cat']) });
    expect(out.jobs.find((j) => j.userId === 'ivy')?.kind).toBe(rota.jobs.find((j) => j.userId === 'cat')!.kind);
    expect(out.jobs.some((j) => j.userId === 'cat')).toBe(false);
    expect(out.caress.sort()).toEqual(['cat', 'jon', 'kim', 'leo']);
    expect(out.jobs).toHaveLength(8);
  });

  it('people in this group only are left alone: their caress today is a real job tomorrow', () => {
    expect(oneRealJobADay(rota, { onlyCaressesElsewhere: new Set(), realJobElsewhere: new Set(['cat']) })).toEqual(rota);
  });

  it('with nobody to take a job from, the rota stays as it is', () => {
    expect(oneRealJobADay(rota, { onlyCaressesElsewhere: new Set(['ivy']), realJobElsewhere: new Set() })).toEqual(rota);
  });

  it('two people in that spot take from two different members', () => {
    const out = oneRealJobADay(rota, { onlyCaressesElsewhere: new Set(['ivy', 'jon']), realJobElsewhere: new Set(['ana', 'ben']) });
    expect(out.jobs.filter((j) => ['ivy', 'jon'].includes(j.userId))).toHaveLength(2);
    expect(out.caress.sort()).toEqual(['ana', 'ben', 'kim', 'leo']);
  });
});

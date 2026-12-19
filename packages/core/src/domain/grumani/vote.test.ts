import { describe, expect, it } from 'vitest';
import { config } from '@grumani/config';
import { ballotProblem, groupGetsVote, isVoteDay, questionAt, questionOrder, tally, voteWindow } from './vote';

const BANK = Array.from({ length: 180 }, (_, i) => `Who is most likely to do thing ${i}?`);

describe('GRUMANI 4 "The group vote": every 3 days, groups of 4 or more active members', () => {
  it('every 3 days after the birth day: day 3, 6, 9...', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 9, 30].map(isVoteDay)).toEqual([false, false, false, true, false, false, true, true, true]);
    expect(config.votes.whoIsMostLikelyEveryDays).toBe(3);
  });
  it('4 or more active members; groups of 1, 2 or 3 get no vote', () => {
    expect([1, 2, 3, 4, 12].map(groupGetsVote)).toEqual([false, false, false, true, true]);
  });
});

describe('the questions: a different order for each group, no repeat until the bank has run out', () => {
  it('each group gets its own order, and the same group always gets the same one', () => {
    const a = questionOrder('group-a', [], BANK);
    expect(questionOrder('group-a', [], BANK)).toEqual(a);
    expect(questionOrder('group-b', [], BANK)).not.toEqual(a);
    expect(new Set(a)).toEqual(new Set(BANK));
  });
  it('no repeat in a group until the whole bank has been used, then it starts again', () => {
    const order = questionOrder('g', [], BANK);
    const asked = Array.from({ length: BANK.length }, (_, i) => questionAt(order, i));
    expect(new Set(asked).size).toBe(BANK.length);
    expect(questionAt(order, BANK.length)).toBe(asked[0]);
  });
  it('a group with a type gets its own list first, then the main bank', () => {
    const family = ['Who is most likely to host?', 'Who is most likely to nap?'];
    const order = questionOrder('g', family, BANK);
    expect(new Set(order.slice(0, 2))).toEqual(new Set(family));
    expect(order).toHaveLength(BANK.length + 2);
  });
});

describe('every vote closes after 8 hours at most; anonymous; away members cannot be voted for', () => {
  it('opens with the jobs at 7am and closes 8 hours later', () => {
    expect(voteWindow('2026-12-20T07:00:00.000Z', '2026-12-21T04:00:00.000Z')).toEqual({ opensAt: '2026-12-20T07:00:00.000Z', closesAt: '2026-12-20T15:00:00.000Z' });
  });
  it('never closes after the day ends', () => {
    expect(voteWindow('2026-12-20T22:00:00.000Z', '2026-12-21T04:00:00.000Z').closesAt).toBe('2026-12-21T04:00:00.000Z');
  });
  it('one ballot each, only for someone who can be voted for, only while open', () => {
    const base = { voters: ['me', 'sara', 'mark', 'jon'], candidates: ['sara', 'mark', 'jon', 'me'], ballots: [], open: true };
    expect(ballotProblem({ ...base, voter: 'me', choice: 'sara' })).toBeNull();
    expect(ballotProblem({ ...base, voter: 'me', choice: 'luke' })).toBe('not_a_candidate');
    expect(ballotProblem({ ...base, voter: 'stranger', choice: 'sara' })).toBe('not_in_group');
    expect(ballotProblem({ ...base, voter: 'me', choice: 'sara', ballots: [{ voter: 'me', choice: 'jon' }] })).toBe('already_voted');
    expect(ballotProblem({ ...base, voter: 'me', choice: 'sara', open: false })).toBe('closed');
  });
  it('the live tally shows counts only ("Mark 4, Jon 4, Luke 2"), most first', () => {
    const ballots = [...Array(4)].map((_, i) => ({ voter: `a${i}`, choice: 'Mark' })).concat([...Array(4)].map((_, i) => ({ voter: `b${i}`, choice: 'Jon' })), [{ voter: 'c', choice: 'Luke' }, { voter: 'd', choice: 'Luke' }]);
    expect(tally(ballots, ['Luke', 'Mark', 'Jon', 'Sara'])).toEqual([
      { candidate: 'Mark', votes: 4 },
      { candidate: 'Jon', votes: 4 },
      { candidate: 'Luke', votes: 2 },
      { candidate: 'Sara', votes: 0 },
    ]);
    expect(Object.keys(tally(ballots, ['Mark'])[0]!)).toEqual(['candidate', 'votes']);
  });
});

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { config } from '@grumani/config';
import { checkAnswer, gameOf, isPerfect, makeMaths, makeQuiz, pickTrivia, quizScore, scoreFits, type TriviaEntry } from './games';
import { seeded } from './vote';

const BANK = (JSON.parse(readFileSync(resolve(__dirname, '../../../../../content/brain-quiz.json'), 'utf8')) as { questions: TriviaEntry[] }).questions;

describe('GRUMANI 4 "Mini-games and scores": every job plays its own game', () => {
  it('every meal is Feed, every shower is Wash; brain, gym and tidy have their own', () => {
    expect(['meal', 'breakfast', 'lunch', 'dinner'].map(gameOf)).toEqual(['feed', 'feed', 'feed', 'feed']);
    expect(['shower', 'morning_shower', 'night_shower'].map(gameOf)).toEqual(['wash', 'wash', 'wash']);
    expect(['brain', 'gym', 'tidy'].map(gameOf)).toEqual(['brain', 'gym', 'tidy']);
    expect(() => gameOf('caress')).toThrow();
  });
  it('perfect means no mistakes in that game: all caught, every spot, all 8 reps in the green, no misses', () => {
    expect(isPerfect({ got: 36, of: 36 })).toBe(true);
    expect(isPerfect({ got: 35, of: 36 })).toBe(false);
    expect(isPerfect({ got: 0, of: 0 })).toBe(false);
  });
  it('the numbers come from the rules and the pictures: a minute of food, 8 reps, 30 seconds for the quiz', () => {
    expect(config.games.feedPerStep.reduce((a, b) => a + b, 0)).toBe(config.games.feedPieces);
    expect(config.games).toMatchObject({ feedSeconds: 30, feedStepSeconds: 10, gymReps: 8, brainSeconds: 30, brainMaths: 1, brainTrivia: 2, rinseSeconds: 2 });
  });
  it('a score from the phone is believed only if it fits that game', () => {
    expect(scoreFits('feed', { got: 20, of: 25 })).toBe(true);
    expect(scoreFits('feed', { got: 26, of: 25 })).toBe(false);
    // A phone not yet updated still sends the old round of 33 (21 Dec): it counts.
    expect(scoreFits('feed', { got: 28, of: 33 })).toBe(true);
    expect(scoreFits('feed', { got: 34, of: 33 })).toBe(false);
    expect(scoreFits('feed', { got: 20, of: 30 })).toBe(false);
    expect(scoreFits('gym', { got: 8, of: 9 })).toBe(false);
    expect(scoreFits('tidy', { got: -1, of: 7 })).toBe(false);
    expect(scoreFits('wash', { got: 2.5, of: 6 })).toBe(false);
  });
});

describe('GRUMANI 4 Brain: 1 maths question made by the app, then 2 trivia from two different categories', () => {
  it('the bank holds the 615 questions, each with one right answer and three wrong ones', () => {
    expect(BANK).toHaveLength(615);
    for (const q of BANK) expect(new Set([q.answer, ...q.wrong]).size).toBe(4);
  });
  it('maths for any age: four different choices above zero, one of them right', () => {
    const rand = seeded('maths');
    for (let i = 0; i < 500; i++) {
      const m = makeMaths(rand);
      expect(m.choices).toHaveLength(4);
      expect(new Set(m.choices).size).toBe(4);
      for (const c of m.choices) expect(Number(c)).toBeGreaterThan(0);
      const [a, op, b] = m.text.split(' ');
      const want = op === '×' ? Number(a) * Number(b) : op === '+' ? Number(a) + Number(b) : Number(a) - Number(b);
      expect(Number(m.choices[m.answer])).toBe(want);
    }
  });
  it('three questions: the maths first, then two trivia from two different categories', () => {
    const { questions } = makeQuiz(BANK, [], [], seeded('q'));
    expect(questions.map((q) => q.kind)).toEqual(['maths', 'trivia', 'trivia']);
    expect(questions[1]!.category).not.toBe(questions[2]!.category);
    for (const q of questions.slice(1)) expect(q.choices[q.answer]).toBe(BANK[q.id!]!.answer);
  });
  it('a person never sees the same trivia question twice until they have seen all of them', () => {
    const rand = seeded('seen');
    const seen: number[] = [];
    for (;;) {
      const r = pickTrivia(BANK, seen, [], rand);
      if (r.restarted) break;
      for (const p of r.picks) {
        expect(seen).not.toContain(p.id);
        seen.push(p.id!);
      }
    }
    // Restarting only happens once (nearly) everything has been seen: at most one category's worth is left.
    expect(seen.length).toBeGreaterThan(BANK.length - 120);
  });
  it('never twice on the same day in one group', () => {
    const rand = seeded('today');
    const usedToday: number[] = [];
    for (let person = 0; person < 12; person++) {
      const { picks } = pickTrivia(BANK, [], usedToday, rand);
      for (const p of picks) {
        expect(usedToday).not.toContain(p.id);
        usedToday.push(p.id!);
      }
    }
  });
});

describe('GRUMANI 4 Brain: one 30-second timer for all three, checked on the server', () => {
  const q = { answer: 2, choices: ['a', 'b', 'c', 'd'] };
  it('the right choice in time is right; anything else is wrong', () => {
    expect(checkAnswer(q, 2, 0, 10_000)).toEqual({ correct: true, late: false });
    expect(checkAnswer(q, 1, 0, 10_000)).toEqual({ correct: false, late: false });
    expect(checkAnswer(q, null, 0, 10_000).correct).toBe(false);
    expect(checkAnswer(q, 7, 0, 10_000).correct).toBe(false);
  });
  it('time left over carries on: only the one timer from the start counts (with a few seconds for the network)', () => {
    expect(checkAnswer(q, 2, 0, 29_000).correct).toBe(true);
    expect(checkAnswer(q, 2, 0, 34_000).correct).toBe(true);
    expect(checkAnswer(q, 2, 0, 36_000)).toEqual({ correct: false, late: true });
  });
  it('perfect is 3 out of 3', () => {
    expect(isPerfect(quizScore([{ correct: true }, { correct: true }, { correct: true }], 3))).toBe(true);
    expect(quizScore([{ correct: true }, null, { correct: true }], 3)).toEqual({ got: 2, of: 3 });
  });
});

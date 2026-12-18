import { describe, expect, it } from 'vitest';
import { config, samLines } from '@grumani/config';
import { jobsFor, type DayJob, type JobKind } from './care';
import { missedBy, moodFor, pickLine, type MoodFacts } from './mood';

const day = (done: readonly JobKind[], size = 5): DayJob[] => jobsFor(size).map((kind) => ({ kind, state: done.includes(kind) ? 'done' : 'assigned', assignedTo: kind }));
const all: JobKind[] = ['meal', 'shower', 'brain', 'gym', 'tidy'];
const facts = (over: Partial<MoodFacts>): MoodFacts => ({ phase: 'jobs', jobs: day(all), slippedBack: false, perfectToday: false, groupStreak: 0, ...over });
const counter = (start = 0) => {
  let n = start;
  return (size: number) => n++ % size;
};

describe('GRUMANI 8: 8 moods, one at a time', () => {
  it('the eight moods, in priority order: Angry, Sad, Starving, Disgusted, Sleepy, Confused, Smug, Happy', () => {
    expect(config.moods.priority).toEqual(['angry', 'sad', 'starving', 'disgusted', 'sleepy', 'confused', 'smug', 'happy']);
  });

  it('Happy: all jobs done', () => {
    expect(moodFor(facts({}))).toBe('happy');
  });
  it('Smug: perfect score or 5-day streak', () => {
    expect(moodFor(facts({ perfectToday: true }))).toBe('smug');
    expect(moodFor(facts({ groupStreak: 5 }))).toBe('smug');
    expect(moodFor(facts({ groupStreak: 4 }))).toBe('happy');
  });
  it('Starving: not fed', () => {
    expect(moodFor(facts({ jobs: day(['shower', 'brain', 'gym', 'tidy']) }))).toBe('starving');
  });
  it('Disgusted: not washed or room not tidied', () => {
    expect(moodFor(facts({ jobs: day(['meal', 'brain', 'gym', 'tidy']) }))).toBe('disgusted');
    expect(moodFor(facts({ jobs: day(['meal', 'shower', 'brain', 'gym']) }))).toBe('disgusted');
  });
  it('Sleepy: brain or gym not done', () => {
    expect(moodFor(facts({ jobs: day(['meal', 'shower', 'gym', 'tidy']) }))).toBe('sleepy');
    expect(moodFor(facts({ jobs: day(['meal', 'shower', 'brain', 'tidy']) }))).toBe('sleepy');
  });
  it('Angry: a job missed the 9pm deadline', () => {
    expect(moodFor(facts({ phase: 'rescue', jobs: day(['meal', 'shower', 'brain', 'gym']) }))).toBe('angry');
    // Before 9pm the same undone job is not anger yet.
    expect(moodFor(facts({ phase: 'jobs', jobs: day(['meal', 'shower', 'brain', 'gym']) }))).toBe('disgusted');
    // After 9pm with everything done there is nothing to be angry about.
    expect(moodFor(facts({ phase: 'rescue' }))).toBe('happy');
  });
  it('Sad: slipped back', () => {
    expect(moodFor(facts({ slippedBack: true, jobs: day([]) }))).toBe('sad');
  });
  it('Confused: wrong quiz answer', () => {
    expect(moodFor(facts({ wrongAnswer: true }))).toBe('confused');
  });

  it('priority: Angry beats Sad beats Starving beats Disgusted beats Sleepy beats Confused beats Smug beats Happy', () => {
    expect(moodFor(facts({ phase: 'rescue', slippedBack: true, jobs: day([]) }))).toBe('angry');
    expect(moodFor(facts({ slippedBack: true, jobs: day([]), wrongAnswer: true }))).toBe('sad');
    expect(moodFor(facts({ jobs: day([]) }))).toBe('starving');
    expect(moodFor(facts({ jobs: day(['meal']) }))).toBe('disgusted');
    expect(moodFor(facts({ jobs: day(['meal', 'shower', 'tidy']), wrongAnswer: true }))).toBe('sleepy');
    expect(moodFor(facts({ wrongAnswer: true, perfectToday: true }))).toBe('confused');
    expect(moodFor(facts({ perfectToday: true }))).toBe('smug');
  });

  it('doing a job switches the mood at once', () => {
    const steps: JobKind[][] = [[], ['meal'], ['meal', 'shower'], ['meal', 'shower', 'tidy'], ['meal', 'shower', 'tidy', 'brain'], all];
    expect(steps.map((done) => moodFor(facts({ jobs: day(done) })))).toEqual(['starving', 'disgusted', 'disgusted', 'sleepy', 'sleepy', 'happy']);
    // Sad lasts until the group does something about it.
    expect(moodFor(facts({ slippedBack: true, jobs: day(['gym']) }))).toBe('starving');
  });

  it('with 3 meals he is Starving until the last one is done', () => {
    expect(moodFor(facts({ jobs: day(['breakfast', 'lunch', 'morning_shower', 'night_shower', 'brain', 'gym', 'tidy'], 8) }))).toBe('starving');
  });

  it('everyone away: Sam falls asleep', () => {
    expect(moodFor(facts({ jobs: [] }))).toBe('sleepy');
  });
});

describe('GRUMANI 8: the lines', () => {
  it('lines rotate from a big pool: about 20 per mood', () => {
    for (const mood of config.moods.priority) {
      const size = mood === 'angry' ? samLines.moods.angry.length + samLines.blame.length : samLines.moods[mood].length;
      expect(size, mood).toBeGreaterThanOrEqual(config.moods.minLinesPerMood);
      expect(new Set(samLines.moods[mood]).size, `${mood} has no repeats`).toBe(samLines.moods[mood].length);
    }
    expect(samLines.blame.length).toBeGreaterThanOrEqual(config.moods.minLinesPerMood);
    expect(new Set(samLines.blame).size).toBe(samLines.blame.length);
  });

  it('every blame line names the person; the lines Sam says about himself need no name', () => {
    for (const line of samLines.blame) expect(line).toContain('{who}');
    for (const mood of config.moods.priority) for (const line of samLines.moods[mood]) expect(line).not.toContain('{who}');
    expect(samLines.ghosted).toBe('{count} of you ghosted me today');
  });

  it('tone: body wording is never real-world weight, and the look stays plain (no emoji, no sparkles)', () => {
    const every = [...config.moods.priority.flatMap((m) => samLines.moods[m]), ...samLines.blame, samLines.ghosted];
    for (const line of every) {
      expect(line, line).not.toMatch(/\b(kg|kilos?|pounds?|stone|fat|weigh\w*|ugly|stupid|idiot|dumb|your (mum|mom|dad|family))\b/i);
      expect(line, line).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(line.length, line).toBeLessThanOrEqual(80);
    }
  });

  it('the same line never shows twice in a row in a group', () => {
    for (const mood of config.moods.priority) {
      let last: string | null = null;
      // A "random" source that keeps giving the same number would repeat without the rule.
      for (let i = 0; i < 50; i++) {
        const line = pickLine({ mood, lines: samLines, lastKey: last, randomInt: () => 3 });
        expect(line.key, `${mood} turn ${i}`).not.toBe(last);
        last = line.key;
      }
    }
  });

  it('every line in a pool can come up', () => {
    const seen = new Set<string>();
    const next = counter();
    for (let i = 0; i < 200; i++) seen.add(pickLine({ mood: 'happy', lines: samLines, lastKey: null, randomInt: next }).text);
    expect(seen.size).toBe(samLines.moods.happy.length);
  });

  it('after 9pm the line names everyone who missed, with a different joke each', () => {
    const line = pickLine({ mood: 'angry', lines: samLines, lastKey: null, missed: ['Mark', 'Sara', 'Jon'], randomInt: () => 0 });
    expect(line.text).toContain('Mark');
    expect(line.text).toContain('Sara');
    expect(line.text).toContain('Jon');
    const jokes = line.key.replace('blame:', '').split(',');
    expect(new Set(jokes).size).toBe(3);
    expect(line.text).not.toContain('{who}');
  });

  it('up to 3 names, then "4 of you ghosted me today"', () => {
    expect(config.moods.maxNamesInLine).toBe(3);
    const four = pickLine({ mood: 'angry', lines: samLines, lastKey: null, missed: ['Mark', 'Sara', 'Jon', 'Luke'], randomInt: () => 0 });
    expect(four.text).toBe('4 of you ghosted me today');
    const six = pickLine({ mood: 'angry', lines: samLines, lastKey: null, missed: ['a', 'b', 'c', 'd', 'e', 'f'], randomInt: () => 0 });
    expect(six.text).toBe('6 of you ghosted me today');
  });

  it('before 9pm lines nudge rather than blame: nobody is named unless the mood is Angry', () => {
    for (const mood of ['starving', 'disgusted', 'sleepy'] as const) {
      const line = pickLine({ mood, lines: samLines, lastKey: null, missed: ['Mark'], randomInt: () => 1 });
      expect(line.text).not.toContain('Mark');
      expect(line.key).toBe(`${mood}:1`);
    }
  });

  it('angry with nobody to name (the job\'s person left) uses a line with no name', () => {
    const line = pickLine({ mood: 'angry', lines: samLines, lastKey: null, missed: [], randomInt: () => 2 });
    expect(line).toEqual({ key: 'angry:2', text: samLines.moods.angry[2] });
  });

  it('away members are never named, and each person is named once', () => {
    const jobs: DayJob[] = [
      { kind: 'meal', state: 'assigned', assignedTo: 'u1' },
      { kind: 'shower', state: 'assigned', assignedTo: 'u2' },
      { kind: 'brain', state: 'done', assignedTo: 'u3' },
      { kind: 'gym', state: 'assigned', assignedTo: 'u1' },
      { kind: 'tidy', state: 'assigned', assignedTo: null },
    ];
    const members = [
      { userId: 'u1', nickname: 'Mark', away: false },
      { userId: 'u2', nickname: 'Sara', away: true },
      { userId: 'u3', nickname: 'Jon', away: false },
    ];
    expect(missedBy(jobs, members)).toEqual(['Mark']);
    // Two different people are two people, whatever they are called.
    const two = [
      { userId: 'u1', nickname: 'Mark', away: false },
      { userId: 'u2', nickname: 'Mark', away: false },
    ];
    expect(missedBy(jobs.slice(0, 2), two)).toEqual(['Mark', 'Mark']);
  });

  it('pronouns follow the base: Boy uses he, Girl uses she, Neither uses they', () => {
    const lines = { ...samLines, moods: { ...samLines.moods, happy: ['{name} says {heIs} proud of {his} group. Look at {him}.'] } };
    const say = (base: 'm' | 'f' | 'n') => pickLine({ mood: 'happy', lines, lastKey: null, base, name: 'Sam', randomInt: () => 0 }).text;
    expect(say('m')).toBe("Sam says he's proud of his group. Look at him.");
    expect(say('f')).toBe("Sam says she's proud of her group. Look at her.");
    expect(say('n')).toBe("Sam says they're proud of their group. Look at them.");
  });

  it('Sam\'s own lines are written in the first person, so they need no pronoun', () => {
    for (const mood of config.moods.priority) for (const line of samLines.moods[mood]) expect(line, line).not.toMatch(/\{(he|him|his|He|His|heIs)\}/);
  });
});

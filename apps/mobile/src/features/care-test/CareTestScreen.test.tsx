import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { CareView } from '@grumani/api';
import { PLAIN_LOOK } from '@grumani/config';
import { ServicesProvider, type Services } from '../../shared/services';
import { CareTestScreen } from './CareTestScreen';

/** Skia has no native side under Jest; the drawing itself is proven by the golden tests in packages/avatar. */
jest.mock('@grumani/avatar/skia', () => ({
  SamCanvas: ({ state: p, testID }: { state: { base: string; day: number }; testID?: string }) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Text: T } = require('react-native') as { Text: React.ComponentType<{ testID?: string; children: string }> };
    return <T testID={testID}>{`sam ${p.base} day ${p.day}`}</T>;
  },
}));

const KINDS = ['meal', 'shower', 'brain', 'gym', 'tidy'] as const;
const PEOPLE = ['You', 'Sara', 'Mark', 'Jon', 'Luke'];

/** A pretend server that keeps just enough of the day to show the screen moving (the rules are tested on the real one). */
function pretendServer() {
  let samDay = 0;
  let calendar = 0;
  let phase: CareView['day']['phase'] = 'jobs';
  let done = new Set<string>();
  let last: CareView['lastClose'] = null;
  const view = (): CareView => ({
    groupId: 'g1',
    groupName: 'Test group',
    name: 'Sam',
    base: 'm',
    look: PLAIN_LOOK.m,
    timezone: 'Europe/London',
    now: '2026-12-18T12:00:00.000Z',
    day: { key: '2026-12-18', number: calendar, phase, opensAt: '2026-12-18T04:00:00.000Z', jobsFrom: '2026-12-18T07:00:00.000Z', rescueFrom: '2026-12-18T21:00:00.000Z', closesAt: '2026-12-19T04:00:00.000Z' },
    sam: { day: samDay, bestDay: samDay, goalWarning: false, groupStreak: samDay, stage: samDay === 0 ? 'rock_bottom' : 'recovery', daysToGoal: 30 - samDay, daysToNormal: 10 - samDay, flies: 10, smellLines: 6, tomorrow: 'Smell fading, 3 flies fewer', frozen: false },
    needs: { hunger: done.has('meal') ? 1 : 0, hygiene: done.has('shower') ? 1 : 0, brain: done.has('brain') ? 1 : 0, fitness: done.has('gym') ? 1 : 0, tidy: done.has('tidy') ? 1 : 0 },
    mood: done.size === 5 ? 'happy' : phase === 'rescue' ? 'angry' : 'starving',
    line: done.size === 5 ? 'All jobs done.' : phase === 'rescue' ? 'Sara, one job. You had one job.' : 'Is it food time?',
    jobs: KINDS.map((kind, i) => ({
      kind,
      need: (['hunger', 'hygiene', 'brain', 'fitness', 'tidy'] as const)[i]!,
      state: done.has(kind) ? 'done' : 'assigned',
      assignedTo: `u${i}`,
      nickname: PEOPLE[i]!,
      isMine: i === 0,
      doneBy: done.has(kind) ? PEOPLE[i]! : null,
      canDo: !done.has(kind) && phase !== 'early' && (i === 0 || phase === 'rescue'),
      as: done.has(kind) || phase === 'early' ? null : i === 0 ? 'done' : phase === 'rescue' ? 'rescued' : null,
      perfect: false,
      score: null,
      run: null,
    })),
    jobsDone: done.size,
    jobsTotal: 5,
    caress: { isMyTask: false, doneByMe: done.has('caress'), people: [] },
    me: { away: false, onRota: true, streak: samDay, bestStreak: samDay, earnedToday: done.size * 10 },
    lastClose: last,
    devSeed: true,
    sparkle: false,
    wallet: { points: done.size * 10, today: done.size * 10, capReached: false },
    records: [],
    myBests: [],
    pot: 0,
    outfit: null,
    room: {},
    newLeader: false,
  });
  return {
    devSeed: jest.fn(async (_timezone?: string) => view()),
    doJob: jest.fn(async (_id: string, kind: string) => {
      done.add(kind);
      return view();
    }),
    caress: jest.fn(async (_id: string) => {
      done.add('caress');
      return view();
    }),
    devOthers: jest.fn(async (_id: string) => {
      for (const k of KINDS.slice(1)) done.add(k);
      return view();
    }),
    devSkip: jest.fn(async (_id: string, to: 'jobs' | 'rescue' | 'next_day') => {
      if (to === 'next_day') {
        const full = KINDS.every((k) => done.has(k));
        last = { day: '2026-12-18', outcome: full ? 'full' : 'nothing', step: full ? 1 : 0, samDayBefore: samDay, samDayAfter: samDay + (full ? 1 : 0), jobsDone: KINDS.filter((k) => done.has(k)).length, jobsTotal: 5 };
        if (full) samDay += 1;
        calendar += 1;
        done = new Set();
        phase = 'early';
      } else phase = to;
      return view();
    }),
  };
}

async function show(api: ReturnType<typeof pretendServer>, onBack = jest.fn()) {
  const services = {
    api,
    identity: {},
    device: { timezone: () => 'Europe/London', share: async () => {}, appVersion: '0.1.0' },
    analytics: { track: jest.fn() },
    crash: { report: jest.fn() },
    store: {},
  } as unknown as Services;
  const shown = await render(
    <ServicesProvider services={services}>
      <CareTestScreen onBack={onBack} />
    </ServicesProvider>,
  );
  return { onBack, close: async () => void (await shown.unmount()) };
}

describe('Care test screen (M4a, test builds only)', () => {
  it('is a full page: a back arrow top left, and nothing made until asked', async () => {
    const api = pretendServer();
    const { onBack } = await show(api);
    expect(screen.getByTestId('care-test-seed')).toBeTruthy();
    expect(api.devSeed).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('care-test-back'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('opens the test group in the phone\'s time zone: Sam at day 0, five jobs with names, what he says', async () => {
    const api = pretendServer();
    await show(api);
    await fireEvent.press(screen.getByTestId('care-test-seed'));
    expect(await screen.findByTestId('care-test-sam-day')).toHaveTextContent('Day 0 of 30');
    expect(api.devSeed).toHaveBeenCalledWith('Europe/London');
    expect(screen.getByTestId('care-test-sam')).toHaveTextContent('sam m day 0');
    expect(screen.getByTestId('care-test-phase')).toHaveTextContent('7am to 9pm: do your own job');
    expect(screen.getByTestId('care-test-mood')).toHaveTextContent('STARVING');
    expect(screen.getByTestId('care-test-line')).toHaveTextContent('Is it food time?');
    for (const kind of KINDS) expect(screen.getByTestId(`care-test-row-${kind}`)).toBeTruthy();
    expect(screen.getByText('Meal · You (you)')).toBeTruthy();
    expect(screen.getByText('Shower · Sara')).toBeTruthy();
    // Before 9pm only your own job has a button.
    expect(screen.getByTestId('care-test-job-meal')).toBeTruthy();
    expect(screen.queryByTestId('care-test-job-shower')).toBeNull();
  });

  it('moves a day at a time: your job, the others do theirs, next day, and Sam is on day 1', async () => {
    const api = pretendServer();
    await show(api);
    await fireEvent.press(screen.getByTestId('care-test-seed'));
    await fireEvent.press(await screen.findByTestId('care-test-job-meal'));
    await waitFor(() => expect(screen.getByTestId('care-test-state-meal')).toHaveTextContent('Done'));
    expect(api.doJob).toHaveBeenCalledWith('g1', 'meal');
    expect(screen.getByTestId('care-test-needs')).toHaveTextContent('Hunger 100% · Hygiene 0% · Brain 0% · Fitness 0% · Room 0%');

    await fireEvent.press(screen.getByTestId('care-test-others'));
    await waitFor(() => expect(screen.getByTestId('care-test-mood')).toHaveTextContent('HAPPY'));
    expect(screen.getByText("Today's jobs · 5 of 5 done")).toBeTruthy();

    await fireEvent.press(screen.getByTestId('care-test-skip-next'));
    await waitFor(() => expect(screen.getByTestId('care-test-sam-day')).toHaveTextContent('Day 1 of 30'));
    expect(api.devSkip).toHaveBeenCalledWith('g1', 'next_day');
    expect(screen.getByTestId('care-test-last')).toHaveTextContent('Last night: All jobs done (5 of 5), day 0 to day 1');
    expect(screen.getByTestId('care-test-sam')).toHaveTextContent('sam m day 1');
    expect(screen.getByTestId('care-test-phase')).toHaveTextContent('Before 7am: jobs not open yet');
    expect(screen.queryByTestId('care-test-job-meal')).toBeNull();
  });

  it('after 9pm every undone job can be rescued, and Sam names who missed', async () => {
    const api = pretendServer();
    await show(api);
    await fireEvent.press(screen.getByTestId('care-test-seed'));
    await fireEvent.press(await screen.findByTestId('care-test-skip-rescue'));
    await waitFor(() => expect(screen.getByTestId('care-test-phase')).toHaveTextContent('After 9pm: anyone can rescue'));
    expect(screen.getByTestId('care-test-line')).toHaveTextContent('Sara, one job. You had one job.');
    await fireEvent.press(screen.getByTestId('care-test-job-shower'));
    await waitFor(() => expect(api.doJob).toHaveBeenCalledWith('g1', 'shower'));
  });

  it('a double tap, or tapping other buttons while it waits, sends one request', async () => {
    const api = pretendServer();
    let release: () => void = () => {};
    const first = api.devSkip.getMockImplementation()!;
    api.devSkip.mockImplementationOnce(async (groupId, to) => {
      await new Promise<void>((resolve) => (release = resolve));
      return first(groupId, to);
    });
    await show(api);
    await fireEvent.press(screen.getByTestId('care-test-seed'));
    const next = await screen.findByTestId('care-test-skip-next');
    await fireEvent.press(next);
    await fireEvent.press(next);
    await fireEvent.press(next);
    await fireEvent.press(screen.getByTestId('care-test-others'));
    await fireEvent.press(screen.getByTestId('care-test-job-meal'));
    expect(api.devSkip).toHaveBeenCalledTimes(1);
    expect(api.devOthers).not.toHaveBeenCalled();
    expect(api.doJob).not.toHaveBeenCalled();
    release();
    await waitFor(() => expect(screen.getByTestId('care-test-phase')).toHaveTextContent('Before 7am: jobs not open yet'));
    // And it works again afterwards.
    await fireEvent.press(screen.getByTestId('care-test-others'));
    await waitFor(() => expect(api.devOthers).toHaveBeenCalledTimes(1));
  });

  it('no connection in the middle: the screen keeps what it had and says so', async () => {
    const api = pretendServer();
    await show(api);
    await fireEvent.press(screen.getByTestId('care-test-seed'));
    await screen.findByTestId('care-test-sam-day');
    api.doJob.mockRejectedValueOnce(new Error(''));
    await fireEvent.press(screen.getByTestId('care-test-job-meal'));
    expect(await screen.findByTestId('care-test-problem')).toHaveTextContent("Something went wrong. That's on us.");
    expect(screen.getByTestId('care-test-sam-day')).toHaveTextContent('Day 0 of 30');
    expect(screen.getByTestId('care-test-state-meal')).toHaveTextContent('Not done');
    await fireEvent.press(screen.getByTestId('care-test-job-meal'));
    await waitFor(() => expect(screen.getByTestId('care-test-state-meal')).toHaveTextContent('Done'));
  });

  it('closed and opened again: the group is found again as it was, not made twice', async () => {
    const api = pretendServer();
    const one = await show(api);
    await fireEvent.press(screen.getByTestId('care-test-seed'));
    await fireEvent.press(await screen.findByTestId('care-test-job-meal'));
    await waitFor(() => expect(screen.getByTestId('care-test-state-meal')).toHaveTextContent('Done'));
    await one.close();
    await show(api);
    await fireEvent.press(screen.getByTestId('care-test-seed'));
    await waitFor(() => expect(screen.getByTestId('care-test-state-meal')).toHaveTextContent('Done'));
  });

  it('a caress counts once: the button says so afterwards', async () => {
    const api = pretendServer();
    await show(api);
    await fireEvent.press(screen.getByTestId('care-test-seed'));
    await fireEvent.press(await screen.findByTestId('care-test-caress'));
    await waitFor(() => expect(screen.getByText('Caressed today')).toBeTruthy());
    expect(api.caress).toHaveBeenCalledTimes(1);
  });

  it('when the server says no, its words are shown and the screen keeps working', async () => {
    const api = pretendServer();
    api.devSeed.mockRejectedValueOnce(new Error('Group not found.'));
    await show(api);
    await fireEvent.press(screen.getByTestId('care-test-seed'));
    expect(await screen.findByTestId('care-test-problem')).toHaveTextContent('Group not found.');
    await fireEvent.press(screen.getByTestId('care-test-seed'));
    expect(await screen.findByTestId('care-test-sam-day')).toHaveTextContent('Day 0 of 30');
    expect(screen.queryByTestId('care-test-problem')).toBeNull();
  });
});

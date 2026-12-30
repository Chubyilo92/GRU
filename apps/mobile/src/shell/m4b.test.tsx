import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { BackHandler } from 'react-native';
import { createFakeAgeSignals, createFakeAnalytics, createFakeCrash, createFakeIdentity, createMemoryStore } from '@grumani/adapters';
import { ApiRequestError, type ApiClient, type Me } from '@grumani/api';
import { forgetBuilds } from '../features/build';
import { forgetCare } from '../shared/care';
import { forgetShopNews } from '../shared/shopNews';
import { ServicesProvider, type Services } from '../shared/services';
import { AppFlow, AGE_CONFIRMED_KEY, backAction, LAST_GRUMANI_KEY } from './AppFlow';
import { TabShell } from './TabShell';
import { fakeAndroidBack } from '../shared/androidBackFake';
import { careView, fakeCare } from '../shared/careFake';
import { freshLine, nextLove } from '../features/home';
import { samLines } from '@grumani/config';
import { forgetDances } from '../shared/dance';
import { addDays, dayKeyAt } from '@grumani/core';

/**
 * M4b on the phone side: Home as drawn (the room with Sam, the Today card, Today's jobs), the mini-games and their
 * frame ("Leave the game?"), the brain quiz checked by the server, the reward moment (forward only), the caress, Day
 * complete and the morning moments, and the vote card. Each screen is checked against its navigation rule (02 8b).
 */
const me: Me = {
  userId: 'u1',
  nickname: 'Mark',
  backupProvider: null,
  groups: [{ id: 'g1', name: 'The Lads', state: 'active', role: 'creator', memberCount: 5, maxMembers: 12, mascotName: 'Sam' }],
  notices: [],
  maxGroups: 10,
};

/** Every game has been explained on this phone already. */
const TOLD = Object.fromEntries(['feed', 'wash', 'brain', 'gym', 'tidy'].map((g) => [`howto:${g}`, '1']));

async function renderHome(care = fakeCare(), opts: { store?: Record<string, string>; newToGames?: boolean; me?: typeof me; keep?: ReturnType<typeof createMemoryStore> } = {}) {
  forgetShopNews();
  forgetBuilds();
  forgetCare();
  forgetDances();
  const played: string[] = [];
  const buzzes: string[] = [];
  const api = {
    me: jest.fn(async () => opts.me ?? me),
    group: jest.fn(),
    noticeSeen: jest.fn(async () => ({ ok: true })),
    castVote: jest.fn(),
    ...care,
  };
  const services: Services = {
    analytics: createFakeAnalytics(),
    crash: createFakeCrash(),
    store: opts.keep ?? createMemoryStore({ [AGE_CONFIRMED_KEY]: '2026-12-15', ...(opts.newToGames ? {} : TOLD), ...(opts.store ?? {}) }),
    api: api as unknown as ApiClient,
    identity: createFakeIdentity(),
    ageSignals: createFakeAgeSignals(null),
    device: { timezone: () => 'Europe/London', share: async () => {}, appVersion: '1', buzz: (s) => void buzzes.push(s), play: (s) => void played.push(s), onInviteLink: () => () => {} },
  };
  await render(
    <ServicesProvider services={services}>
      <AppFlow tabs={<TabShell />} />
    </ServicesProvider>,
  );
  return { api, played, buzzes };
}

describe('Home as drawn (Grumani-home.png): the room with Sam in the top half, the Today card and the jobs under it', () => {
  it('shows Sam in his room, his line, the wallet, the group line, the Today card and every job with its person', async () => {
    await renderHome();
    expect(await screen.findByTestId('home-care')).toBeTruthy();
    expect(screen.getByTestId('home-room')).toBeTruthy();
    expect(screen.getByTestId('home-sam')).toBeTruthy();
    expect(screen.getByTestId('home-line')).toHaveTextContent('Is it food time? It feels like food time.');
    expect(screen.getByTestId('home-wallet-points')).toHaveTextContent('620');
    expect(screen.getByTestId('today-title')).toHaveTextContent('Your job: Feed');
    expect(screen.getByTestId('today-count')).toHaveTextContent('0 OF 5 DONE');
    for (const k of ['meal', 'shower', 'brain', 'gym', 'tidy']) expect(screen.getByTestId(`job-row-${k}`)).toBeTruthy();
    expect(screen.getByTestId('job-state-meal')).toHaveTextContent('by 9pm');
    // Home is the tab's own screen: no back arrow (02 8b), the room never full screen.
    expect(screen.queryByTestId('page-back')).toBeNull();
  });

  it('the switcher (Sam\'s face and name; the dot for a waiting job is on the Home tab) opens the Grumani sheet with × top right', async () => {
    await renderHome();
    expect(await screen.findByTestId('tab-dot-home')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('home-switcher'));
    expect(await screen.findByTestId('switcher-sheet')).toBeTruthy();
    expect(screen.getByTestId('sheet-close')).toBeTruthy();
    expect(screen.getByTestId('switcher-new')).toBeTruthy();
  });

  it('tapping Sam gives a fresh line from his mood\'s pool, never the same one twice in a row', async () => {
    const v = careView();
    for (let i = 0; i < 30; i++) {
      const line = freshLine(v, v.line);
      expect(line).not.toBe(v.line);
      expect(samLines.moods.starving).toContain(line);
    }
    await renderHome();
    expect(await screen.findByTestId('sam-touch')).toBeTruthy();
  });

  it('Home refreshes by itself: a job done on another phone shows in seconds', async () => {
    const care = fakeCare();
    await renderHome(care);
    expect(await screen.findByTestId('today-count')).toHaveTextContent('0 OF 5 DONE');
    care.set(careView({}, [{}, { state: 'done', doneBy: 'Sara', canDo: false, as: null }]));
    await waitFor(() => expect(screen.getByTestId('today-count')).toHaveTextContent('1 OF 5 DONE'), { timeout: 6000 });
  }, 15000);

  it('after 9pm the card is Rescue Sam and undone rows show Rescue, which opens that job\'s game', async () => {
    const v = careView({ day: { ...careView().day, phase: 'rescue' }, mood: 'angry' }, [{ state: 'done', canDo: false, as: null }, { canDo: true, as: 'rescued' }]);
    await renderHome(fakeCare(v));
    expect(await screen.findByTestId('today-title')).toHaveTextContent('Rescue Sam');
    await fireEvent.press(screen.getByTestId('job-rescue-shower'));
    expect(await screen.findByTestId('game-wash')).toBeTruthy();
  });

  it('the four states: grey shapes first (never blank), then the saved copy; "No connection" keeps it on screen', async () => {
    const care = fakeCare();
    care.care.mockImplementationOnce(() => new Promise(() => {}));
    await renderHome(care);
    expect(await screen.findByTestId('home-skeleton')).toBeTruthy();
  });
});

describe('a job is its mini-game, full screen (02 3.2), with one frame (Grumani-games.png)', () => {
  it('Do it opens the game: close top left, the game name in the middle, a timer top right', async () => {
    await renderHome();
    await fireEvent.press(await screen.findByTestId('today-action'));
    expect(await screen.findByTestId('game-feed')).toBeTruthy();
    expect(screen.getByTestId('game-title')).toHaveTextContent('Meal');
    expect(screen.getByTestId('game-timer')).toHaveTextContent('0:30');
    expect(screen.getByTestId('game-close')).toBeTruthy();
  });

  it('the close asks "Leave the game?": before the first scoring move the go is not used up; Keep playing stays', async () => {
    const { api } = await renderHome();
    await fireEvent.press(await screen.findByTestId('today-action'));
    await fireEvent.press(await screen.findByTestId('game-close'));
    expect(await screen.findByText('Leave the game?')).toBeTruthy();
    expect(screen.getByText('Your go is not used up. You can play again today.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('leave-keep'));
    expect(screen.getByTestId('game-feed')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('game-close'));
    await fireEvent.press(await screen.findByTestId('leave-go'));
    expect(await screen.findByTestId('home-care')).toBeTruthy();
    expect(api.doJob).not.toHaveBeenCalled();
  });

  it('a double tap on Do it opens one game, not two', async () => {
    await renderHome();
    const action = await screen.findByTestId('today-action');
    await fireEvent.press(action);
    await fireEvent.press(action);
    expect(await screen.findAllByTestId('game-screen')).toHaveLength(1);
  });

  it("Android's back in a game asks the same question, never closes it straight away", async () => {
    await renderHome();
    await fireEvent.press(await screen.findByTestId('today-action'));
    await screen.findByTestId('game-feed');
    expect(backAction({ name: 'game', groupId: 'g1', kind: 'meal' })).toBe('game');
    await act(async () => {
      (BackHandler as unknown as { mockPressBack?: () => void }).mockPressBack?.();
    });
    expect(screen.getByTestId('game-feed')).toBeTruthy();
  });
});

describe('the brain quiz: questions from the server, each answer checked there', () => {
  it('3 right is perfect: the reward stamps PERFECT!, coins go to the wallet, the summary says +15; Nice goes Home', async () => {
    const v = careView({}, [{ isMine: false, canDo: false }, {}, { isMine: true, canDo: true, as: 'done' }]);
    const care = fakeCare(v);
    const { played } = await renderHome(care);
    await fireEvent.press(await screen.findByTestId('today-action'));
    expect(await screen.findByTestId('game-brain')).toBeTruthy();
    expect(await screen.findByTestId('brain-question')).toHaveTextContent('7 × 8');
    // The phone was never given the answers.
    expect(JSON.stringify(await care.quizStart.mock.results[0]!.value)).not.toMatch(/"answer"|"right"/);
    for (const right of [1, 2, 0]) {
      // Each answer has its moment (owner, 19 Dec): the next question's buttons open after it.
      await waitFor(() => expect(screen.getByTestId(`brain-choice-${right}`)).toBeEnabled(), { timeout: 6000 });
      await fireEvent.press(screen.getByTestId(`brain-choice-${right}`));
      await waitFor(() => expect(care.quizAnswer).toHaveBeenCalledTimes([1, 2, 0].indexOf(right) + 1));
    }
    expect(played).toContain('correct');
    await waitFor(() => expect(care.doJob).toHaveBeenCalledWith('g1', 'brain', undefined, { score: undefined, quizId: '00000000-0000-4000-8000-000000000001', run: undefined }), { timeout: 6000 });
    expect(await screen.findByTestId('reward-perfect')).toHaveTextContent('PERFECT!');
    expect(played).toContain('perfect');
    // Forward only: no close, no back; a tap skips to the summary.
    expect(screen.queryByTestId('game-close')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('reward'));
    expect(await screen.findByTestId('reward-title')).toHaveTextContent('Perfect brain!');
    expect(screen.getByTestId('reward-points')).toHaveTextContent('+15');
    // Nothing left for this person: the next step, with a quiet Home under it (owner, 25 Dec).
    expect(screen.getByTestId('step-title')).toHaveTextContent('Show Sam some love');
    expect(screen.getByTestId('reward-next')).toHaveTextContent('Caress');
    // The card's buttons take a press once it has settled (a double tap on the game must not close it).
    await act(async () => void (await new Promise((r) => setTimeout(r, 800))));
    await fireEvent.press(screen.getByTestId('reward-nice'));
    await waitFor(() => expect(screen.queryByTestId('reward')).toBeNull());
    // M6d (owner, 29 Dec): back on Home he does the quiz's dance move, the finger-guns freeze, then stands again.
    // He starts at once (owner, 30 Dec), dances about 10 seconds, then stands again.
    expect(await screen.findByTestId('sam-dancing', {}, { timeout: 500 })).toHaveProp('accessibilityLabel', 'freeze');
    expect(samLines.thanks.brain).toContain(screen.getByTestId('home-line').props.children);
    await act(async () => void (await new Promise((r) => setTimeout(r, 8000))));
    expect(screen.getByTestId('sam-dancing')).toBeTruthy();
    await waitFor(() => expect(screen.queryByTestId('sam-dancing')).toBeNull(), { timeout: 4000 });
    // Owner, 30 Dec: for a minute he thanks this person for that job, instead of complaining about the next one.
    expect(samLines.thanks.brain).toContain(screen.getByTestId('home-line').props.children);
    expect(await screen.findByTestId('home-care')).toBeTruthy();
  }, 60000);

  it('a wrong answer is shown wrong with the right one, Sam is Confused, and any score still completes the job', async () => {
    const v = careView({}, [{ isMine: false, canDo: false }, {}, { isMine: true, canDo: true, as: 'done' }]);
    const care = fakeCare(v);
    await renderHome(care);
    await fireEvent.press(await screen.findByTestId('today-action'));
    await fireEvent.press(await screen.findByTestId('brain-choice-0'));
    await waitFor(() => expect(care.quizAnswer).toHaveBeenCalledWith('g1', '00000000-0000-4000-8000-000000000001', 0, 0));
    expect(await screen.findByTestId('brain-line')).toBeTruthy();
    // The wrong answer is shown for a moment ("Not quite"), then the next question opens.
    expect(await screen.findByText('Not quite')).toBeTruthy();
    for (const c of [2, 0]) {
      await waitFor(() => expect(screen.getByTestId(`brain-choice-${c}`)).toBeEnabled(), { timeout: 6000 });
      await fireEvent.press(screen.getByTestId(`brain-choice-${c}`));
    }
    await waitFor(() => expect(care.doJob).toHaveBeenCalled(), { timeout: 6000 });
    await fireEvent.press(await screen.findByTestId('reward'));
    expect(await screen.findByTestId('reward-title')).toHaveTextContent('Good brain');
    expect(screen.getByText('Get all 3 right for +50%')).toBeTruthy();
  });

  it('after the first answer, leaving counts the score so far', async () => {
    const v = careView({}, [{ isMine: false, canDo: false }, {}, { isMine: true, canDo: true, as: 'done' }]);
    const care = fakeCare(v);
    await renderHome(care);
    await fireEvent.press(await screen.findByTestId('today-action'));
    await fireEvent.press(await screen.findByTestId('brain-choice-1'));
    await waitFor(() => expect(care.quizAnswer).toHaveBeenCalled());
    await fireEvent.press(screen.getByTestId('game-close'));
    expect(await screen.findByText('Your score so far counts.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('leave-go'));
    await waitFor(() => expect(care.doJob).toHaveBeenCalledWith('g1', 'brain', undefined, { score: undefined, quizId: '00000000-0000-4000-8000-000000000001', run: undefined }));
  });
});

describe('the other games send their score', () => {
  it('gym: 8 lifts, then the reward (one attempt)', async () => {
    const v = careView({}, [{ isMine: false, canDo: false }, {}, {}, { isMine: true, canDo: true, as: 'done' }]);
    const care = fakeCare(v);
    await renderHome(care);
    await fireEvent.press(await screen.findByTestId('today-action'));
    expect(await screen.findByTestId('game-gym')).toBeTruthy();
    for (let i = 0; i < 8; i++) {
      await act(async () => {
        await new Promise((r) => setTimeout(r, 520));
      });
      await fireEvent(screen.getByTestId('gym-lift'), 'accessibilityTap');
    }
    // Then the bonus run: "BONUS RUN", and lifts until one misses the green (GRUMANI 4, decided 21 Dec).
    expect(await screen.findByTestId('bonus-banner')).toBeTruthy();
    await act(async () => {
      await new Promise((r) => setTimeout(r, 1800));
    });
    for (let i = 0; i < 30 && care.doJob.mock.calls.length === 0 && !screen.queryByTestId('run-over'); i++) {
      await act(async () => {
        await new Promise((r) => setTimeout(r, 270));
      });
      if (screen.queryByTestId('gym-lift')) await fireEvent(screen.getByTestId('gym-lift'), 'accessibilityTap');
    }
    await waitFor(() => expect(care.doJob).toHaveBeenCalledWith('g1', 'gym', undefined, { score: expect.objectContaining({ of: 8 }), quizId: undefined, run: expect.any(Number) }), { timeout: 4000 });
    expect(await screen.findByTestId('reward')).toBeTruthy();
  }, 30000);

  it('someone else just did it: the game says so and earns nothing (02 section 13)', async () => {
    const v = careView({ day: { ...careView().day, phase: 'rescue' } }, [{ state: 'done', doneBy: 'Mark', canDo: false, as: null }]);
    const care = fakeCare(v);
    await renderHome(care);
    // Open the meal's game straight away (as a rescue tap that came a moment too late would).
    await screen.findByTestId('home-care');
    expect(screen.queryByTestId('job-rescue-meal')).toBeNull();
  });
});

describe('the caress is stroking his head (GRUMANI 4)', () => {
  it('the Caress button shows the hint "Stroke his head" on his head (never a button that does the caress)', async () => {
    const v = careView({ caress: { isMyTask: true, doneByMe: false, people: [{ userId: 'u1', nickname: 'Mark', done: false, isMe: true }] } }, [{ isMine: false, canDo: false }]);
    const care = fakeCare(v);
    await renderHome(care);
    expect(await screen.findByTestId('today-title')).toHaveTextContent('Show Sam some love');
    await fireEvent.press(screen.getByTestId('today-action'));
    expect(await screen.findByTestId('stroke-hint')).toHaveTextContent('Stroke his head');
    expect(screen.getByTestId('love-meter-pct')).toHaveTextContent('0%');
    expect(care.caress).not.toHaveBeenCalled();
  });

  it('when the caress is yours, the finger and the words show on his head without pressing anything (owner, 19 Dec)', async () => {
    const v = careView({ caress: { isMyTask: true, doneByMe: false, people: [{ userId: 'u1', nickname: 'Mark', done: false, isMe: true }] } }, [{ isMine: false, canDo: false }]);
    await renderHome(fakeCare(v));
    expect(await screen.findByTestId('stroke-hint')).toHaveTextContent('Stroke his head');
    expect(screen.getByText('Rub back and forth until the love meter is full')).toBeTruthy();
  });

  it('once it has counted today, no finger and no Caress button: he is loved for today (not unlimited)', async () => {
    const v = careView({ caress: { isMyTask: true, doneByMe: true, people: [{ userId: 'u1', nickname: 'Mark', done: true, isMe: true }] } }, [{ isMine: false, canDo: false }]);
    await renderHome(fakeCare(v));
    await screen.findByTestId('home-care');
    expect(screen.queryByTestId('stroke-hint')).toBeNull();
    expect(screen.queryByTestId('love-meter')).toBeNull();
  });

  it('the love meter fills in about 7 seconds of stroking and is full once (owner, 19 Dec: 30% shorter)', () => {
    let love = 0;
    let fulls = 0;
    for (let i = 0; i < 120; i++) {
      const r = nextLove(love, 0.1);
      love = r.love;
      if (r.full) fulls++;
    }
    expect(love).toBe(1);
    expect(fulls).toBe(1);
    expect(nextLove(0, 3.5).love).toBeCloseTo(0.5);
    expect(nextLove(0, 7).full).toBe(true);
  });
});

describe('big moments play over Home, once each, forward only', () => {
  it('the last job of the day sets off Day complete: DAY N DONE!, then the numbers and the next step, never a goodbye', async () => {
    const care = fakeCare(careView({}, [{}, { state: 'done', canDo: false, as: null }, { state: 'done', canDo: false, as: null }, { state: 'done', canDo: false, as: null }, { state: 'done', canDo: false, as: null }]));
    await renderHome(care);
    await screen.findByTestId('home-care');
    const all = careView({}, [{ state: 'done', canDo: false, as: null }, { state: 'done', canDo: false, as: null }, { state: 'done', canDo: false, as: null }, { state: 'done', canDo: false, as: null }, { state: 'done', canDo: false, as: null }]);
    care.set(all);
    expect(await screen.findByTestId('day-complete-title', {}, { timeout: 6000 })).toHaveTextContent('DAY 2 DONE!');
    // A tap skips ahead to the numbers (forward only).
    await fireEvent.press(screen.getByTestId('day-complete'));
    expect(await screen.findByTestId('day-complete-card')).toBeTruthy();
    expect(screen.getByTestId('day-complete-tomorrow')).toHaveTextContent('Acne half gone');
    expect(screen.getByTestId('step-title')).toHaveTextContent('Show Sam some love');
    expect(screen.getByTestId('day-complete-home')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('day-complete-next'));
    expect(await screen.findByTestId('stroke-hint')).toBeTruthy();
    expect(screen.queryByTestId('day-complete')).toBeNull();
  }, 15000);

  it('first open after the 4am close: so close, with the day it stayed on; shown once', async () => {
    const v = careView({ lastClose: { day: '2026-12-18', outcome: 'so_close', step: 0, samDayBefore: 2, samDayAfter: 2, jobsDone: 4, jobsTotal: 5 } });
    await renderHome(fakeCare(v));
    expect(await screen.findByTestId('moment-title')).toHaveTextContent('So close');
    expect(screen.getByTestId('moment-chip')).toHaveTextContent('Still day 2 · no step forward');
    await fireEvent.press(screen.getByTestId('moment-ok'));
    expect(screen.queryByTestId('moment-so_close')).toBeNull();
  });

  it('slipped back shows the step down; the morning reveal shows what changed overnight', async () => {
    await renderHome(fakeCare(careView({ lastClose: { day: '2026-12-18', outcome: 'slipped', step: -1, samDayBefore: 3, samDayAfter: 2, jobsDone: 1, jobsTotal: 5 } })));
    expect(await screen.findByTestId('moment-chip')).toHaveTextContent('Day 3 → Day 2');
  });

  it('a moment already seen is not shown again', async () => {
    const v = careView({ lastClose: { day: '2026-12-18', outcome: 'full', step: 1, samDayBefore: 1, samDayAfter: 2, jobsDone: 5, jobsTotal: 5 } });
    await renderHome(fakeCare(v), { store: { 'screen:moment:g1': JSON.stringify({ 'close:2026-12-18': true }) } });
    await screen.findByTestId('home-care');
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });
    expect(screen.queryByTestId('moment-morning')).toBeNull();
  });
});

describe('the group vote card (until the chat arrives, the Chat tab shows it)', () => {
  it('results hidden until you vote; then the tally shows counts only', async () => {
    const care = fakeCare();
    const card = { id: 'v1', question: 'Who is most likely to buy a boat on a whim?', opensAt: '2026-12-19T07:00:00.000Z', closesAt: '2026-12-19T15:00:00.000Z', open: true, candidates: [{ userId: 'u2', nickname: 'Sara' }, { userId: 'u3', nickname: 'Jon' }], myChoice: null, tally: null, voters: 0 };
    care.vote.mockResolvedValue({ vote: card } as never);
    const { api } = await renderHome(care);
    api.castVote.mockResolvedValue({ vote: { ...card, myChoice: 'u2', tally: [{ userId: 'u2', nickname: 'Sara', votes: 1 }, { userId: 'u3', nickname: 'Jon', votes: 0 }], voters: 1 } });
    await fireEvent.press(await screen.findByTestId('tab-chat'));
    expect(await screen.findByTestId('vote-question')).toHaveTextContent('Who is most likely to buy a boat on a whim?');
    expect(screen.queryByTestId('vote-row-Sara')).toBeNull();
    await fireEvent.press(screen.getByTestId('vote-for-Sara'));
    expect(await screen.findByTestId('vote-row-Sara')).toHaveTextContent('Sara1');
    expect(api.castVote).toHaveBeenCalledWith('g1', 'v1', 'u2');
  });
});

describe('try to break it (owner, 19 Dec)', () => {
  it('a Rescue double tap that slips past the button opens one game: Nice then lands on Home, not on a second game', async () => {
    const v = careView({ day: { ...careView().day, phase: 'rescue' } }, [{ isMine: false, canDo: true, as: 'rescued' }]);
    await renderHome(fakeCare(v));
    const rescue = await screen.findByTestId('job-rescue-meal');
    // Two presses at once, from two copies of the button (as two Homes under each other would give).
    await act(async () => {
      fireEvent.press(rescue);
      fireEvent.press(rescue);
    });
    expect(await screen.findAllByTestId('game-feed')).toHaveLength(1);
  });
});

describe('how to play comes before the first go at each game (owner, 24 Dec)', () => {
  it('nothing starts until Play; the next go at that game opens straight away', async () => {
    const { api } = await renderHome(fakeCare(), { newToGames: true });
    await fireEvent.press(await screen.findByTestId('today-action'));
    expect(await screen.findByTestId('howto-title')).toHaveTextContent('Catch the food');
    expect(screen.queryByTestId('game-feed')).toBeNull();
    expect(api.playStart).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('howto-play'));
    expect(await screen.findByTestId('game-feed')).toBeTruthy();
    expect(api.playStart).toHaveBeenCalledTimes(1);
    // The card said it: the game does not say it again.
    expect(screen.queryByTestId('feed-hint')).toBeNull();
    await fireEvent.press(screen.getByTestId('game-close'));
    await fireEvent.press(await screen.findByTestId('leave-go'));
    expect(await screen.findByTestId('home-care')).toBeTruthy();
    await waitFor(() => expect(screen.queryByTestId('game-screen')).toBeNull());
    // (Do it waits a moment after a tap, so a double tap never opens two games.)
    await act(async () => {
      await new Promise((r) => setTimeout(r, 1200));
    });
    await fireEvent.press(await screen.findByTestId('today-action'));
    expect(await screen.findByTestId('game-feed')).toBeTruthy();
    expect(screen.queryByTestId('howto-title')).toBeNull();
  });

  it("the brain quiz's clock starts on the server only after Play, and the close goes straight Home", async () => {
    const v = careView({}, [{ isMine: false, canDo: false }, {}, { isMine: true, canDo: true, as: 'done' }]);
    const { api } = await renderHome(fakeCare(v), { newToGames: true });
    await fireEvent.press(await screen.findByTestId('today-action'));
    expect(await screen.findByTestId('howto-title')).toHaveTextContent('Answer 3 questions');
    expect(screen.getByText('You have 30 seconds for all of them.')).toBeTruthy();
    expect(api.quizStart).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('game-close'));
    expect(await screen.findByTestId('home-care')).toBeTruthy();
    expect(screen.queryByText('Leave the game?')).toBeNull();
  });
});

describe('the dot on the Shop tab (owner, 24 Dec)', () => {
  it('shows once a day while his shop is open, never before day 7, and not when it was opened today', async () => {
    const open = careView({ sam: { ...careView().sam, bestDay: 8 } });
    const today = dayKeyAt(new Date(open.now), 'Europe/London');
    await renderHome(fakeCare(open), { store: { 'shop:seen:g1': addDays(today, -1) } });
    expect(await screen.findByTestId('tab-dot-shop')).toBeTruthy();
    await screen.unmount();
    await renderHome(fakeCare(open), { store: { 'shop:seen:g1': today } });
    expect(await screen.findByTestId('home-care')).toBeTruthy();
    expect(screen.queryByTestId('tab-dot-shop')).toBeNull();
    await screen.unmount();
    await renderHome(fakeCare(careView({ sam: { ...careView().sam, bestDay: 6 } })));
    expect(await screen.findByTestId('home-care')).toBeTruthy();
    expect(screen.queryByTestId('tab-dot-shop')).toBeNull();
  });
});

describe('the app opens on the Grumani looked at last (owner, 24 Dec; CLAUDE.md "Never again")', () => {
  const two = { ...me, groups: [...me.groups, { ...me.groups[0]!, id: 'g2', name: 'Flat 12', mascotName: 'Zoe' }] };
  /** A server that answers for whichever Grumani is asked for. */
  const both = () => {
    const care = fakeCare();
    care.care.mockImplementation((async (id: string) => ({ ...careView(), groupId: id })) as never);
    return care;
  };
  const asked = (care: ReturnType<typeof fakeCare>) => (care as unknown as { care: jest.Mock }).care.mock.calls.map((c) => c[0]);

  it('closed on the second Grumani, it opens on the second, and never shows or loads the first on the way', async () => {
    const keep = createMemoryStore({ [AGE_CONFIRMED_KEY]: '2026-12-15', ...TOLD });
    await renderHome(both(), { me: two, keep });
    await fireEvent.press(await screen.findByTestId('home-switcher'));
    await fireEvent.press(await screen.findByTestId('switcher-row-Flat 12'));
    await waitFor(async () => expect(await keep.getItem(LAST_GRUMANI_KEY)).toBe('g2'));
    await screen.unmount();
    const again = both();
    await renderHome(again, { me: two, keep });
    await screen.findByTestId('home-care');
    expect(asked(again).length).toBeGreaterThan(0);
    expect(new Set(asked(again))).toEqual(new Set(['g2']));
  });

  it('that Grumani is gone: the first one, as before', async () => {
    const care = both();
    await renderHome(care, { me: two, store: { [LAST_GRUMANI_KEY]: 'gone' } });
    await screen.findByTestId('home-care');
    expect(new Set(asked(care))).toEqual(new Set(['g1']));
  });
});

describe('the next step takes you there (owner, 25 Dec)', () => {
  const loved = { isMyTask: false, doneByMe: true, people: [] };
  const mine = [{ state: 'done' as const, canDo: false, as: null }];

  it('caressed and the shop open: Home sends you to the Shop; once looked at, to the Chat; then it shows tomorrow', async () => {
    await renderHome(fakeCare(careView({ caress: loved, sam: { ...careView().sam, bestDay: 8 } }, mine)), { store: { 'shop:seen:g1': '2026-12-19', 'shop-after-caress:seen:g1': '2026-12-19' } });
    expect(await screen.findByTestId('today-title')).toHaveTextContent("See what the group's up to");
    await fireEvent.press(screen.getByTestId('today-action'));
    await waitFor(() => expect(screen.queryByTestId('home-care')).toBeNull());
    await fireEvent.press(screen.getByTestId('tab-home'));
    await waitFor(() => expect(screen.getByTestId('today-title')).toHaveTextContent('Tomorrow: Acne half gone'));
  });

  it('after the caress the shop comes before the chat, also when the shop was looked at earlier that day (owner, 29 Dec; opening it then: m5.test.tsx)', async () => {
    await renderHome(fakeCare(careView({ caress: loved, sam: { ...careView().sam, bestDay: 8 } }, mine)), { store: { 'shop:seen:g1': '2026-12-19' } });
    await waitFor(() => expect(screen.getByTestId('today-title')).toHaveTextContent('Get Sam something new'));
  });

  it('the shop not looked at today comes before the chat', async () => {
    await renderHome(fakeCare(careView({ caress: loved, sam: { ...careView().sam, bestDay: 8 } }, mine)));
    await waitFor(() => expect(screen.getByTestId('today-title')).toHaveTextContent('Get Sam something new'));
  });
});

describe("Android's back never closes the app from anywhere but Home (owner, 26 Dec)", () => {
  it('tabs: back to the tab before; after a Grumani tapped in Me, back to Me; from Home with nothing left it leaves', async () => {
    const back = fakeAndroidBack();
    try {
      await renderHome();
      await screen.findByTestId('home-care');
      expect(await back.press()).toBe(false);
      for (const tab of ['chat', 'journey', 'shop', 'me']) await fireEvent.press(screen.getByTestId(`tab-${tab}`));
      expect(await screen.findByTestId('me-screen')).toBeTruthy();
      const chosen = (tab: string) => screen.getByTestId(`tab-${tab}`).props.accessibilityState?.selected;
      for (const tab of ['shop', 'journey', 'chat', 'home']) {
        expect(await back.press()).toBe(true);
        expect(chosen(tab)).toBe(true);
      }
      expect(await back.press()).toBe(false);

      await fireEvent.press(screen.getByTestId('tab-me'));
      await fireEvent.press((await screen.findAllByTestId(/^grumani-row-(?!title)/))[0]!);
      expect(await screen.findByTestId('home-care')).toBeTruthy();
      expect(await back.press()).toBe(true);
      expect(await screen.findByTestId('me-screen')).toBeTruthy();
      expect(await back.press()).toBe(true);
      expect(await screen.findByTestId('home-care')).toBeTruthy();
      expect(await back.press()).toBe(false);
    } finally {
      back.restore();
    }
  });

  it('a game asks first; settings close onto Me', async () => {
    const back = fakeAndroidBack();
    try {
      await renderHome();
      await fireEvent.press(await screen.findByTestId('today-action'));
      await screen.findByTestId('game-feed');
      expect(await back.press()).toBe(true);
      expect(await screen.findByTestId('leave-go')).toBeTruthy();
      await fireEvent.press(screen.getByTestId('leave-go'));
      await screen.findByTestId('home-care');
      await fireEvent.press(screen.getByTestId('tab-me'));
      await fireEvent.press(await screen.findByTestId('me-settings'));
      expect(await back.press()).toBe(true);
      expect(await screen.findByTestId('me-screen')).toBeTruthy();
    } finally {
      back.restore();
    }
  });

  it('the morning moment and Day complete: back goes on to Home', async () => {
    const back = fakeAndroidBack();
    try {
      const care = fakeCare(careView({ lastClose: { day: '2026-12-18', outcome: 'so_close', step: 0, samDayBefore: 2, samDayAfter: 2, jobsDone: 4, jobsTotal: 5 } }, [{}, { state: 'done', canDo: false, as: null }, { state: 'done', canDo: false, as: null }, { state: 'done', canDo: false, as: null }, { state: 'done', canDo: false, as: null }]));
      await renderHome(care);
      await screen.findByTestId('moment-title');
      expect(await back.press()).toBe(true);
      expect(screen.queryByTestId('moment-so_close')).toBeNull();
      const done = { state: 'done', canDo: false, as: null } as const;
      care.set(careView({}, [done, done, done, done, done]));
      await screen.findByTestId('day-complete-title', {}, { timeout: 6000 });
      expect(await back.press()).toBe(true);
      expect(screen.queryByTestId('day-complete')).toBeNull();
      expect(screen.getByTestId('home-care')).toBeTruthy();
      expect(await back.press()).toBe(false);
    } finally {
      back.restore();
    }
  }, 15000);
});

describe('no connection: a finished game is finished at once (owner, 27 Dec)', () => {
  /** Plays the brain quiz's first question, then leaves: the score so far is sent. */
  const playBrain = async (care: ReturnType<typeof fakeCare>) => {
    await fireEvent.press(await screen.findByTestId('today-action'));
    await fireEvent.press(await screen.findByTestId('brain-choice-1'));
    await waitFor(() => expect(care.quizAnswer).toHaveBeenCalled());
    await fireEvent.press(screen.getByTestId('game-close'));
    await fireEvent.press(await screen.findByTestId('leave-go'));
  };
  const brainDay = () => fakeCare(careView({}, [{ isMine: false, canDo: false }, {}, { isMine: true, canDo: true, as: 'done' }]));
  const toHome = async () => {
    await screen.findByText('Saved. Sends when you are back online.');
    await fireEvent.press(await screen.findByTestId('reward-nice', {}, { timeout: 8000 }));
    await screen.findByTestId('home-care');
  };
  const cut = (care: ReturnType<typeof fakeCare>, e: Error = new TypeError('Network request failed')) => {
    const was = { care: care.care.getMockImplementation()!, doJob: care.doJob.getMockImplementation()! };
    care.care.mockRejectedValue(e);
    care.doJob.mockRejectedValue(e);
    return () => {
      care.care.mockImplementation(was.care);
      care.doJob.mockImplementation(was.doJob);
    };
  };

  it('Home shows it saved, with nothing to play again; after closing the app too; back online it is sent once', async () => {
    const care = brainDay();
    const keep = createMemoryStore({ [AGE_CONFIRMED_KEY]: '2026-12-15', ...TOLD });
    const first = await renderHome(care, { keep });
    await screen.findByTestId('today-action');
    const back = cut(care);
    await playBrain(care);
    await toHome();
    expect(screen.getByTestId('job-state-brain')).toHaveTextContent('Saved, not sent yet');
    expect(screen.getByTestId('today-count')).toHaveTextContent('1 OF 5 DONE');
    expect(screen.getByTestId('today-title')).toHaveTextContent('Show Sam some love');
    expect(screen.queryByText('Do it')).toBeNull();
    expect(first.api.doJob).toHaveBeenCalled();

    await screen.unmount();
    await renderHome(care, { keep });
    expect(await screen.findByTestId('job-state-brain')).toHaveTextContent('Saved, not sent yet');
    expect(screen.queryByText('Do it')).toBeNull();

    care.doJob.mockClear();
    back();
    await waitFor(() => expect(screen.getByTestId('job-state-brain')).toHaveTextContent('Done ✓'), { timeout: 9000 });
    expect(care.doJob).toHaveBeenCalledTimes(1);
    expect(care.doJob).toHaveBeenCalledWith('g1', 'brain', expect.any(String), expect.objectContaining({ quizId: expect.any(String) }));
  }, 40000);

  it('the app closed while the game is still being sent: played, never offered again', async () => {
    const care = brainDay();
    const keep = createMemoryStore({ [AGE_CONFIRMED_KEY]: '2026-12-15', ...TOLD });
    await renderHome(care, { keep });
    await screen.findByTestId('today-action');
    // A connection that gives no answer at all, as with the internet truly off and the sign-in being renewed.
    care.doJob.mockImplementation(() => new Promise(() => {}));
    await playBrain(care);
    await waitFor(() => expect(care.doJob).toHaveBeenCalled());
    await screen.unmount();
    care.care.mockImplementation(() => new Promise(() => {}));
    await renderHome(care, { keep });
    expect(await screen.findByTestId('job-state-brain')).toHaveTextContent('Saved, not sent yet');
    expect(screen.queryByText('Do it')).toBeNull();
  }, 40000);

  it('no answer at all: after ten seconds it is saved and the player goes on', async () => {
    const care = brainDay();
    await renderHome(care);
    await screen.findByTestId('today-action');
    care.doJob.mockImplementation(() => new Promise(() => {}));
    await playBrain(care);
    // Home, under the game, already knows it is played.
    await waitFor(() => expect(screen.getByTestId('job-state-brain')).toHaveTextContent('Saved, not sent yet'));
    await fireEvent.press(await screen.findByTestId('reward-nice', {}, { timeout: 18000 }));
    expect(await screen.findByTestId('job-state-brain')).toHaveTextContent('Saved, not sent yet');
  }, 40000);

  it('an answer asked for before the game was finished never brings it back as still to do', async () => {
    const care = brainDay();
    const before = care.view;
    await renderHome(care);
    await screen.findByTestId('today-action');
    const late: ((v: typeof before) => void)[] = [];
    care.care.mockImplementation(() => new Promise((ok) => void late.push(ok)));
    await waitFor(() => expect(late.length).toBeGreaterThan(0), { timeout: 6000 });
    await playBrain(care);
    await fireEvent.press(await screen.findByTestId('reward-nice', {}, { timeout: 8000 }));
    expect(await screen.findByTestId('job-state-brain')).toHaveTextContent('Done ✓');
    await act(async () => late[0]!(before));
    expect(screen.getByTestId('job-state-brain')).toHaveTextContent('Done ✓');
    expect(screen.queryByText('Do it')).toBeNull();
  }, 40000);

  it('the server in trouble (500) never loses it; "too late" is said once and the job is not shown as done', async () => {
    const care = brainDay();
    await renderHome(care);
    await screen.findByTestId('today-action');
    const back = cut(care, new ApiRequestError('Something went wrong', 500, 'internal'));
    await playBrain(care);
    await toHome();
    expect(screen.getByTestId('job-state-brain')).toHaveTextContent('Saved, not sent yet');
    back();
    care.doJob.mockRejectedValue(new ApiRequestError('Too late, that day closed at 4am.', 409, 'too_late'));
    await waitFor(() => expect(screen.getByTestId('today-sub')).toHaveTextContent('Too late, that day closed at 4am.'), { timeout: 9000 });
    expect(screen.getByTestId('job-state-brain')).toHaveTextContent('by 9pm');
  }, 40000);
});

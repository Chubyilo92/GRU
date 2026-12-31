import { careView } from '../../shared/careFake';
import { messages } from '@grumani/config';
import { nextStep } from '../../shared/nextStep';
import { initialsOf, jobRows, todayCard } from './today';

/** 02 section 3.1: the Today card, row by row of its table, and Today's jobs. */
const done = { state: 'done' as const, canDo: false, as: null };

describe('the Today card shows only the thing that matters to you right now (02 section 3.1)', () => {
  it('4:00am to 7:00am: "Sam\'s asleep. Jobs open at 7am." and no button', () => {
    const c = todayCard(careView({ day: { ...careView().day, phase: 'early' } }));
    expect(c).toMatchObject({ situation: 'asleep', title: "Sam's asleep", sub: 'Jobs open at 7am', action: null });
  });
  it('you have a job, not done: "Your job: Shower", "by 9pm · +10, perfect +15", Do it', () => {
    const v = careView({}, [{ isMine: false, canDo: false }, { isMine: true, canDo: true }]);
    expect(todayCard(v)).toMatchObject({ situation: 'job', title: 'Your job: Shower', sub: 'by 9pm · +10, perfect +15', action: { type: 'job', kind: 'shower', label: 'Do it' } });
  });
  it('two jobs: "2 jobs: Shower, Gym", Do next takes the next one', () => {
    const v = careView({}, [{ isMine: false }, { isMine: true, canDo: true }, {}, { isMine: true, canDo: true }]);
    expect(todayCard(v)).toMatchObject({ situation: 'jobs', title: '2 jobs: Shower, Gym', sub: 'by 9pm · +10 each, perfect +15', action: { kind: 'shower', label: 'Do next' } });
  });
  describe('nothing left for you to do: the next step, one at a time, never a goodbye (owner, 25 Dec)', () => {
    const loved = { isMyTask: false, doneByMe: true, people: [] };
    const all = [done, done, done, done, done];
    const card = (v: ReturnType<typeof careView>, on: Parameters<typeof nextStep>[1] = {}) => todayCard(v, nextStep(v, on));

    it('not caressed today: the caress first, also when the shop is open; others may still have jobs', () => {
      for (const jobs of [[done], all]) for (const shopDue of [false, true]) expect(card(careView({}, jobs), { shopDue })).toMatchObject({ situation: 'next', title: 'Show Sam some love', sub: 'Stroke his head to fill the love meter', action: { type: 'caress', label: 'Caress' } });
      expect(card(careView({ base: 'f' }, [done])).sub).toBe('Stroke her head to fill the love meter');
    });
    it('caressed, shop open and not opened since the caress: the shop', () => {
      expect(card(careView({ caress: loved }, [done]), { shopDue: true })).toMatchObject({ title: 'Get Sam something new', sub: 'New items every 24h', action: { type: 'shop', label: 'Go to shop' } });
    });
    it('caressed, shop closed or already looked at: the chat, with how the day is going', () => {
      expect(card(careView({ caress: loved }, [done]))).toMatchObject({ title: "See what the group's up to", sub: '1 of 5 jobs done today', action: { type: 'chat', label: 'Open chat' } });
    });
    it('the chat was opened too: what changes tomorrow, still one tap from the chat', () => {
      expect(card(careView({ caress: loved }, all), { chatOpened: true })).toMatchObject({ title: 'Tomorrow: Acne half gone', sub: '5 of 5 jobs done today', action: { type: 'chat' } });
      expect(card(careView({ caress: loved }, [done]), { chatOpened: true })).toMatchObject({ title: 'Tomorrow: Acne half gone', sub: 'If all 5 jobs get done' });
    });
    it('alone in the group: invite someone instead of an empty chat', () => {
      expect(card(careView({ caress: loved }, all), { alone: true })).toMatchObject({ title: 'Sam needs more friends', sub: 'Invite someone to look after him', action: { type: 'invite', label: 'Invite' } });
    });
    it('your own job always comes first, and nothing ever says goodbye', () => {
      expect(card(careView({ caress: loved }), { shopDue: true }).situation).toBe('job');
      expect(JSON.stringify(messages)).not.toMatch(/see you tomorrow/i);
    });
  });
  it('after 9pm, jobs left: "Rescue Sam: 2 jobs left until 4am", Rescue', () => {
    const v = careView({ day: { ...careView().day, phase: 'rescue' } }, [done, done, { canDo: true, as: 'rescued' }, done, { canDo: true, as: 'rescued' }]);
    expect(todayCard(v)).toMatchObject({ situation: 'rescue', title: 'Rescue Sam', sub: '2 jobs left · until 4am', action: { type: 'job', kind: 'brain', label: 'Rescue' } });
  });
  it('you joined after birth: "You\'re on the rota from tomorrow. Caress today? +5"', () => {
    const v = careView({ me: { away: false, onRota: false, streak: 0, bestStreak: 0, earnedToday: 0 } }, [{ isMine: false, canDo: false }]);
    expect(todayCard(v)).toMatchObject({ situation: 'late_joiner', title: "You're on the rota from tomorrow", sub: 'Caress today? +5', action: { type: 'caress' } });
  });
  it('marked away and back in the app: the card says what happened and what to do, with the Caress button (owner, 28 Dec)', () => {
    const v = careView({ me: { away: true, onRota: false, streak: 0, bestStreak: 0, earnedToday: 0 } }, [{ isMine: false, canDo: false }]);
    expect(todayCard(v)).toMatchObject({
      situation: 'welcome_back',
      title: 'Welcome back!',
      sub: 'You were away, so your jobs went to the others. Stroke Sam to rejoin. Your next job comes tomorrow.',
      action: { type: 'caress', label: 'Caress' },
    });
  });

  it('marked away and back after 9pm with jobs still open: the rescue card comes first, because rescuing brings them back too', () => {
    const v = careView({ day: { ...careView().day, phase: 'rescue' }, me: { away: true, onRota: false, streak: 0, bestStreak: 0, earnedToday: 0 } }, [{ isMine: false, canDo: true }]);
    expect(todayCard(v).situation).toBe('rescue');
  });

  it('everyone away: "Sam fell asleep", any care wakes him (pronoun from the base)', () => {
    const v = careView({ base: 'f', sam: { ...careView().sam, frozen: true }, jobs: [] });
    expect(todayCard(v)).toMatchObject({ situation: 'frozen', title: 'Sam fell asleep', sub: 'Stroke her to wake her. Jobs come back tomorrow.', action: { type: 'caress', label: 'Caress' } });
    // Caressed: never a card with nothing to do (owner, 29 Dec: "it is unclear what to do").
    const woke = careView({ sam: { ...careView().sam, frozen: true }, jobs: [], caress: { isMyTask: false, doneByMe: true, people: [] } });
    expect(todayCard(woke)).toMatchObject({ situation: 'frozen', title: 'Sam is waking up', sub: 'Jobs come back tomorrow at 7am', action: { type: 'chat', label: 'Open chat' } });
    expect(todayCard(woke, nextStep(woke, { shopDue: true })).action).toMatchObject({ type: 'shop', label: 'Go to shop' });
  });
});

describe("Today's jobs: one row per job, then one per person caressing (02 section 3.1)", () => {
  it('initials in a circle, the job and who; your own row is lime; points grey until done, green when done, lime for perfect', () => {
    const v = careView({ caress: { isMyTask: false, doneByMe: false, people: [{ userId: 'k', nickname: 'Kai', done: true, isMe: false }] } }, [{}, done, { ...done, perfect: true }]);
    const rows = jobRows(v);
    expect(rows.map((r) => `${r.initials} ${r.what} · ${r.who} ${r.points}`)).toEqual(['You Feed · You +10', 'S Shower · Sara +10', 'J Brain · Jon +15 perfect', 'D Gym · Dan +10', 'T Tidy · Tom +10', 'K Caress · Kai +5']);
    expect(rows[0]).toMatchObject({ mine: true, pointsTone: 'grey', state: { text: 'by 9pm', tone: 'red' } });
    expect(rows[1]).toMatchObject({ pointsTone: 'green', state: { text: 'Done ✓', tone: 'green' } });
    expect(rows[2]!.pointsTone).toBe('lime');
    expect(rows[3]!.state).toEqual({ text: 'To do', tone: 'grey' });
    expect(rows[5]).toMatchObject({ what: 'Caress', state: { text: 'Done ✓' } });
  });
  it('before 7am every row says "Opens 7am"; after 9pm every undone row shows Rescue; a rescue says who', () => {
    expect(jobRows(careView({ day: { ...careView().day, phase: 'early' } })).every((r) => 'text' in r.state && r.state.text === 'Opens 7am')).toBe(true);
    const late = jobRows(careView({ day: { ...careView().day, phase: 'rescue' } }, [{ canDo: true }, { state: 'rescued', doneBy: 'Mark', canDo: false }, { canDo: true }]));
    expect(late[0]!.state).toEqual({ button: 'rescue', kind: 'meal' });
    expect(late[1]!.state).toEqual({ text: 'rescued by Mark', tone: 'green' });
  });
  it("group records: a crown on the record holder's job, today's best on that game's first row (GRUMANI 4, 21 Dec)", () => {
    const v = careView({ records: [{ game: 'wash', best: 47, by: 'Sara', byMe: false, today: 23, todayBy: 'Jon', todayByMe: false }, { game: 'feed', best: 60, by: 'You', byMe: true, today: null, todayBy: null, todayByMe: false }] });
    const rows = jobRows(v);
    expect(rows.find((r) => r.what === 'Shower')).toMatchObject({ crown: true, bestToday: 'Today 23 · Jon' });
    expect(rows.find((r) => r.what === 'Feed')).toMatchObject({ crown: true, bestToday: null });
    expect(rows.find((r) => r.what === 'Gym')).toMatchObject({ crown: false, bestToday: null });
  });
  it('people are a grey circle with the first letter of the nickname (CLAUDE.md)', () => {
    expect(['Jon', 'mark', ' Dan', 'Éva'].map(initialsOf)).toEqual(['J', 'M', 'D', 'É']);
  });
});

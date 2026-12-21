import { careView } from '../../shared/careFake';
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
  it('your jobs done, others not: "You\'re done ✓ · +10 earned · 1 of 5 jobs done" (the nudge arrives with notifications)', () => {
    const v = careView({ me: { onRota: true, streak: 0, bestStreak: 0, earnedToday: 10 } }, [done]);
    expect(todayCard(v)).toMatchObject({ situation: 'done', title: "You're done ✓", sub: '+10 earned · 1 of 5 jobs done', action: null });
  });
  it('you caress today: "No job today. Give Sam some love. +5", Caress', () => {
    const v = careView({ caress: { isMyTask: true, doneByMe: false, people: [{ userId: 'u9', nickname: 'Kai', done: false, isMe: true }] } }, [{ isMine: false, canDo: false }]);
    expect(todayCard(v)).toMatchObject({ situation: 'caress', title: 'No job today', sub: 'Give Sam some love. +5', action: { type: 'caress', label: 'Caress' } });
  });
  it('all jobs done: "All done. See you tomorrow" with the points and caresses, no button', () => {
    const v = careView({ me: { onRota: true, streak: 0, bestStreak: 0, earnedToday: 10 }, caress: { isMyTask: false, doneByMe: false, people: [{ userId: 'a', nickname: 'Kai', done: true, isMe: false }, { userId: 'b', nickname: 'Leo', done: true, isMe: false }, { userId: 'c', nickname: 'Ben', done: true, isMe: false }] } }, [done, done, done, done, done]);
    expect(todayCard(v)).toMatchObject({ situation: 'all_done', title: 'All done. See you tomorrow', sub: '+10 earned · 5 of 5 jobs, 3 caresses', action: null });
  });
  it('after 9pm, jobs left: "Rescue Sam: 2 jobs left until 4am", Rescue', () => {
    const v = careView({ day: { ...careView().day, phase: 'rescue' } }, [done, done, { canDo: true, as: 'rescued' }, done, { canDo: true, as: 'rescued' }]);
    expect(todayCard(v)).toMatchObject({ situation: 'rescue', title: 'Rescue Sam', sub: '2 jobs left · until 4am', action: { type: 'job', kind: 'brain', label: 'Rescue' } });
  });
  it('you joined after birth: "You\'re on the rota from tomorrow. Caress today? +5"', () => {
    const v = careView({ me: { onRota: false, streak: 0, bestStreak: 0, earnedToday: 0 } }, [{ isMine: false, canDo: false }]);
    expect(todayCard(v)).toMatchObject({ situation: 'late_joiner', title: "You're on the rota from tomorrow", sub: 'Caress today? +5', action: { type: 'caress' } });
  });
  it('everyone away: "Sam fell asleep", any care wakes him (pronoun from the base)', () => {
    const v = careView({ base: 'f', sam: { ...careView().sam, frozen: true }, jobs: [] });
    expect(todayCard(v)).toMatchObject({ situation: 'frozen', title: 'Sam fell asleep', sub: 'Do any job to wake her' });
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

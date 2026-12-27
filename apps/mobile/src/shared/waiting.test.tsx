import { createMemoryStore } from '@grumani/adapters';
import { careView } from './careFake';
import { addWaiting, anyWaiting, countedJobs, forgetWaiting, isWaiting, loadWaiting, waitingJobs, withWaiting, type WaitingJob } from './waiting';

const job = (over: Partial<WaitingJob> = {}): WaitingJob => ({ groupId: 'g1', kind: 'meal', day: '2026-12-19', doneAt: '2026-12-19T12:05:00.000Z', ...over });

describe('a game finished with no connection (owner, 27 Dec)', () => {
  beforeEach(forgetWaiting);

  it('shows as finished and cannot be played again; the server has not counted it yet', () => {
    const v = withWaiting(careView(), [job()]);
    expect(v.jobs[0]).toMatchObject({ state: 'done', canDo: false, as: null, doneBy: 'Mark', perfect: false });
    expect(isWaiting(v.jobs[0]!)).toBe(true);
    expect(v.jobsDone).toBe(1);
    expect(countedJobs(v)).toBe(0);
    expect(v.needs.hunger).toBe(1);
    expect(v.wallet).toEqual(careView().wallet);
    expect(anyWaiting(v)).toBe(true);
  });

  it('a rescue shows as rescued; the caress as done; another group, another day and a job the server has stay as they are', () => {
    const rescue = careView({}, [{}, { canDo: true, as: 'rescued' }]);
    expect(withWaiting(rescue, [job({ kind: 'shower' })]).jobs[1]).toMatchObject({ state: 'rescued', canDo: false });
    expect(withWaiting(careView(), [job({ kind: 'caress' })]).caress.doneByMe).toBe(true);
    const v = careView();
    expect(withWaiting(v, [job({ groupId: 'g2' })])).toBe(v);
    expect(withWaiting(v, [job({ day: '2026-12-18' })])).toBe(v);
    const done = careView({}, [{ state: 'done', doneBy: 'Mark', canDo: false, as: null, perfect: true }]);
    expect(isWaiting(withWaiting(done, [job()]).jobs[0]!)).toBe(false);
  });

  it('is saved on the phone, once per job, also when the old app had saved the same game several times', async () => {
    const old = [job({ day: undefined }), job({ day: undefined, doneAt: '2026-12-19T12:09:00.000Z' }), job({ day: undefined, kind: 'gym' })];
    const store = createMemoryStore({ 'screen:care:pending': JSON.stringify(old) });
    await loadWaiting(store);
    expect(waitingJobs().map((w) => w.kind)).toEqual(['meal', 'gym']);
    await addWaiting(store, job());
    expect(waitingJobs()).toHaveLength(2);
    // The app closed and opened again.
    forgetWaiting();
    await loadWaiting(store);
    expect(waitingJobs().map((w) => w.kind)).toEqual(['meal', 'gym']);
    expect(await store.getItem('screen:care:pending')).toBeNull();
  });
});

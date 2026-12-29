import { act, render } from '@testing-library/react-native';
import { config } from '@grumani/config';
import { usePaced } from './poll';

/**
 * The slow-down timer (config.polling; the owner's go of 28 Dec to cut the load): fast while there is news, slower
 * while the same answer keeps coming back, fast again at once on news or when the person does something.
 */
const pace = { fastMs: 1000, slowMs: 4000 };
let kick: () => void = () => {};
function Probe({ run }: { run: () => Promise<string | void> }) {
  kick = usePaced(run, pace).kick;
  return null;
}
const tick = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('usePaced', () => {
  it('asks at once, stays fast while answers change, and slows down step by step to the slow pace when they stop changing', async () => {
    let n = 0;
    let answer = () => `news ${n}`;
    const run = jest.fn(async () => {
      n += 1;
      return answer();
    });
    const view = await render(<Probe run={run} />);
    await tick(0);
    expect(run).toHaveBeenCalledTimes(1);
    await tick(5000);
    expect(run).toHaveBeenCalledTimes(6); // one a second while every answer is new
    // The same answer from now on.
    answer = () => 'quiet';
    const before = run.mock.calls.length;
    await tick(60_000);
    const during = run.mock.calls.length - before;
    // Far fewer than one a second, and never slower than the slow pace.
    expect(during).toBeLessThan(25);
    expect(during).toBeGreaterThanOrEqual(Math.floor(60_000 / pace.slowMs) - 1);
    const settled = run.mock.calls.length;
    await tick(pace.slowMs * 3);
    expect(run.mock.calls.length - settled).toBe(3);
    expect(config.polling.calmAfter).toBeGreaterThan(1);
    await view.unmount();
  });

  it('news brings it straight back to fast, and so does the person doing something', async () => {
    let answer = 'quiet';
    const run = jest.fn(async () => answer);
    const view = await render(<Probe run={run} />);
    await tick(120_000); // long settled on the slow pace
    answer = 'a new message';
    await tick(pace.slowMs); // the ask that hears it
    const heard = run.mock.calls.length;
    await tick(pace.fastMs * 3);
    expect(run.mock.calls.length - heard).toBe(3);
    // Quiet again until slow, then the person types.
    await tick(120_000);
    await act(async () => kick());
    const kicked = run.mock.calls.length;
    await tick(pace.fastMs);
    expect(run.mock.calls.length - kicked).toBe(1);
    await view.unmount();
  });

  it('a failed ask never slows things down, and nothing is asked after the screen is gone', async () => {
    const run = jest.fn(async (): Promise<string | void> => {
      throw new TypeError('Network request failed');
    });
    const view = await render(<Probe run={run} />);
    await tick(10_000);
    expect(run).toHaveBeenCalledTimes(11);
    await view.unmount();
    await tick(30_000);
    expect(run).toHaveBeenCalledTimes(11);
  });
});

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { BackHandler } from 'react-native';
import { createFakeAnalytics, createFakeCrash, createMemoryStore } from '@grumani/adapters';
import type { GroupSummary, Journey } from '@grumani/api';
import { careView } from '../../shared/careFake';
import { forgetCare } from '../../shared/care';
import { journeyView } from '../../shared/journeyFake';
import { ServicesProvider, type Services } from '../../shared/services';
import { SAVED_SCREEN_PREFIX } from '../../shared/useScreenData';
import { JourneyBeforeBirth, JourneyTab, forgetJourney } from './index';
import { nearestStep, pathLine, pathPoints } from './path';

/**
 * The Journey boots alone (ARCHITECTURE-RULES 2): fake adapters and one server call. Its four states (loading, no
 * connection with a saved copy, the first day, error), the path and before and after as drawn
 * (Grumani-journey.png phones 1 and 2), a passed step opening and closing, and before birth. (Skia is the stand-in
 * of jest.config.js.)
 */
const group = { id: 'g1', name: 'The Lads', state: 'born', mascotName: 'Sam' } as unknown as GroupSummary;

const shareView = jest.fn(async () => true);
function boot(journey: () => Promise<Journey>, store = createMemoryStore()) {
  const api = { journey: jest.fn(journey), care: jest.fn(async () => careView({ groupId: 'g1' })) };
  const services: Services = { analytics: createFakeAnalytics(), crash: createFakeCrash(), store, api: api as never, identity: {} as never, device: { timezone: () => 'Europe/London', share: async () => {}, appVersion: 'test', shareView } };
  return { api, store, ui: <ServicesProvider services={services}><JourneyTab group={group} /></ServicesProvider> };
}

beforeEach(() => {
  forgetJourney();
  forgetCare();
});

describe('the Journey tab, alone', () => {
  it('the header and the path as drawn: Day 6 of 30, 4 days to back to normal, streak 4, Today on his step', async () => {
    await render(boot(async () => journeyView()).ui);
    expect(await screen.findByTestId('journey-tab')).toBeTruthy();
    expect(screen.getByTestId('journey-group')).toHaveTextContent('THE LADS');
    expect(screen.getByTestId('journey-title')).toHaveTextContent('Day 6 of 30');
    expect(screen.getByTestId('journey-sub')).toHaveTextContent('4 days to back to normal · streak 4');
    expect(screen.getByTestId('journey-today-tag')).toHaveTextContent('Today · Day 6');
    expect(screen.getByText('Rock bottom')).toBeTruthy();
    expect(screen.getByText('Day 10 · Back to normal')).toBeTruthy();
    expect(screen.getByText('The goal')).toBeTruthy();
    expect(screen.getByTestId('journey-goal')).toBeTruthy();
    // 31 steps: today's is his face, the other 30 are dots.
    expect(screen.getAllByTestId(/^journey-step-\d+$/)).toHaveLength(30);
    expect(screen.getByTestId('journey-today')).toBeTruthy();
  });

  it('before and after as drawn: Day 0 next to today, days, jobs done, flies, and Share', async () => {
    await render(boot(async () => journeyView()).ui);
    expect(await screen.findByText('Before and after')).toBeTruthy();
    expect(screen.getByTestId('journey-ba-sub')).toHaveTextContent('Six days of The Lads looking after him.');
    expect(screen.getByTestId('journey-ba-before')).toHaveTextContent('Day 0');
    expect(screen.getByTestId('journey-ba-after')).toHaveTextContent('Today · Day 6');
    expect(screen.getByTestId('journey-stat-days')).toHaveTextContent('6');
    expect(screen.getByTestId('journey-stat-jobs')).toHaveTextContent('87');
    expect(screen.getByTestId('journey-stat-flies')).toHaveTextContent('-10');
    expect(screen.getByTestId('journey-share')).toHaveTextContent('Share');
  });

  it('a passed step opens that day next to the day before; × and Android back close it; steps ahead and day 0 do not open', async () => {
    await render(boot(async () => journeyView()).ui);
    await screen.findByTestId('journey-tab');
    // The phone in the test is 750 wide (jest's default window).
    const at = (day: number) => {
      const p = pathPoints(750)[day]!;
      return { nativeEvent: { locationX: p.x, locationY: p.y } };
    };
    await fireEvent.press(screen.getByTestId('journey-path-touch'), at(7));
    await fireEvent.press(screen.getByTestId('journey-path-touch'), at(0));
    await fireEvent.press(screen.getByTestId('journey-path-touch'), { nativeEvent: { locationX: 5, locationY: 5 } });
    expect(screen.queryByTestId('journey-step-sheet')).toBeNull();
    await fireEvent.press(screen.getByTestId('journey-path-touch'), at(3));
    expect(await screen.findByTestId('journey-step-sheet')).toBeTruthy();
    expect(screen.getByTestId('journey-day-before')).toHaveTextContent('Day 2');
    expect(screen.getByTestId('journey-day-after')).toHaveTextContent('Day 3');
    expect(screen.getByTestId('journey-step-change')).toHaveTextContent('Acne half gone');
    await fireEvent.press(screen.getByTestId('sheet-close'));
    expect(screen.queryByTestId('journey-step-sheet')).toBeNull();
    // Today's own step opens yesterday next to today.
    await fireEvent.press(screen.getByTestId('journey-today'));
    expect(await screen.findByTestId('journey-day-after')).toHaveTextContent('Day 6');
    const back = (BackHandler as unknown as { mockPressBack?: () => void }).mockPressBack;
    if (back) {
      back();
      await waitFor(() => expect(screen.queryByTestId('journey-step-sheet')).toBeNull());
    }
  });

  it('the first day: nothing to compare yet, so Day 0 alone, a line saying so and no Share', async () => {
    await render(boot(async () => journeyView({ sam: { day: 0, bestDay: 0, goalWarning: false, daysToNormal: 10, tomorrow: 'Smell fading, 3 flies fewer' }, groupStreak: 0, week: [], totals: { days: 0, jobsDone: 0, fliesGone: 0 } })).ui);
    expect(await screen.findByTestId('journey-title')).toHaveTextContent('Day 0 of 30');
    expect(screen.getByTestId('journey-sub')).toHaveTextContent('10 days to back to normal · streak 0');
    expect(screen.getByTestId('journey-ba-before')).toHaveTextContent('Day 0');
    expect(screen.queryByTestId('journey-ba-after')).toBeNull();
    expect(screen.getByTestId('journey-ba-sub')).toHaveTextContent('Day 0. This is where Sam starts.');
    expect(screen.getByTestId('journey-stat-flies')).toHaveTextContent('0');
    expect(screen.queryByTestId('journey-share')).toBeNull();
    expect(screen.queryByTestId('journey-today')?.props.accessibilityState?.disabled ?? true).toBe(true);
  });

  it('day 30: the path ends at the goal and the header becomes "Keep Sam at his best"', async () => {
    await render(boot(async () => journeyView({ sam: { day: 30, bestDay: 30, goalWarning: false, daysToNormal: 0, tomorrow: null }, groupStreak: 12 })).ui);
    expect(await screen.findByTestId('journey-title')).toHaveTextContent('Keep Sam at his best');
    expect(screen.getByTestId('journey-sub')).toHaveTextContent('streak 12');
    expect(screen.getByTestId('journey-today-tag')).toHaveTextContent('Today · Day 30');
    expect(screen.queryByTestId('journey-today')).toBeNull();
  });

  it('loading shows the skeleton, never a blank; an error offers Try again and it works', async () => {
    let fail = true;
    const { api, ui } = boot(async () => {
      if (fail) throw new Error('down');
      return journeyView();
    });
    await render(ui);
    expect(screen.getByTestId('journey-skeleton')).toBeTruthy();
    fail = false;
    await fireEvent.press(await screen.findByTestId('journey-retry'));
    expect(await screen.findByTestId('journey-tab')).toBeTruthy();
    expect(api.journey).toHaveBeenCalledTimes(2);
  });

  it('no connection: the saved copy stays on screen with the grey bar', async () => {
    const store = createMemoryStore();
    await store.setItem(`${SAVED_SCREEN_PREFIX}journey:g1`, JSON.stringify(journeyView()));
    await render(boot(async () => Promise.reject(new Error('offline')), store).ui);
    expect(await screen.findByTestId('journey-tab')).toBeTruthy();
    expect(await screen.findByTestId('journey-offline')).toHaveTextContent('No connection');
    expect(screen.getByTestId('journey-title')).toHaveTextContent('Day 6 of 30');
  });

  it('before birth it says only "Opens when Sam is born"', async () => {
    await render(<JourneyBeforeBirth name="Sam" />);
    expect(screen.getByTestId('journey-before-birth')).toHaveTextContent('Opens when Sam is born');
  });
});

describe('the parts the owner picked on 29 Dec (option A of each)', () => {
  it('this week: one circle per closed day with its mark, the legend, and tomorrow in the day-complete words', async () => {
    await render(boot(async () => journeyView()).ui);
    expect(await screen.findByText('This week')).toBeTruthy();
    expect(screen.getAllByTestId('journey-week-full')).toHaveLength(5);
    expect(screen.getAllByTestId('journey-week-so_close')).toHaveLength(1);
    expect(screen.queryByTestId('journey-week-slipped')).toBeNull();
    expect(screen.getByText('full')).toBeTruthy();
    expect(screen.getByText('so close')).toBeTruthy();
    expect(screen.getByText('slipped')).toBeTruthy();
    expect(screen.getByTestId('journey-tomorrow')).toHaveTextContent(/TOMORROW, IF ALL 5 GET DONE/);
    expect(screen.getByTestId('journey-tomorrow-change')).toHaveTextContent('Teeth return');
  });

  it('streak and badges: the group streak, your streak, the five badges, earned or not', async () => {
    await render(boot(async () => journeyView()).ui);
    expect(await screen.findByText('Streak and badges')).toBeTruthy();
    expect(screen.getByTestId('journey-group-streak')).toHaveTextContent('4');
    expect(screen.getByTestId('journey-my-streak')).toHaveTextContent('6');
    for (const [badge, name, earned] of [['first_full_day', 'First full day', true], ['seven_day_streak', '7-day streak', false], ['back_to_normal', 'Back to normal', false], ['goal_reached', 'Goal reached', false], ['perfect_scores', 'Perfect scores', true]] as const) {
      const b = screen.getByTestId(`journey-badge-${badge}`);
      expect(b).toHaveTextContent(name);
      expect(b.props.accessibilityState.selected).toBe(earned);
    }
  });

  it('coming next: four locked tiles marked Coming soon, and nothing behind them', async () => {
    await render(boot(async () => journeyView()).ui);
    expect(await screen.findByText('Coming next')).toBeTruthy();
    expect(screen.getByTestId('journey-next-0')).toHaveTextContent(/New outfits.*Coming soon/);
    expect(screen.getByTestId('journey-next-1')).toHaveTextContent(/His own place/);
    expect(screen.getByTestId('journey-next-2')).toHaveTextContent(/A job/);
    expect(screen.getByTestId('journey-next-3')).toHaveTextContent(/A pet/);
    expect(screen.getByTestId('journey-next-0').props.onPress).toBeUndefined();
  });

  const at30 = { day: 30, bestDay: 30, daysToNormal: 0, tomorrow: null };
  it('the warning shows at the goal after one bad day', async () => {
    await render(boot(async () => journeyView({ sam: { ...at30, goalWarning: true } })).ui);
    expect(await screen.findByTestId('journey-warning')).toHaveTextContent('One more bad day and he slips');
    expect(screen.queryByTestId('journey-tomorrow')).toBeNull();
  });

  it('and not at the goal on a good run', async () => {
    await render(boot(async () => journeyView({ sam: { ...at30, goalWarning: false } })).ui);
    await screen.findByTestId('journey-tab');
    expect(screen.queryByTestId('journey-warning')).toBeNull();
  });

  it('Grumani is on the page: by the group name, on the goal picture and on today\'s picture', async () => {
    await render(boot(async () => journeyView()).ui);
    await screen.findByTestId('journey-tab');
    expect(screen.getByTestId('journey-mark')).toBeTruthy();
    expect(screen.getByTestId('journey-mark-goal')).toBeTruthy();
    expect(screen.getByTestId('journey-ba-mark')).toBeTruthy();
  });

  it('Share hands the black card to the phone: the mark, the group, Day 0 and today, the three numbers; once per press', async () => {
    shareView.mockClear();
    await render(boot(async () => journeyView()).ui);
    await screen.findByTestId('journey-tab');
    const card = screen.getByTestId('journey-share-card');
    expect(card).toHaveTextContent(/The Lads/);
    expect(card).toHaveTextContent(/Day 0/);
    expect(card).toHaveTextContent(/Day 6/);
    expect(card).toHaveTextContent(/6 days · 87 jobs · -10 flies/);
    await fireEvent.press(screen.getByTestId('journey-share'));
    await waitFor(() => expect(shareView).toHaveBeenCalledTimes(1));
  });
});

describe('the path geometry (design/screens/build_journey.py)', () => {
  it('31 steps, day 0 at the bottom and the goal at the top, scaled to the phone', () => {
    const p = pathPoints(402);
    expect(p).toHaveLength(31);
    expect(p[0]).toMatchObject({ day: 0, x: 190, y: 572 });
    expect(p[30]!.y).toBeCloseTo(200, 0);
    expect(p[30]!.y).toBeLessThan(p[0]!.y);
    expect(pathPoints(201)[0]).toMatchObject({ x: 95, y: 286 });
    expect(pathLine(p, 2).split('L')).toHaveLength(3);
    // A touch opens the step nearest to it, and nothing when it is far from the path.
    expect(nearestStep(p, p[3]!.x + 2, p[3]!.y - 2, 30)).toBe(3);
    expect(nearestStep(p, p[4]!.x, p[4]!.y, 30)).toBe(4);
    expect(nearestStep(p, 5, 5, 30)).toBeNull();
  });
});

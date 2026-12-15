import { fireEvent, render, screen } from '@testing-library/react-native';
import { SamTestScreen } from './SamTestScreen';

/** Skia has no native side under Jest; the drawing itself is proven by the golden tests in packages/avatar. */
const drawn: Array<{ base: string; day: number; bad?: number }> = [];
jest.mock('@grumani/avatar/skia', () => ({
  SamCanvas: ({ state: p, testID }: { state: { base: string; day: number; bad?: number }; testID?: string }) => {
    drawn.push({ base: p.base, day: p.day, bad: p.bad });
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Text: T } = require('react-native') as { Text: React.ComponentType<{ testID?: string; children: string }> };
    return <T testID={testID}>{`sam ${p.base} ${p.day} ${p.bad ?? '-'}`}</T>;
  },
  preloadSamDays: () => () => {},
}));

const last = () => drawn[drawn.length - 1]!;

describe('Sam test screen (M1a)', () => {
  beforeEach(() => {
    drawn.length = 0;
  });

  it('shows Sam at day 0, a back arrow, and steps through days', async () => {
    const onBack = jest.fn();
    await render(<SamTestScreen onBack={onBack} />);
    expect(screen.getByTestId('sam-test-day')).toHaveTextContent('Day 0');
    expect(last()).toEqual({ base: 'm', day: 0, bad: undefined });
    await fireEvent.press(screen.getByTestId('sam-test-day-slider-up'));
    expect(screen.getByTestId('sam-test-day')).toHaveTextContent('Day 1');
    await fireEvent.press(screen.getByTestId('sam-test-day-slider-down'));
    await fireEvent.press(screen.getByTestId('sam-test-day-slider-down'));
    expect(screen.getByTestId('sam-test-day')).toHaveTextContent('Day 0');
    await fireEvent.press(screen.getByTestId('sam-test-back'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('switches between boy and girl', async () => {
    await render(<SamTestScreen onBack={() => {}} />);
    await fireEvent.press(screen.getByTestId('sam-test-base-f'));
    expect(last().base).toBe('f');
    await fireEvent.press(screen.getByTestId('sam-test-base-m'));
    expect(last().base).toBe('m');
  });

  it('neglect only applies from day 7, and can go back to the day’s own', async () => {
    await render(<SamTestScreen onBack={() => {}} />);
    await fireEvent.press(screen.getByTestId('sam-test-neglect-slider-up'));
    expect(last().bad).toBeUndefined();
    for (let i = 0; i < 8; i++) await fireEvent.press(screen.getByTestId('sam-test-day-slider-up'));
    expect(screen.getByTestId('sam-test-day')).toHaveTextContent('Day 8');
    expect(screen.getByTestId('sam-test-neglect')).toHaveTextContent('Neglect 38%');
    await fireEvent.press(screen.getByTestId('sam-test-neglect-slider-up'));
    expect(last()).toEqual({ base: 'm', day: 8, bad: 0.45 });
    await fireEvent.press(screen.getByTestId('sam-test-neglect-reset'));
    expect(last().bad).toBeUndefined();
  });

  it('never goes past day 30', async () => {
    await render(<SamTestScreen onBack={() => {}} />);
    for (let i = 0; i < 40; i++) await fireEvent.press(screen.getByTestId('sam-test-day-slider-up'));
    expect(screen.getByTestId('sam-test-day')).toHaveTextContent('Day 30');
    expect(screen.queryByText('Sam could not be drawn on this phone.')).toBeNull();
  });
});

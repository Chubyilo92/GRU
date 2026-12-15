import { fireEvent, render, screen } from '@testing-library/react-native';
import { ACCS, BOTTOMS, HATS, PREMIUM_ACCS, PREMIUM_BOTTOMS, PREMIUM_HATS, PREMIUM_SHOES, PREMIUM_TOPS, SHOES, TOPS } from '@grumani/avatar';
import { ALL_ITEMS, ItemTestScreen, itemRows, itemState } from './ItemTestScreen';

const drawn: Array<{ base: string; day: number; bad?: number; wearing?: unknown }> = [];
jest.mock('@grumani/avatar/skia', () => ({
  SamCanvas: ({ state }: { state: { base: string; day: number; bad?: number; wearing?: unknown } }) => {
    drawn.push(state);
    return null;
  },
}));

describe('Item test screen (M1b)', () => {
  it('lists every item once, 65 in all, 32 of them Premium (GRUMANI.md section 7) (GRUMANI.md section 11)', () => {
    const want = [...TOPS, ...PREMIUM_TOPS, ...BOTTOMS, ...PREMIUM_BOTTOMS, ...SHOES, ...PREMIUM_SHOES, ...HATS, ...PREMIUM_HATS, ...ACCS, ...PREMIUM_ACCS].filter((n) => n !== 'None');
    expect(ALL_ITEMS.map((i) => i.name).sort()).toEqual([...want].sort());
    expect(ALL_ITEMS).toHaveLength(65);
    expect(ALL_ITEMS.filter((i) => i.premium)).toHaveLength(32);
    const inRows = itemRows().flatMap((r) => (r.kind === 'items' ? r.items : []));
    expect(inRows).toEqual(ALL_ITEMS);
  });

  it('dresses Sam in one item at a time, on day 30 or on the day 7 body', () => {
    expect(itemState('f', 30, { slot: 'acc', name: 'Backpack', premium: true })).toEqual({ base: 'f', day: 30, wearing: { accs: ['Backpack'] } });
    expect(itemState('m', 7, { slot: 'top', name: 'Hoodie', premium: false })).toEqual({ base: 'm', day: 7, bad: 0.55, wearing: { top: 'Hoodie' } });
  });

  it('switches base and day, and has a back arrow', async () => {
    const onBack = jest.fn();
    await render(<ItemTestScreen onBack={onBack} />);
    expect(drawn.some((s) => s.base === 'm' && s.day === 30)).toBe(true);
    drawn.length = 0;
    await fireEvent.press(screen.getByTestId('item-test-base-f'));
    await fireEvent.press(screen.getByTestId('item-test-day-7'));
    expect(drawn.some((s) => s.base === 'f' && s.day === 7 && s.bad === 0.55)).toBe(true);
    await fireEvent.press(screen.getByTestId('item-test-back'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

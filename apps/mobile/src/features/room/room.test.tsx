import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { createFakeAnalytics, createFakeCrash, createMemoryStore } from '@grumani/adapters';
import type { OccupantCard, RoomScene } from '../../shared/occupant';
import { ServicesProvider, type Services } from '../../shared/services';
import { Decorate, Room } from './index';

/**
 * The room boots alone (ARCHITECTURE-RULES 2 and 8b): fake adapters, an occupant card and a room, and nothing of any
 * journey. No care view, no group, no points, no server. (Skia is the stand-in of jest.config.js.)
 */
const visitor = (over: Partial<OccupantCard> = {}): OccupantCard => ({
  companionId: 'companion-1',
  name: 'Sam',
  journeyType: 'grumani',
  drawing: { sam: { base: 'm', day: 12, id: 'room-test', mood: 'happy' }, flies: 0, smell: 0, sparkle: false, still: false },
  ...over,
});
const scene = (over: Partial<RoomScene> = {}): RoomScene => ({ roomId: 'room-1', stage: 10, tidy: false, placed: {}, ...over });

function services(): Services {
  const buzz = jest.fn();
  return { analytics: createFakeAnalytics(), crash: createFakeCrash(), store: createMemoryStore(), api: {} as never, identity: {} as never, device: { timezone: () => 'Europe/London', share: async () => {}, appVersion: 'test', buzz } };
}

describe('the room, alone', () => {
  it('draws its occupant from the public card, on the room stage it is given, and says his line', async () => {
    await render(<Room scene={scene({ stage: 3, tidy: true })} occupants={[visitor()]} width={390} height={420} line="Hello." testID="room" />);
    expect(screen.getByTestId('room')).toBeTruthy();
    expect(screen.getByTestId('home-room')).toBeTruthy();
    expect(screen.getByTestId('home-line')).toHaveTextContent('Hello.');
    expect(screen.getByTestId('sam-touch').props.accessibilityLabel).toBe('Sam');
  });

  it('an occupant who stands still says nothing', async () => {
    const still = visitor();
    still.drawing.still = true;
    await render(<Room scene={scene()} occupants={[still]} width={390} height={420} line="Hello." />);
    expect(screen.getByTestId('home-line')).toHaveTextContent('…');
  });

  it('an empty room is still a room: no occupant, no line, nothing breaks', async () => {
    await render(<Room scene={scene()} occupants={[]} width={390} height={420} />);
    expect(screen.getByTestId('home-room')).toBeTruthy();
    expect(screen.queryByTestId('home-line')).toBeNull();
  });

  it('shows the finger hint with the words it is handed, and the cheer line', async () => {
    const view = await render(<Room scene={scene()} occupants={[visitor()]} width={390} height={420} line="Hello." hint={{ title: 'Stroke his head', sub: 'side to side' }} />);
    expect(screen.getByTestId('stroke-hint')).toHaveTextContent('Stroke his head');
    // Owner, 31 Dec: the words and his bubble never share a side of his head, and the words start below the love meter.
    const flat = (id: string) => Object.assign({}, ...[screen.getByTestId(id).props.style].flat(9)) as { left?: number; right?: number; top: number };
    expect(flat('home-bubble').left === undefined).not.toBe(flat('stroke-hint-box').left === undefined);
    await view.rerender(<Room scene={scene()} occupants={[visitor()]} width={390} height={420} line="Hello." hint={{ title: 'Stroke his head', sub: 'side to side' }} hintTop={300} />);
    expect(flat('stroke-hint-box').top).toBeGreaterThanOrEqual(300);
    await view.rerender(<Room scene={scene()} occupants={[visitor()]} width={390} height={420} line="Hello." cheer={1} cheerLine="That was nice." />);
    expect(screen.getByTestId('home-line')).toHaveTextContent('That was nice.');
  });

  it('Decorate works on the same card: 12 spots and the mark, a tray, placing, Get more, Done', async () => {
    const onPlace = jest.fn(async () => ({ ok: true as const }));
    const onMore = jest.fn();
    const onDone = jest.fn();
    await render(
      <ServicesProvider services={services()}>
        <Decorate scene={scene()} occupants={[visitor()]} pieces={[{ item: 'lava-lamp', colour: 1, under: 'Owned' }]} onPlace={onPlace} onMore={onMore} onDone={onDone} />
      </ServicesProvider>,
    );
    expect(screen.getAllByTestId(/^spot-/)).toHaveLength(13);
    await fireEvent.press(screen.getByTestId('spot-corner'));
    await fireEvent.press(await screen.findByTestId('tray-lava-lamp-1'));
    expect(onPlace).toHaveBeenCalledWith('corner', { item: 'lava-lamp', colour: 1 });
    await fireEvent.press(screen.getByTestId('tray-more'));
    expect(onMore).toHaveBeenCalledWith('corner');
    await fireEvent.press(screen.getByTestId('decorate-done'));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('a piece that could not be placed says why', async () => {
    await render(
      <ServicesProvider services={services()}>
        <Decorate scene={scene()} occupants={[visitor()]} pieces={[{ item: 'lava-lamp', colour: 1, under: 'Owned' }]} onPlace={async () => ({ ok: false, message: 'No connection' })} onMore={() => {}} onDone={() => {}} />
      </ServicesProvider>,
    );
    await fireEvent.press(screen.getByTestId('spot-corner'));
    await fireEvent.press(await screen.findByTestId('tray-lava-lamp-1'));
    expect(await screen.findByTestId('decorate-problem')).toHaveTextContent('No connection');
  });
});

describe('the room knows no journey (ARCHITECTURE-RULES 8b.2)', () => {
  it('its code never names needs, points, groups, jobs or the care view', () => {
    const dir = __dirname;
    const banned = /CareView|ShopView|\bneeds\b|\bpoints\b|\bwallet\b|groupId|\bjobs?\b|\bcaress|useCare|useShop/i;
    for (const file of readdirSync(dir).filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.'))) {
      const lines = readFileSync(join(dir, file), 'utf8').split('\n');
      const hits = lines.filter((l) => banned.test(l));
      expect({ file, hits }).toEqual({ file, hits: [] });
    }
  });
});

import { PLAIN_LOOK, shopItem, starterOutfit, type Outfit, type RoomSpot, type Worn } from '@grumani/config';
import { ApiRequestError, type ShopView } from '@grumani/api';
import { chipInNeeded, potAvailable, potShare, priceOf } from '@grumani/core';

/** Test fixtures for M5: a Grumani's shop as the server sends it, and a small pretend server that sells by the same rules. */
export function shopView(over: Partial<ShopView> = {}): ShopView {
  const outfit = starterOutfit(PLAIN_LOOK.m);
  return {
    groupId: 'g1',
    name: 'Sam',
    base: 'm',
    look: PLAIN_LOOK.m,
    samDay: 10,
    open: true,
    now: '2026-12-22T12:00:00.000Z',
    rack: null,
    points: 620,
    pot: { points: 820, onHold: 0 },
    owned: [outfit.top, outfit.bottom, outfit.shoes, outfit.hair, outfit.hairColour].map((w) => ({ ...w, by: 'starter' as const, nickname: null, locked: false })),
    outfit,
    outfitBy: null,
    lock: null,
    changedToday: false,
    room: {},
    vote: null,
    plus: { active: false, left: 2, perWeek: 2 },
    ...over,
  };
}

export function fakeShop(start: ShopView = shopView()) {
  let view = start;
  const paid = { items: 0, plus: false };
  let wants: Worn | null = null;
  const own = (w: Worn, by: 'member' | 'group' = 'member') => {
    view = { ...view, owned: [...view.owned.filter((o) => o.item !== w.item || o.colour !== w.colour), { ...w, by, nickname: by === 'member' ? 'Mark' : null, locked: false }] };
  };
  const price = (w: Worn) => priceOf(shopItem(w.item)!, view.owned.some((o) => o.item === w.item)) ?? 0;
  return {
    get view() {
      return view;
    },
    set(over: Partial<ShopView>) {
      view = { ...view, ...over };
    },
    paid,
    api: {
      shop: jest.fn(async (_id: string) => view),
      shopBuy: jest.fn(async (_id: string, w: Worn) => {
        const cost = price(w);
        if (cost > view.points) throw new ApiRequestError(`Need ${cost - view.points} more`, 409, 'not_enough');
        view = { ...view, points: view.points - cost };
        own(w);
        return view;
      }),
      shopAsk: jest.fn(async (_id: string, w: Worn, chipIn: number) => {
        const cost = price(w);
        if (chipIn < chipInNeeded(cost, potAvailable(view.pot.points, view.pot.onHold))) throw new ApiRequestError('short', 409, 'pot_short');
        const potPays = potShare(cost, chipIn);
        view = { ...view, points: view.points - chipIn, pot: { ...view.pot, onHold: potPays }, vote: { id: 'v1', item: w.item, colour: w.colour, price: cost, askedBy: 'Mark', state: 'open', closesAt: '2026-12-22T19:00:00.000Z', yes: 1, no: 0, voters: 5, myVote: true, canVote: true, potPays, chipIns: chipIn ? [{ nickname: 'Mark', points: chipIn }] : [], myChipIn: chipIn, stillNeeded: potPays } };
        return view;
      }),
      shopVote: jest.fn(async (_id: string, _vote: string, yes: boolean) => {
        const v = view.vote!;
        view = { ...view, vote: { ...v, myVote: yes, yes: v.yes + (yes ? 1 : 0), no: v.no + (yes ? 0 : 1) } };
        return view;
      }),
      shopChipIn: jest.fn(async (_id: string, _vote: string, points: number) => {
        const v = view.vote!;
        view = { ...view, points: view.points - points, vote: { ...v, potPays: v.potPays - points, stillNeeded: v.stillNeeded - points, myChipIn: v.myChipIn + points, chipIns: [...v.chipIns, { nickname: 'Mark', points }] } };
        return view;
      }),
      shopWear: jest.fn(async (_id: string, outfit: Outfit) => {
        view = { ...view, outfit, outfitBy: 'Mark', lock: { until: '2026-12-22T14:00:00.000Z', by: 'Mark' }, changedToday: true };
        return view;
      }),
      shopPlace: jest.fn(async (_id: string, spot: RoomSpot, piece: Worn | null) => {
        const room = { ...view.room };
        if (piece) room[spot] = piece;
        else delete room[spot];
        view = { ...view, room };
        return view;
      }),
      shopPremium: jest.fn(async (_id: string, w: Worn) => {
        wants = w;
        return { result: 'pay' as const, shop: view };
      }),
      shopTake: jest.fn(async (_id: string, w: Worn) => {
        own(w);
        view = { ...view, plus: { ...view.plus, left: view.plus.left - 1 } };
        return view;
      }),
      storeSync: jest.fn(async () => {
        if (paid.items > 0 && wants) {
          own(wants);
          paid.items--;
          wants = null;
        }
        if (paid.plus) view = { ...view, plus: { ...view.plus, active: true } };
        return { plusActive: paid.plus, found: paid.plus, waiting: 0 };
      }),
      wallet: jest.fn(async (_id: string) => ({
        points: view.points,
        lifetime: 2710,
        today: 45,
        dailyMax: 100,
        pot: view.pot,
        movements: [
          { kind: 'perfect_job' as const, points: 15, item: null, job: 'shower' as const, at: '2026-12-22T11:00:00.000Z' },
          { kind: 'caress' as const, points: 5, item: null, job: null, at: '2026-12-22T10:00:00.000Z' },
          { kind: 'purchase' as const, points: -150, item: 'Hoodie', job: null, at: '2026-12-21T10:00:00.000Z' },
          { kind: 'creator_bonus' as const, points: 200, item: null, job: null, at: '2026-12-20T10:00:00.000Z' },
        ],
      })),
      leaderboard: jest.fn(async (_id: string) => ({
        groupName: 'The Lads',
        rows: [
          { userId: 'u2', nickname: 'Sara', lifetime: 2940, isMe: false },
          { userId: 'u1', nickname: 'Mark', lifetime: 2710, isMe: true },
        ],
      })),
    },
  };
}

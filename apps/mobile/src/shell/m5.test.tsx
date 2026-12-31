import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { createFakeAnalytics, createFakeAgeSignals, createFakeCrash, createFakeIdentity, createFakePurchases, createMemoryStore } from '@grumani/adapters';
import type { ApiClient, Me } from '@grumani/api';
import { PLAIN_LOOK, shopItem, starterOutfit, shopItems } from '@grumani/config';
import { addDays, todaysColours, todaysRail } from '@grumani/core';
import { forgetBuilds } from '../features/build';
import { forgetCare } from '../shared/care';
import { fakeAndroidBack } from '../shared/androidBackFake';
import { careView, fakeCare } from '../shared/careFake';
import { putOn } from '../shared/itemArt';
import { roomArt } from '../shared/roomArt';
import { roomLayers } from '../shared/roomView';
import { samStateOf } from '../shared/scene';
import { ServicesProvider, type Services } from '../shared/services';
import { forgetShopNews } from '../shared/shopNews';
import { forgetShop } from '../shared/shop';
import { fakeShop, shopView } from '../shared/shopFake';
import { AppFlow, AGE_CONFIRMED_KEY, backAction } from './AppFlow';
import { TabShell } from './TabShell';

/**
 * M5 on the phone side: the Shop (closed, the grid, the item page), the Wardrobe, Decorate, the spending vote card, a
 * Premium item and Grumani+ with every way a payment can end (docs/ERROR-MESSAGES.md 23 to 27), the wallet, the
 * leaderboard, Me's numbers and the Settings rows. Each screen is checked against its navigation rule (02 8b).
 */
const me = (over: Partial<Me> = {}): Me => ({
  userId: 'u1',
  nickname: 'Mark',
  backupProvider: null,
  groups: [{ id: 'g1', name: 'The Lads', state: 'active', role: 'creator', memberCount: 5, maxMembers: 12, mascotName: 'Sam' }],
  notices: [],
  maxGroups: 10,
  wallet: { points: 620, lifetime: 2710, bestStreak: 12 },
  plus: { active: false, until: null, willRenew: false },
  ...over,
});

async function app(opts: { shop?: ReturnType<typeof fakeShop>; care?: ReturnType<typeof fakeCare>; me?: Me; tab?: string; prices?: { premiumItem: string | null; plusMonthly: string | null } } = {}) {
  forgetBuilds();
  forgetCare();
  forgetShop();
  forgetShopNews();
  const shop = opts.shop ?? fakeShop();
  const care = opts.care ?? fakeCare(careView({ sam: { ...careView().sam, day: 10, bestDay: 10 } }));
  const pages: string[] = [];
  const purchases = createFakePurchases({
    ...(opts.prices ? { prices: opts.prices } : {}),
    on: (what) => {
      if (what === 'item') shop.paid.items++;
      if (what === 'plus') shop.paid.plus = true;
    },
  });
  const api = { me: jest.fn(async () => opts.me ?? me()), group: jest.fn(), noticeSeen: jest.fn(async () => ({ ok: true })), castVote: jest.fn(), ...care, ...shop.api };
  const services: Services = {
    analytics: createFakeAnalytics(),
    crash: createFakeCrash(),
    store: createMemoryStore({ [AGE_CONFIRMED_KEY]: '2026-12-15', 'chat:privacy-seen': '1' }),
    api: api as unknown as ApiClient,
    identity: createFakeIdentity(),
    ageSignals: createFakeAgeSignals(null),
    purchases,
    device: { timezone: () => 'Europe/London', share: async () => {}, appVersion: '1', buzz: () => {}, play: () => {}, onInviteLink: () => () => {}, openPage: async (u) => void pages.push(u), openLink: async (u) => void pages.push(u) },
  };
  await render(
    <ServicesProvider services={services}>
      <AppFlow tabs={<TabShell />} />
    </ServicesProvider>,
  );
  await screen.findByTestId('home-care');
  if (opts.tab) await fireEvent.press(screen.getByTestId(`tab-${opts.tab}`));
  return { api, shop, purchases, pages };
}
/** The first day from the 23rd that this item hangs in u1's shop (things take turns, owner 24 Dec). */
const dayOf = (id: string, from = '2026-12-23'): string => (todaysColours(shopItem(id)!, 'u1', from).length ? from : dayOf(id, addDays(from, 1)));
/** The colour on an item's first tile today, and how many tiles it has. */
const tilesOf = (id: string, day: string) => todaysRail(shopItems.filter((i) => i.section === shopItem(id)!.section), 'u1', day).filter((w) => w.item === id).map((w) => w.colour);
const press = (id: string) => fireEvent.press(screen.getByTestId(id));
/** Opens an item from the Shop tab, on its section. */
async function openItem(id: string) {
  const item = shopItem(id)!;
  await screen.findByTestId('shop-grid');
  if (item.section !== 'tops') await press(`section-${item.section}`);
  if (item.spot) await press(`spot-${item.spot}`);
  await fireEvent.press(await screen.findByTestId(`item-${id}`));
  await screen.findByTestId('item-page');
}

it('the tab bar shows its five line icons on every tab', async () => {
  await app();
  for (const t of ['home', 'chat', 'journey', 'shop', 'me']) expect(screen.getByTestId(`tab-icon-${t}`)).toBeTruthy();
});

describe('the Shop tab (02 section 7)', () => {
  it('before day 7: his day-7 look, "Shop opens on day 7" and the points; nothing to buy', async () => {
    await app({ shop: fakeShop(shopView({ open: false, samDay: 3 })), tab: 'shop' });
    expect(await screen.findByText('Shop opens on day 7')).toBeTruthy();
    expect(screen.getByTestId('shop-closed-sam')).toBeTruthy();
    expect(screen.getByTestId('shop-closed-points')).toHaveTextContent('Your points 620');
    expect(screen.queryByTestId('shop-grid')).toBeNull();
  });

  it('while he is still being built: one line', async () => {
    forgetShop();
    const building = me({ groups: [{ ...me().groups[0]!, state: 'building', mascotName: null }] });
    await render(<BeforeBirth me={building} />);
    await fireEvent.press(await screen.findByTestId('tab-shop'));
    expect(await screen.findByText('Opens when Sam is born')).toBeTruthy();
  });

  it('shows points and pot, the seven sections, prices in points and Premium without a price', async () => {
    await app({ tab: 'shop' });
    await screen.findByTestId('shop-grid');
    expect(screen.getByTestId('shop-points')).toHaveTextContent('620');
    expect(screen.getByTestId('shop-pot')).toHaveTextContent('820');
    for (const s of ['tops', 'bottoms', 'shoes', 'hats', 'accessories', 'hair', 'room']) expect(screen.getByTestId(`section-${s}`)).toBeTruthy();
    expect(screen.getByTestId(`owned-${starterOutfit(PLAIN_LOOK.m).top.item}`)).toHaveTextContent('✓ In wardrobe');
    expect(screen.getAllByText('Premium').length).toBeGreaterThan(0);
    expect(screen.queryByText('£1.99')).toBeNull();
  });

  it('a points item hangs in several of today\'s colours, each its own tile: no dots, its colour named; buying gives that colour', async () => {
    const rack = { person: 'u1', day: dayOf('beanie') };
    const beanie = shopItem('beanie')!;
    const today = tilesOf('beanie', rack.day)[0]!;
    expect(tilesOf('beanie', rack.day)).toHaveLength(3);
    const { shop } = await app({ shop: fakeShop(shopView({ rack })), tab: 'shop' });
    await openItem('beanie');
    expect(screen.getByTestId('item-tag')).toHaveTextContent('On Sam');
    expect(screen.queryByTestId('dot-0')).toBeNull();
    expect(screen.getByTestId('item-where')).toHaveTextContent(`Hats · ${beanie.colours[today]!.name}`);
    expect(shop.api.shopBuy).not.toHaveBeenCalled();
    await press('item-buy');
    expect(await screen.findByTestId('item-said')).toHaveTextContent('Beanie is in the wardrobe');
    expect(shop.api.shopBuy).toHaveBeenCalledWith('g1', { item: 'beanie', colour: today });
    await press('item-back');
    expect(await screen.findByTestId('owned-beanie')).toBeTruthy();
  });

  it('the next time other colours hang there, at about 30% once he has the item, and nobody else\'s shop is the same', async () => {
    const first = dayOf('hoodie');
    const day = dayOf('hoodie', addDays(first, 1));
    const have = tilesOf('hoodie', first)[0]!;
    await app({ shop: fakeShop(shopView({ rack: { person: 'u1', day }, owned: [...shopView().owned, { item: 'hoodie', colour: have, by: 'member', nickname: 'Mark', locked: false }] })), tab: 'shop' });
    await openItem('hoodie');
    expect(tilesOf('hoodie', day)).not.toContain(have);
    expect(screen.getByTestId('item-price')).toHaveTextContent('45');
  });

  it('after the caress the next step is the shop; opened after the caress, the step moves on to the chat (owner, 29 Dec)', async () => {
    const done = { state: 'done' as const, canDo: false, as: null };
    await app({ care: fakeCare(careView({ caress: { isMyTask: false, doneByMe: true, people: [] }, sam: { ...careView().sam, day: 10, bestDay: 10 } }, [done])) });
    await waitFor(() => expect(screen.getByTestId('today-title')).toHaveTextContent('Get Sam something new'));
    await press('today-action');
    await waitFor(() => expect(screen.queryByTestId('home-care')).toBeNull());
    await press('tab-home');
    await waitFor(() => expect(screen.getByTestId('today-title')).toHaveTextContent("See what the group's up to"));
  });

  it('"New items every 24h" once on every page of the Shop, never in the Wardrobe; opening the Shop clears its dot', async () => {
    await app({ shop: fakeShop(shopView({ rack: { person: 'u1', day: '2026-12-23' } })) });
    expect(await screen.findByTestId('tab-dot-shop')).toBeTruthy();
    await press('tab-shop');
    expect(await screen.findAllByText('New items every 24h')).toHaveLength(1);
    await waitFor(() => expect(screen.queryByTestId('tab-dot-shop')).toBeNull());
    await press('section-shoes');
    expect(await screen.findByTestId('shop-new-tomorrow')).toBeTruthy();
    await press('section-hair');
    expect(await screen.findByTestId('shop-new-tomorrow')).toBeTruthy();
    await press('segment-wardrobe');
    await waitFor(() => expect(screen.queryByTestId('shop-new-tomorrow')).toBeNull());
  });

  it('Premium the same: today\'s colour, named, no dots', async () => {
    await app({ shop: fakeShop(shopView({ rack: { person: 'u1', day: '2026-12-23' } })), tab: 'shop' });
    const vest = shopItem(todaysRail(shopItems.filter((i) => i.section === 'tops'), 'u1', '2026-12-23')[4]!.item)!; // one Premium after every four
    expect(vest.price).toBeNull();
    await openItem(vest.id);
    expect(screen.queryByTestId('dot-0')).toBeNull();
    expect(screen.getByTestId('item-where')).toHaveTextContent(`Tops · ${vest.colours[todaysColours(vest, 'u1', '2026-12-23')[0]!]!.name} · Premium`);
  });

  it('not enough points: "Need 120 more", greyed, and the group can still be asked', async () => {
    const { shop } = await app({ shop: fakeShop(shopView({ points: 30, pot: { points: 300, onHold: 0 } })), tab: 'shop' });
    await openItem('knit-sweater');
    expect(screen.getByText('Need 120 more')).toBeTruthy();
    await press('item-buy');
    expect(shop.api.shopBuy).not.toHaveBeenCalled();
    expect(screen.getByText('Ask the group · pot has 300')).toBeTruthy();
  });

  it('the pot is short: the asker chips in the rest; one vote at a time', async () => {
    const { shop } = await app({ shop: fakeShop(shopView({ pot: { points: 30, onHold: 0 } })), tab: 'shop' });
    await openItem('knit-sweater');
    expect(screen.getByText('Ask the group · you chip in 120')).toBeTruthy();
    await press('item-ask');
    expect(await screen.findByTestId('item-said')).toHaveTextContent('Vote started in the chat');
    expect(shop.api.shopAsk).toHaveBeenCalledWith('g1', { item: 'knit-sweater', colour: 0 }, 120);
    await press('item-back');
    await openItem('hoodie');
    expect(screen.getByTestId('item-vote-running')).toHaveTextContent('A group vote is running (Knit sweater, 7h 00m left)');
    await press('item-ask');
    expect(shop.api.shopAsk).toHaveBeenCalledTimes(1);
  });

  it('the server refuses: its words show on the page and nothing is claimed', async () => {
    const { shop } = await app({ tab: 'shop' });
    await openItem('cap');
    shop.api.shopBuy.mockRejectedValueOnce(new Error('no connection'));
    await press('item-buy');
    expect(await screen.findByTestId('item-problem')).toBeTruthy();
    expect(screen.queryByTestId('item-said')).toBeNull();
  });

  it('the shop cannot load: it says so and Try again works', async () => {
    const shop = fakeShop();
    shop.api.shop.mockRejectedValueOnce(new Error('down'));
    await app({ shop, tab: 'shop' });
    await fireEvent.press(await screen.findByTestId('shop-retry'));
    expect(await screen.findByTestId('shop-grid')).toBeTruthy();
  });
});

describe('the Wardrobe (Grumani-wardrobe.png)', () => {
  const owned = (item: string, over = {}) => ({ item, colour: 0, by: 'member' as const, nickname: 'Sara', locked: false, ...over });

  it('tap to try it on, "Wear now" dresses him, as often as you like: no limit a day and no line about one (owner, 24 Dec)', async () => {
    const { shop } = await app({ shop: fakeShop(shopView({ owned: [...shopView().owned, owned('hoodie', { colour: 2 }), owned('puffer-vest')] })), tab: 'shop' });
    await screen.findByTestId('shop-grid');
    await press('segment-wardrobe');
    expect(screen.getByTestId('wardrobe-tag')).toHaveTextContent('He is wearing');
    expect(screen.queryByTestId('wardrobe-line')).toBeNull();
    expect(screen.queryByText(/once a day/)).toBeNull();
    expect(screen.getByTestId('under-puffer-vest-0')).toHaveTextContent('Bought by Sara');
    await press('wear-puffer-vest-0');
    await press('wear-now');
    await waitFor(() => expect(shop.api.shopWear).toHaveBeenCalledTimes(1));
    expect(shop.api.shopWear.mock.calls[0]![1].top).toEqual({ item: 'puffer-vest', colour: 0 });
    await waitFor(() => expect(screen.getByTestId('wardrobe-tag')).toHaveTextContent('He is wearing'));
    await press('wear-hoodie-2');
    await press('wear-now');
    await waitFor(() => expect(shop.api.shopWear).toHaveBeenCalledTimes(2));
    expect(screen.queryByTestId('wardrobe-line')).toBeNull();
  });

  it("someone else dressed him less than 2 hours ago: the line says so and Wear now waits", async () => {
    const { shop } = await app({ shop: fakeShop(shopView({ lock: { until: '2026-12-22T13:12:00.000Z', by: 'Sara' }, owned: [...shopView().owned, owned('puffer-vest')] })), tab: 'shop' });
    await screen.findByTestId('shop-grid');
    await press('segment-wardrobe');
    expect(screen.getByTestId('wardrobe-line')).toHaveTextContent("Locked by Sara's outfit for 1h 12m");
    await press('wear-puffer-vest-0');
    await press('wear-now');
    expect(shop.api.shopWear).not.toHaveBeenCalled();
  });

  it('what clashes with his hat is greyed with the reason; a locked Grumani+ item says "Back with Grumani+"', async () => {
    const start = shopView();
    await app({ shop: fakeShop(shopView({ outfit: { ...start.outfit, hat: { item: 'cap', colour: 0 } }, owned: [...start.owned, owned('cap'), owned('headphones'), owned('gold-chain', { locked: true })] })), tab: 'shop' });
    await screen.findByTestId('shop-grid');
    await press('segment-wardrobe');
    await press('wardrobe-accessories');
    expect(screen.getByTestId('under-headphones-0')).toHaveTextContent('No headphones with a cap');
    expect(screen.getByTestId('under-gold-chain-0')).toHaveTextContent('Back with Grumani+');
    await press('wear-headphones-0');
    expect(screen.getByTestId('wardrobe-tag')).toHaveTextContent('He is wearing');
  });

  it('at most two accessories: a third takes the oldest one off; tapping one again takes it off', () => {
    const base = starterOutfit(PLAIN_LOOK.m);
    const w = (item: string) => ({ item, colour: 0 });
    const two = putOn(putOn({ ...base, accs: [] }, w('glasses')), w('watch'));
    expect(putOn(two, w('hoops')).accs.map((a) => a.item)).toEqual(['watch', 'hoops']);
    expect(putOn(two, w('watch'), true).accs.map((a) => a.item)).toEqual(['glasses']);
  });
});

describe('his room (Grumani-decorate.png)', () => {
  it('the pencil opens the 12 spots; a tray of what he owns; Get more opens the Shop on that spot; ‹ Done leaves', async () => {
    const { shop } = await app({ shop: fakeShop(shopView({ owned: [...shopView().owned, { item: 'lava-lamp', colour: 1, by: 'group', nickname: null, locked: false }] })) });
    await press('home-decorate');
    expect(await screen.findByTestId('decorate')).toBeTruthy();
    expect(screen.getAllByTestId(/^spot-/)).toHaveLength(13);
    await press('spot-corner');
    await fireEvent.press(await screen.findByTestId('tray-lava-lamp-1'));
    await waitFor(() => expect(shop.api.shopPlace).toHaveBeenCalledWith('g1', 'corner', { item: 'lava-lamp', colour: 1 }));
    expect(await screen.findByTestId('room-layer-lava-lamp-1')).toBeTruthy();
    // Back to the free plant.
    await press('tray-starter');
    await waitFor(() => expect(shop.view.room.corner).toBeUndefined());
    await press('tray-more');
    expect(await screen.findByTestId('item-lava-lamp')).toBeTruthy();
    expect(screen.queryByTestId('item-disco-ball')).toBeNull();
    await press('tab-home');
    await press('home-decorate');
    await press('decorate-done');
    expect(screen.getByTestId('home-care')).toBeTruthy();
  });

  it('every room piece has its picture, takes the place of the starter piece, and the mark is never empty', () => {
    const plain = roomLayers(10, true, {});
    expect(plain).toContain('black-and-lime-scarf-0');
    expect(plain).toContain('starter-plant');
    const lamp = roomLayers(10, true, { corner: { item: 'lava-lamp', colour: 0 } });
    expect(lamp).toContain('lava-lamp-0');
    expect(lamp).not.toContain('starter-plant');
    expect(roomLayers(8, false, {})).toContain('mess-8');
    const painted = roomLayers(10, true, { walls: { item: 'sky-paint', colour: 0 } });
    expect(painted[0]).toBe('sky-paint-0');
    for (const l of [...plain, ...lamp, ...painted]) expect(roomArt[l]).toBeTruthy();
  });

  it('Home, the games and the switcher draw what he wears now', () => {
    const outfit = { ...starterOutfit(PLAIN_LOOK.m), top: { item: 'hoodie', colour: 1 }, hat: { item: 'beanie', colour: 0 } };
    const s = samStateOf(careView({ outfit }));
    expect(s.look?.top).toBe('Hoodie');
    expect(s.wearing).toMatchObject({ hat: 'Beanie', colours: { top: expect.stringMatching(/^#/) } });
  });
});

describe('the spending vote card on the Chat tab (Grumani-chat-more.png 3 and 4)', () => {
  const open = { id: 'v1', item: 'puffer-vest', colour: 0, price: 400, askedBy: 'Sara', state: 'open' as const, closesAt: '2026-12-22T19:00:00.000Z', yes: 2, no: 1, voters: 5, myVote: null, canVote: true, potPays: 330, chipIns: [{ nickname: 'Sara', points: 50 }, { nickname: 'Jon', points: 20 }], myChipIn: 0, stillNeeded: 330 };

  it('shows the item, the count, what the pot pays and who chipped in; one final vote; chipping in is a decision sheet', async () => {
    const { shop } = await app({ shop: fakeShop(shopView({ vote: open })), tab: 'chat' });
    expect(await screen.findByTestId('spend-asks')).toHaveTextContent('Sara asks · 400 group points');
    expect(screen.getByTestId('spend-count')).toHaveTextContent('3 of 5 voted · closes in 7h 00m');
    expect(screen.getByTestId('spend-chips')).toHaveTextContent('Chipped in: Sara 50 · Jon 20');
    await press('spend-chip');
    expect(screen.getByTestId('chip-sheet')).toBeTruthy();
    expect(screen.queryByTestId('sheet-close')).toBeNull();
    for (const n of [10, 25, 50, 330]) expect(screen.getByTestId(`chip-${n}`)).toBeTruthy();
    await press('chip-25');
    await press('chip-confirm');
    await waitFor(() => expect(shop.api.shopChipIn).toHaveBeenCalledWith('g1', 'v1', 25));
    await waitFor(() => expect(screen.getByTestId('spend-pot')).toHaveTextContent('The pot pays 305'));
    await press('spend-yes');
    await waitFor(() => expect(screen.getByText('Yes · 3')).toBeTruthy());
    await press('spend-no');
    expect(shop.api.shopVote).toHaveBeenCalledTimes(1);
  });

  it('closed it becomes one line, and a failed vote says the chip-in came back', async () => {
    await app({ shop: fakeShop(shopView({ vote: { ...open, state: 'tie', myChipIn: 50 } })), tab: 'chat' });
    expect(await screen.findByText('Puffer vest vote closed: No buy (tie)')).toBeTruthy();
    expect(screen.getByTestId('spend-came-back')).toHaveTextContent('Your 50 came back to you');
    expect(screen.queryByTestId('spend-card')).toBeNull();
  });
});

describe('buying with money (pretend store)', () => {
  it('ties the store to this account, pays, and the item is his once the server says so', async () => {
    const { shop, purchases } = await app({ tab: 'shop' });
    expect(purchases.log).toContain('identify:u1');
    await openItem('varsity-jacket');
    // The price is the store's own; nothing stands in for it before the store answers (owner, 30 Dec).
    expect(await screen.findByTestId('item-money')).toHaveTextContent('£1.99');
    await press('item-buy-money');
    // After a paid item, and only after: it belongs to this Grumani (owner, 30 Dec).
    expect(await screen.findByTestId('item-said')).toHaveTextContent('Varsity jacket is in the wardrobe. It stays with Sam.');
    expect(shop.api.shopPremium.mock.invocationCallOrder[0]!).toBeLessThan(shop.api.storeSync.mock.invocationCallOrder[0]!);
  });

  it('cancelled closes quietly; pending, failed and late say so (ERROR-MESSAGES 23 to 27)', async () => {
    const { shop, purchases } = await app({ tab: 'shop' });
    await openItem('varsity-jacket');
    purchases.next = { ok: false, reason: 'cancelled' };
    await press('item-buy-money');
    await waitFor(() => expect(purchases.log.filter((l) => l === 'item')).toHaveLength(1));
    expect(screen.queryByTestId('store-sheet')).toBeNull();
    purchases.next = { ok: false, reason: 'pending' };
    await press('item-buy-money');
    expect(await screen.findByText('Your purchase is waiting for approval. It will appear when it goes through.')).toBeTruthy();
    await press('store-ok');
    purchases.next = { ok: false, reason: 'failed' };
    await press('item-buy-money');
    expect(await screen.findByText("The store couldn't complete that. You haven't been charged. Try again later.")).toBeTruthy();
    expect(shop.api.storeSync).not.toHaveBeenCalled();
    // Paid, but RevenueCat has not heard yet.
    jest.useFakeTimers();
    purchases.next = { ok: true };
    shop.api.storeSync.mockImplementation(async () => ({ plusActive: false, found: false, waiting: 0 }));
    await press('store-retry');
    await act(async () => {
      await jest.advanceTimersByTimeAsync(8000);
    });
    jest.useRealTimers();
    expect(await screen.findByTestId('store-late')).toBeTruthy();
    expect(screen.queryByTestId('item-said')).toBeNull();
  }, 20000);

  it('M7: until the store has answered there is no price anywhere and nothing to buy with money', async () => {
    const { purchases } = await app({ tab: 'shop', prices: { premiumItem: null, plusMonthly: null } });
    await openItem('varsity-jacket');
    expect(screen.queryByTestId('item-money')).toBeNull();
    expect(screen.getByTestId('item-buy-money')).toHaveTextContent('Buy');
    expect(screen.queryByText(/£/)).toBeNull();
    await press('item-buy-money');
    expect(purchases.log).not.toContain('item');
    expect(screen.getByTestId('item-plus-line')).toHaveTextContent('2 premium items a week');
    await press('item-plus');
    await screen.findByTestId('plus-sheet');
    expect(screen.queryByTestId('plus-price')).toBeNull();
    await press('plus-subscribe');
    expect(purchases.log).not.toContain('plus');
  });

  it('Grumani+: the sheet has the price, the terms and Restore; after subscribing the row counts, and "Take it" asks once', async () => {
    const { shop, pages } = await app({ tab: 'shop' });
    await openItem('puffer-jacket');
    await waitFor(() => expect(screen.getByTestId('item-plus-line')).toHaveTextContent('2 premium items a week · £3.99 a month'));
    // Owner, 30 Dec: Grumani+ is the highlighted (black) button and Buy is plain text under it.
    expect(screen.getByTestId('item-plus')).toHaveStyle({ backgroundColor: '#111111' });
    expect(screen.getByTestId('item-buy-money')).not.toHaveStyle({ backgroundColor: '#111111' });
    await press('item-plus');
    expect(await screen.findByTestId('plus-price')).toHaveTextContent('£3.99 a month');
    expect(screen.getByTestId('sheet-close')).toBeTruthy();
    expect(screen.getByText(/Renews every month until you cancel/)).toBeTruthy();
    await press('plus-terms');
    await press('plus-privacy');
    // Grumani's own Terms, the same on iPhone and Android (owner, 30 Dec).
    expect(pages).toEqual(['https://grumani.app/terms', 'https://grumani.app/privacy']);
    expect(screen.getByTestId('plus-restore')).toBeTruthy();
    await press('plus-subscribe');
    await waitFor(() => expect(screen.queryByTestId('plus-sheet')).toBeNull());
    await waitFor(() => expect(screen.getByTestId('item-plus-line')).toHaveTextContent('2 of 2 left this week'), { timeout: 8000 });
    await press('item-plus');
    expect(screen.getByText('Take the Puffer jacket?')).toBeTruthy();
    expect(screen.getByText('It uses 1 of your 2 Grumani+ items this week. You will have 1 left until Monday.')).toBeTruthy();
    await press('take-not-now');
    expect(shop.api.shopTake).not.toHaveBeenCalled();
    await press('item-plus');
    await press('take-it');
    expect(await screen.findByTestId('item-said')).toBeTruthy();
    expect(shop.api.shopTake).toHaveBeenCalledTimes(1);
  }, 20000);

  it('none left this week: "Back Monday", and the row cannot be pressed', async () => {
    await app({ shop: fakeShop(shopView({ plus: { active: true, left: 0, perWeek: 2 } })), tab: 'shop' });
    await openItem('puffer-jacket');
    expect(screen.getByTestId('item-plus-line')).toHaveTextContent('Back Monday');
    // With this week's two used up there is nothing to tap there, so Buy is the black button again.
    expect(screen.getByTestId('item-plus')).toHaveStyle({ backgroundColor: '#FFFFFF' });
    await press('item-plus');
    expect(screen.queryByTestId('take-sheet')).toBeNull();
  });
});

describe('the wallet, the leaderboard, Me and Settings', () => {
  it('the coins open the wallet: points, pot, today and the last movements; × closes it', async () => {
    await app();
    await press('home-wallet-button');
    expect(await screen.findByTestId('wallet-today')).toHaveTextContent('45 of 100');
    for (const words of ['Shower, perfect', 'Caress', 'Hoodie', 'New Grumani bonus']) expect(screen.getByText(words)).toBeTruthy();
    expect(screen.getByText('-150')).toBeTruthy();
    await press('sheet-close');
    await waitFor(() => expect(screen.queryByTestId('wallet-sheet')).toBeNull());
  });

  it('the trophy shows a dot when #1 changed and opens the leaderboard with a crown on #1', async () => {
    const { shop } = await app({ care: fakeCare(careView({ newLeader: true })) });
    expect(screen.getByTestId('home-trophy-dot')).toBeTruthy();
    await press('home-trophy');
    expect(await screen.findByTestId('leader-crown')).toBeTruthy();
    expect(screen.getByTestId('leader-2')).toHaveTextContent(/You/);
    expect(screen.getByText('2,940')).toBeTruthy();
    expect(shop.api.leaderboard).toHaveBeenCalledWith('g1');
    // Owner, 29 and 30 Dec: a member marked away says so on their row.
    expect(screen.getByTestId('leader-1-away')).toHaveTextContent('Away');
    expect(screen.queryByTestId('leader-2-away')).toBeNull();
    await press('leaderboard-new');
    expect(screen.queryByTestId('leaderboard-sheet')).toBeNull();
  });

  it("Me shows the three numbers; Settings manages Grumani+ and says what Restore found", async () => {
    const { shop, purchases, pages } = await app({ me: me({ plus: { active: true, until: '2027-01-21T10:00:00.000Z', willRenew: false } }), tab: 'me' });
    expect(await screen.findByTestId('me-points')).toHaveTextContent('620');
    expect(screen.getByTestId('me-lifetime')).toHaveTextContent('2,710');
    expect(screen.getByTestId('me-streak')).toHaveTextContent('12 days');
    await press('me-settings');
    expect(await screen.findByText('Ends 21 Jan')).toBeTruthy();
    await press('settings-plus');
    expect(pages[0]).toContain('apple.com/account/subscriptions');
    await press('settings-restore');
    expect(await screen.findByText("We couldn't find any purchases on this account.")).toBeTruthy();
    await press('store-ok');
    shop.paid.plus = true;
    await press('settings-restore');
    expect(await screen.findByText('Your purchases are back.')).toBeTruthy();
    await press('store-ok');
    purchases.restoreWorks = false;
    await press('settings-restore');
    expect(await screen.findByTestId('store-failed')).toBeTruthy();
  });

  it("Android's back closes the new sheets, like their ×", () => {
    expect([backAction({ name: 'wallet', groupId: 'g1' }), backAction({ name: 'leaderboard', groupId: 'g1' }), backAction({ name: 'plus' })]).toEqual(['close', 'close', 'close']);
  });
});

function BeforeBirth({ me: who }: { me: Me }) {
  const services: Services = {
    analytics: createFakeAnalytics(),
    crash: createFakeCrash(),
    store: createMemoryStore({ [AGE_CONFIRMED_KEY]: '2026-12-15', 'chat:privacy-seen': '1' }),
    api: { me: async () => who } as unknown as ApiClient,
    identity: createFakeIdentity(),
    device: { timezone: () => 'Europe/London', share: async () => {}, appVersion: '1' },
  };
  return (
    <ServicesProvider services={services}>
      <AppFlow tabs={<TabShell />} />
    </ServicesProvider>
  );
}

it("Android's back in the Shop: an item's page and the Wardrobe go to the shop, the shop to Home, Decorate to Home (owner, 26 Dec)", async () => {
  const back = fakeAndroidBack();
  try {
    await app({ tab: 'shop' });
    await screen.findByTestId('shop-grid');
    await fireEvent.press((await screen.findAllByTestId(/^item-/))[0]!);
    await screen.findByTestId('item-page');
    expect(await back.press()).toBe(true);
    expect(await screen.findByTestId('shop-grid')).toBeTruthy();
    await press('segment-wardrobe');
    expect(await screen.findByTestId('wardrobe')).toBeTruthy();
    expect(await back.press()).toBe(true);
    expect(await screen.findByTestId('shop-grid')).toBeTruthy();
    expect(await back.press()).toBe(true);
    await fireEvent.press(await screen.findByTestId('home-decorate'));
    expect(await screen.findByTestId('decorate')).toBeTruthy();
    expect(await back.press()).toBe(true);
    expect(await screen.findByTestId('home-care')).toBeTruthy();
    expect(await back.press()).toBe(false);
  } finally {
    back.restore();
  }
});

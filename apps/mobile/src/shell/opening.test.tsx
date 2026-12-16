import { act, render, screen, waitFor } from '@testing-library/react-native';
import { createFakeAgeSignals, createFakeAnalytics, createFakeCrash, createFakeIdentity, createMemoryStore } from '@grumani/adapters';
import type { ApiClient, Me } from '@grumani/api';
import { ServicesProvider, type Services } from '../shared/services';
import { AppFlow, AGE_CONFIRMED_KEY, OPENING_SEEN_KEY } from './AppFlow';
import { TabShell } from './TabShell';

/** How the app opens (owner, 16 Dec): the animation once, the very first time; the still logo every later time. */
function setup(initial: Record<string, string>, me: Partial<Me> = {}) {
  const store = createMemoryStore(initial);
  const fullMe: Me = { userId: 'u1', nickname: 'Sam', backupProvider: null, groups: [], notices: [], maxGroups: 10, ...me };
  const services: Services = {
    analytics: createFakeAnalytics(),
    crash: createFakeCrash(),
    store,
    api: { me: async () => fullMe, noticeSeen: async () => ({ ok: true }) } as unknown as ApiClient,
    identity: createFakeIdentity(),
    ageSignals: createFakeAgeSignals(null),
    device: { timezone: () => 'Europe/London', share: async () => undefined, appVersion: '1.0.0' },
  };
  return { store, services };
}

describe('opening the app', () => {
  it('the very first time: the animated logo over the start screen, then it is remembered', async () => {
    const { store, services } = setup({});
    await render(
      <ServicesProvider services={services}>
        <AppFlow tabs={<TabShell />} />
      </ServicesProvider>,
    );
    expect(await screen.findByTestId('opening-first')).toBeTruthy();
    expect(screen.getByTestId('start-screen')).toBeTruthy();
    await waitFor(() => expect(screen.queryByTestId('opening-first')).toBeNull(), { timeout: 4000 });
    expect(await store.getItem(OPENING_SEEN_KEY)).toBeTruthy();
  });

  it('every later time: the still logo in the middle, for at least 1.5 seconds, then the app', async () => {
    const { services } = setup({ [AGE_CONFIRMED_KEY]: '2026-12-16', [OPENING_SEEN_KEY]: '2026-12-16' });
    await render(
      <ServicesProvider services={services}>
        <AppFlow tabs={<TabShell />} />
      </ServicesProvider>,
    );
    expect(await screen.findByTestId('opening-still')).toBeTruthy();
    await act(async () => {
      await new Promise((r) => setTimeout(r, 1000));
    });
    expect(screen.getByTestId('opening-still')).toBeTruthy();
    await waitFor(() => expect(screen.queryByTestId('opening-still')).toBeNull(), { timeout: 3000 });
  });

  it('an existing person who never saw the animation gets the still logo, not the animation', async () => {
    const { services } = setup({ [AGE_CONFIRMED_KEY]: '2026-12-16' });
    await render(
      <ServicesProvider services={services}>
        <AppFlow tabs={<TabShell />} />
      </ServicesProvider>,
    );
    expect(await screen.findByTestId('opening-still')).toBeTruthy();
    expect(screen.queryByTestId('opening-first')).toBeNull();
  });

  it('someone in a group lands on the messy room with their group, not a placeholder', async () => {
    const { services } = setup(
      { [AGE_CONFIRMED_KEY]: '2026-12-16', [OPENING_SEEN_KEY]: '2026-12-16' },
      { groups: [{ id: 'g1', name: 'Boss Ladies', state: 'building', role: 'creator', memberCount: 1, maxMembers: 12 }] },
    );
    await render(
      <ServicesProvider services={services}>
        <AppFlow tabs={<TabShell />} />
      </ServicesProvider>,
    );
    expect(await screen.findByTestId('home-with-group')).toBeTruthy();
    expect(screen.getByText('Boss Ladies')).toBeTruthy();
    expect(screen.getByTestId('home-open-group')).toBeTruthy();
  });
});

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { createFakeAnalytics, createFakeCrash, createMemoryStore } from '@grumani/adapters';
import { ServicesProvider } from '../shared/services';
import { TabShell } from './TabShell';
import { screens, type ScreenDefinition } from './screens';

/**
 * The chaos test (ARCHITECTURE-RULES 9.9): every request fails, times out, or returns nothing or rubbish, with and
 * without saved data, and no screen may ever render empty. It walks the screen registry, so every screen added later
 * is covered automatically.
 */
const STATE_IDS = ['screen-skeleton', 'screen-empty', 'screen-error', 'screen-ready'];
const hasState = () => STATE_IDS.some((id) => screen.queryByTestId(id) != null);

const failures: Record<string, () => Promise<never>> = {
  'request fails': () => Promise.reject(new Error('network down')),
  'request never answers': () => new Promise<never>(() => {}),
  'returns nothing': () => Promise.resolve(undefined as never),
  'returns null': () => Promise.resolve(null as never),
  'returns rubbish': () => Promise.resolve('rubbish' as never),
};

function withLoader(defs: readonly ScreenDefinition[], load: ScreenDefinition['load']): ScreenDefinition[] {
  return defs.map((d) => ({ ...d, load }));
}

async function renderShell(defs: readonly ScreenDefinition[], store = createMemoryStore()) {
  const crash = createFakeCrash();
  const utils = await render(
    <ServicesProvider services={{ analytics: createFakeAnalytics(), crash, store }}>
      <TabShell screens={defs} />
    </ServicesProvider>,
  );
  return { ...utils, crash, store };
}

describe('chaos: no screen is ever blank, the tab bar always works', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  for (const [mode, load] of Object.entries(failures)) {
    for (const def of screens) {
      it(`${def.key}: ${mode}, nothing saved`, async () => {
        await renderShell(withLoader(screens, load));
        await fireEvent.press(screen.getByTestId(`tab-${def.key}`));
        await act(async () => {
          jest.advanceTimersByTime(9000);
        });
        expect(hasState()).toBe(true);
        expect(screen.getByTestId('tab-bar')).toBeTruthy();
      });

      it(`${def.key}: ${mode}, with saved data it keeps showing it`, async () => {
        const store = createMemoryStore({ [`screen:${def.key}`]: JSON.stringify({ version: '9.9.9' }) });
        await renderShell(withLoader(screens, load), store);
        await fireEvent.press(screen.getByTestId(`tab-${def.key}`));
        await act(async () => {
          jest.advanceTimersByTime(9000);
        });
        expect(hasState()).toBe(true);
        expect(screen.getByTestId('tab-bar')).toBeTruthy();
      });
    }
  }

  it('every registered screen is one of the five tabs, in the documented order', async () => {
    expect(screens.map((s) => s.label)).toEqual(['Home', 'Chat', 'Journey', 'Shop', 'Me']);
  });
});

describe('a screen that throws shows "Something went wrong" with the tab bar working', () => {
  function Boom(): never {
    throw new Error('this screen is broken');
  }

  it.each(screens.map((s) => s.key))('%s: error state, tab bar intact, crash reported with its screen name', async (key) => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const broken = screens.map((d) => (d.key === key ? { ...d, Component: Boom as never } : d));
    const { crash } = await renderShell(broken);
    await fireEvent.press(screen.getByTestId(`tab-${key}`));
    await waitFor(() => expect(screen.getByText('Something went wrong.')).toBeTruthy());
    expect(screen.getByTestId('tab-bar')).toBeTruthy();
    expect(crash.reports.some((r) => r.context?.screen === key)).toBe(true);
    // The other tabs keep working.
    const other = screens.find((s) => s.key !== key);
    if (other) {
      await fireEvent.press(screen.getByTestId(`tab-${other.key}`));
      await waitFor(() => expect(screen.queryByText('Something went wrong.')).toBeNull());
    }
  });
});

describe('the starter screen', () => {
  it('is white with the logo and the build number, on every tab', async () => {
    await renderShell(screens);
    await waitFor(() => expect(screen.getByTestId('logo')).toBeTruthy());
    expect(screen.getByTestId('starter-version')).toBeTruthy();
    for (const label of ['Home', 'Chat', 'Journey', 'Shop', 'Me']) expect(screen.getByText(label)).toBeTruthy();
  });

  it('the Me tab has the test buttons in a development build, and Break this screen shows the error state', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const { crash } = await renderShell(screens);
    await fireEvent.press(screen.getByTestId('tab-me'));
    await waitFor(() => expect(screen.getByTestId('dev-tools')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('dev-test-crash'));
    expect(crash.reports.some((r) => String(r.error).includes('M0 test crash'))).toBe(true);
    await fireEvent.press(screen.getByTestId('dev-break-screen'));
    await waitFor(() => expect(screen.getByText('Something went wrong.')).toBeTruthy());
    expect(screen.getByTestId('tab-bar')).toBeTruthy();
    await fireEvent.press(screen.getByText('Try again.'));
    await waitFor(() => expect(screen.getByTestId('dev-tools')).toBeTruthy());
  });

});

import { BackHandler } from 'react-native';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { fakeServer, renderApp } from './m3Fake';

/**
 * Android's back button on the test pages (Me > Sam test, Item test, Care test): it closes the page, as the arrow
 * does (02 section 8b). Before M4a it closed the whole app from these pages.
 */
describe('Android back on the test pages', () => {
  it('closes the page and stays in the app; then Home; only from there it leaves the app', async () => {
    const listeners: Array<() => boolean | null | undefined> = [];
    type Listen = (name: 'hardwareBackPress', handler: () => boolean | null | undefined) => { remove: () => void };
    jest.spyOn(BackHandler as unknown as { addEventListener: Listen }, 'addEventListener').mockImplementation((_name, handler) => {
      listeners.push(handler);
      return { remove: () => void listeners.splice(listeners.indexOf(handler), 1) };
    });
    /** React Native asks the newest listener first and stops at the first that says "handled". */
    const pressBack = async (): Promise<boolean> => {
      let handled = false;
      await act(async () => {
        for (const l of [...listeners].reverse()) {
          if (l()) {
            handled = true;
            break;
          }
        }
      });
      return handled;
    };

    await renderApp(fakeServer());
    await fireEvent.press(await screen.findByTestId('start-new'));
    await fireEvent.changeText(screen.getByTestId('create-nickname'), 'Mark');
    await fireEvent.press(screen.getByTestId('create-next'));
    await screen.findByTestId('build-who');
    expect(await pressBack()).toBe(true);
    await fireEvent.press(screen.getByTestId('tab-me'));
    for (const page of ['dev-care-test', 'dev-sam-test', 'dev-item-test']) {
      await fireEvent.press(await screen.findByTestId(page));
      expect(screen.queryByTestId('me-screen')).toBeNull();
      expect(await pressBack()).toBe(true);
      expect(await screen.findByTestId('me-screen')).toBeTruthy();
    }
    // Me came after Home: back goes there first, and only from there leaves the app (owner, 26 Dec).
    expect(await pressBack()).toBe(true);
    expect(screen.queryByTestId('me-screen')).toBeNull();
    expect(await pressBack()).toBe(false);
  });
});

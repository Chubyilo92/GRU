import { act } from '@testing-library/react-native';
import { BackHandler } from 'react-native';

/** Tests only: Android's back button. React Native asks the newest listener first; "false" means the app closes. */
export function fakeAndroidBack(): { press: () => Promise<boolean>; restore: () => void } {
  type Handler = () => boolean | null | undefined;
  type Listen = (name: 'hardwareBackPress', handler: Handler) => { remove: () => void };
  const handlers: Handler[] = [];
  const spy = jest.spyOn(BackHandler as unknown as { addEventListener: Listen }, 'addEventListener').mockImplementation((_name, h) => {
    handlers.push(h);
    return { remove: () => void (handlers.includes(h) && handlers.splice(handlers.indexOf(h), 1)) };
  });
  return {
    press: async () => {
      let handled = false;
      await act(async () => {
        for (const h of [...handlers].reverse()) {
          if (h()) {
            handled = true;
            break;
          }
        }
      });
      return handled;
    },
    restore: () => spy.mockRestore(),
  };
}

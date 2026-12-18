import { act, fireEvent, screen } from '@testing-library/react-native';
import { fakeServer, renderApp } from './m3Fake';

// Its own file: a test that fakes the clock leaves later tests in the same file unable to render.
describe('the birth plays by itself', () => {
  it('the Sam they built, then rock bottom, with no taps; then a tap goes on', async () => {
    jest.useFakeTimers();
    try {
      const api = fakeServer();
      api.state.born = true;
      api.me.mockResolvedValue({ userId: 'u1', nickname: 'Mark', backupProvider: null, groups: [{ id: 'g1', name: 'The Lads', state: 'born', role: 'creator', memberCount: 2, maxMembers: 12, mascotName: 'Sam', pendingReveal: true }], notices: [], maxGroups: 10 });
      await renderApp(api, { confirmed: true });
      await act(async () => {
        await jest.advanceTimersByTimeAsync(1000);
      });
      expect(await screen.findByTestId('reveal-1')).toBeTruthy();
      expect(screen.queryByText(/Nobody picked/)).toBeNull();
      await act(async () => {
        await jest.advanceTimersByTimeAsync(15000);
      });
      expect(screen.getByTestId('reveal-2')).toBeTruthy();
      await fireEvent.press(screen.getByTestId('reveal-2'));
      expect(await screen.findByTestId('reveal-3')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });
});

import { act, fireEvent, screen } from '@testing-library/react-native';
import { fakeServer, renderApp } from './m3Fake';

// Its own file: a test that fakes the clock leaves later tests in the same file unable to render.
describe('edge cases: no connection', () => {
  it('a promise that could not be saved stays on the promise with an empty ring, ready to hold again', async () => {
    jest.useFakeTimers();
    try {
      const api = fakeServer();
      api.state.born = true;
      api.state.revealSeen = true;
      api.me.mockResolvedValue({ userId: 'u1', nickname: 'Mark', backupProvider: null, groups: [{ id: 'g1', name: 'The Lads', state: 'born', role: 'creator', memberCount: 2, maxMembers: 12, mascotName: 'Sam', pendingReveal: true }], notices: [], maxGroups: 10 });
      api.promise.mockRejectedValueOnce(new Error('offline'));
      await renderApp(api, { confirmed: true });
      await act(async () => {
        await jest.advanceTimersByTimeAsync(1000);
      });
      const hold = await screen.findByTestId('promise-hold');
      fireEvent(hold, 'pressIn');
      await act(async () => {
        await jest.advanceTimersByTimeAsync(2200);
      });
      fireEvent(hold, 'pressOut');
      await act(async () => {
        await jest.advanceTimersByTimeAsync(1500);
      });
      expect(screen.getByTestId('promise')).toBeTruthy();
      expect(screen.getByText('Something went wrong. Try again.')).toBeTruthy();
      expect(screen.queryByText('Promised.')).toBeNull();
      // Still here a while later (it did not go Home pretending it saved), and the hold is ready again.
      await act(async () => {
        await jest.advanceTimersByTimeAsync(3000);
      });
      expect(screen.getByTestId('promise-hold')).toBeTruthy();
      expect(screen.getByText('Something went wrong. Try again.')).toBeTruthy();
      expect(api.promise).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });
});

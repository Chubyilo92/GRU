import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { BackHandler } from 'react-native';
import { ApiRequestError, type Me } from '@grumani/api';
import { fakeServer, renderApp } from './m3Fake';
import { careView, fakeCare } from '../shared/careFake';

// ---------------------------------------------------------------------------------------------------------------
// Edge cases (owner, 18 Dec): people using it in ways we would not expect.
// ---------------------------------------------------------------------------------------------------------------

/** Android's own back button: the handlers the app registers, newest first, as the phone calls them. */
function androidBack() {
  type Handler = Parameters<typeof BackHandler.addEventListener>[1];
  const handlers: Handler[] = [];
  const spy = jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_e, h) => {
    handlers.push(h);
    return { remove: () => void handlers.splice(handlers.indexOf(h), 1) };
  });
  return {
    press: async () => {
      let handled = false;
      await act(async () => {
        for (const h of [...handlers].reverse()) if ((h as () => boolean | null | undefined)()) return void (handled = true);
      });
      return handled;
    },
    restore: () => spy.mockRestore(),
  };
}

const buildingMe = (role: 'creator' | 'member' = 'creator'): Me => ({ userId: 'u1', nickname: 'Mark', backupProvider: null, groups: [{ id: 'g1', name: 'The Lads', state: 'building', role, memberCount: 2, maxMembers: 12 }], notices: [], maxGroups: 10 });

describe('edge cases: Android back button', () => {
  it('goes back one page, saves nothing on a part left unchosen, goes Home from the board, and does nothing on the reveal and the promise', async () => {
    const back = androidBack();
    try {
      const api = fakeServer();
      await renderApp(api);
      await fireEvent.press(await screen.findByTestId('start-new'));
      await fireEvent.changeText(screen.getByTestId('create-nickname'), 'Mark');
      await fireEvent.press(screen.getByTestId('create-next'));
      expect(await screen.findByTestId('build-who')).toBeTruthy();

      // Back on "Who is your Grumani?": Home, with the group kept; opening it comes back to the same question.
      api.me.mockResolvedValue(buildingMe());
      expect(await back.press()).toBe(true);
      await waitFor(() => expect(screen.queryByTestId('build-who')).toBeNull());
      await fireEvent.press(await screen.findByTestId('home-open-group'));
      expect(await screen.findByTestId('build-who')).toBeTruthy();
      expect(api.createGroup).toHaveBeenCalledTimes(1);

      await fireEvent.press(screen.getByTestId('who-m'));
      await fireEvent.press(screen.getByTestId('who-next'));
      expect(await screen.findByTestId('build-parts')).toBeTruthy();

      // A part looked at, an option tapped, then back: nothing saved.
      await fireEvent.press(screen.getByTestId('part-hair'));
      expect(await screen.findByTestId('build-option')).toBeTruthy();
      await fireEvent.press(screen.getByTestId('option-3'));
      expect(await back.press()).toBe(true);
      await waitFor(() => expect(screen.queryByTestId('build-option')).toBeNull());
      expect(screen.getByTestId('build-parts')).toBeTruthy();
      expect(api.pick).not.toHaveBeenCalled();
      expect(screen.getByText('You can add up to 3 parts. 0 chosen.')).toBeTruthy();

      // Back from the parts list: Home. Nothing lost; the app does not close.
      expect(await back.press()).toBe(true);
      await waitFor(() => expect(screen.queryByTestId('build-parts')).toBeNull());
      // With nothing open, back is the phone's (the app goes to the background as usual).
      expect(await back.press()).toBe(false);

      // The board: back goes Home, as its arrow does.
      api.state.done = true;
      api.picks.set('hair', { by: 'u1', option: 'Afro' });
      api.state.typeAsked = true;
      await fireEvent.press(await screen.findByTestId('home-open-group'));
      expect(await screen.findByTestId('build-board')).toBeTruthy();
      expect(await back.press()).toBe(true);
      await waitFor(() => expect(screen.queryByTestId('build-board')).toBeNull());
      expect(screen.getByTestId('home-open-group')).toBeTruthy();

      // Born: the reveal and the promise are forward only; back does nothing.
      await fireEvent.press(screen.getByTestId('home-open-group'));
      await fireEvent.press(await screen.findByTestId('board-finish'));
      await fireEvent.press(screen.getByTestId('finish-confirm'));
      expect(await screen.findByTestId('reveal-1')).toBeTruthy();
      expect(await back.press()).toBe(true);
      expect(screen.getByTestId('reveal-1')).toBeTruthy();
      await fireEvent.press(screen.getByTestId('reveal-1'));
      expect(await back.press()).toBe(true);
      expect(screen.getByTestId('reveal-2')).toBeTruthy();
      await fireEvent.press(screen.getByTestId('reveal-2'));
      await fireEvent.press(screen.getByTestId('reveal-meet'));
      expect(await screen.findByTestId('promise')).toBeTruthy();
      expect(await back.press()).toBe(true);
      expect(screen.getByTestId('promise')).toBeTruthy();
    } finally {
      back.restore();
    }
  });
});

describe('edge cases: double taps', () => {
  it('two quick taps on "Choose this" save once and close one page only', async () => {
    const api = fakeServer();
    api.state.base = 'm';
    api.me.mockResolvedValue(buildingMe());
    await renderApp(api, { confirmed: true });
    await fireEvent.press(await screen.findByTestId('home-open-group'));
    await fireEvent.press(await screen.findByTestId('part-hair'));
    await screen.findByTestId('build-option');
    const choose = screen.getByTestId('option-choose');
    await act(async () => {
      fireEvent.press(choose);
      fireEvent.press(choose);
      fireEvent.press(screen.getByTestId('option-back'));
    });
    await waitFor(() => expect(screen.queryByTestId('build-option')).toBeNull());
    expect(api.pick).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('build-parts')).toBeTruthy();
    expect(screen.getByText('You can add up to 3 parts. 1 chosen.')).toBeTruthy();
  });

  it('two quick taps on Suggest send the name once; a double tap on a group type answers once', async () => {
    const api = fakeServer();
    api.state.base = 'm';
    api.picks.set('hair', { by: 'u1', option: 'Afro' });
    api.me.mockResolvedValue(buildingMe());
    await renderApp(api, { confirmed: true });
    await fireEvent.press(await screen.findByTestId('home-open-group'));
    await fireEvent.press(await screen.findByTestId('parts-done'));
    await screen.findByTestId('group-type-sheet');
    await act(async () => {
      fireEvent.press(screen.getByTestId('type-work'));
      fireEvent.press(screen.getByTestId('type-work'));
    });
    await screen.findByTestId('build-name');
    expect(api.setGroupType).toHaveBeenCalledTimes(1);
    expect(api.buildDone).toHaveBeenCalledTimes(1);
    await fireEvent.changeText(screen.getByTestId('name-input'), 'Gary');
    await act(async () => {
      fireEvent.press(screen.getByTestId('name-suggest'));
      fireEvent.press(screen.getByTestId('name-suggest'));
      fireEvent.press(screen.getByTestId('name-skip'));
    });
    expect(await screen.findByTestId('build-invite')).toBeTruthy();
    expect(api.suggestName).toHaveBeenCalledTimes(1);
  });
});

describe('edge cases: born while you are somewhere else', () => {
  it('on a part when the time runs out: straight to the reveal, with no error and no he or she', async () => {
    const api = fakeServer();
    api.state.base = 'n';
    api.me.mockResolvedValue(buildingMe());
    await renderApp(api, { confirmed: true });
    await fireEvent.press(await screen.findByTestId('home-open-group'));
    await fireEvent.press(await screen.findByTestId('part-top'));
    await screen.findByTestId('build-option');
    api.state.born = true;
    await fireEvent.press(screen.getByTestId('option-choose'));
    expect(await screen.findByTestId('reveal-1')).toBeTruthy();
    expect(screen.queryByText(/already been born/)).toBeNull();
    expect(screen.queryByTestId('build-option')).toBeNull();
  });

  it('on the name screen: the next check takes them to the reveal', async () => {
    const api = fakeServer();
    api.state.base = 'm';
    api.state.done = true;
    api.state.typeAsked = true;
    api.picks.set('hair', { by: 'u1', option: 'Afro' });
    api.me.mockResolvedValue(buildingMe());
    await renderApp(api, { confirmed: true });
    await fireEvent.press(await screen.findByTestId('home-open-group'));
    expect(await screen.findByTestId('build-board')).toBeTruthy();
    api.state.done = false;
    await fireEvent.press(await screen.findByTestId('board-finish'));
    api.state.born = true;
    await fireEvent.press(screen.getByTestId('finish-confirm'));
    expect(await screen.findByTestId('reveal-1')).toBeTruthy();
  });
});

describe('edge cases: no connection', () => {
  it('opening the build offline says so with Try again, and Try again recovers', async () => {
    const api = fakeServer();
    api.state.base = 'm';
    api.me.mockResolvedValue(buildingMe());
    api.build.mockRejectedValueOnce(new Error('offline'));
    await renderApp(api, { confirmed: true });
    await fireEvent.press(await screen.findByTestId('home-open-group'));
    expect(await screen.findByText('Something went wrong.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('build-entry-retry'));
    expect(await screen.findByTestId('build-parts')).toBeTruthy();
  });

  it('skipping the group type card while offline does not bring it back again and again', async () => {
    const api = fakeServer();
    api.state.base = 'm';
    api.me.mockResolvedValue(buildingMe());
    api.setGroupType.mockRejectedValue(new ApiRequestError('Something went wrong.', 500, 'server'));
    await renderApp(api, { confirmed: true });
    await fireEvent.press(await screen.findByTestId('home-open-group'));
    for (const card of ['hair', 'face', 'shoes'] as const) {
      await fireEvent.press(await screen.findByTestId(`part-${card}`));
      await fireEvent.press(await screen.findByTestId('option-choose'));
      await waitFor(() => expect(screen.queryByTestId('build-option')).toBeNull());
    }
    expect(await screen.findByTestId('group-type-sheet')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('type-skip'));
    await waitFor(() => expect(screen.queryByTestId('group-type-sheet')).toBeNull());
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });
    expect(screen.queryByTestId('group-type-sheet')).toBeNull();
    expect(api.setGroupType).toHaveBeenCalledTimes(1);
  });


});

describe('continue building a Grumani left half-built (owner, 18 Dec)', () => {
  it('Home says "Continue building"; tapping the Grumani in Me opens its build where they left off', async () => {
    const api = fakeServer();
    api.state.base = 'm';
    api.picks.set('hair', { by: 'u1', option: 'Afro' });
    api.me.mockResolvedValue(buildingMe());
    await renderApp(api, { confirmed: true });
    expect(await screen.findByText('Continue building')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('tab-me'));
    await fireEvent.press(await screen.findByTestId('grumani-row-The Lads'));
    expect(await screen.findByTestId('build-parts')).toBeTruthy();
    expect(screen.getByText('You can add up to 3 parts. 1 chosen.')).toBeTruthy();
    expect(screen.queryByTestId('group-body')).toBeNull();
  });

  it('after Done, the Grumani in Me opens the live board (the empty figure, the countdown and the parts picked)', async () => {
    const api = fakeServer();
    api.state.base = 'm';
    api.state.done = true;
    api.state.typeAsked = true;
    api.picks.set('hair', { by: 'u1', option: 'Afro' });
    api.me.mockResolvedValue(buildingMe());
    await renderApp(api, { confirmed: true });
    await fireEvent.press(await screen.findByTestId('tab-me'));
    await fireEvent.press(await screen.findByTestId('grumani-row-The Lads'));
    expect(await screen.findByTestId('build-board')).toBeTruthy();
  });

  it('a born Grumani in Me shows that Grumani on Home; the group line on Home opens the group sheet', async () => {
    const api = fakeServer();
    api.state.born = true;
    api.state.revealSeen = true;
    api.state.promised = true;
    api.me.mockResolvedValue({ userId: 'u1', nickname: 'Mark', backupProvider: null, groups: [
      { id: 'g2', name: 'Other', state: 'building', role: 'creator', memberCount: 1, maxMembers: 12 },
      { id: 'g1', name: 'The Lads', state: 'born', role: 'creator', memberCount: 2, maxMembers: 12, mascotName: 'Gary' },
    ], notices: [], maxGroups: 10 });
    api.group.mockResolvedValue({ id: 'g1', name: 'The Lads', state: 'born', role: 'creator', memberCount: 2, maxMembers: 12, inviteCode: 'ABCDEFGH', inviteLink: 'https://grumani.app/i/ABCDEFGH', timezone: 'Europe/London', timezoneChanged: false, groupSize: 5, members: [{ userId: 'u1', nickname: 'Mark', initial: 'M', role: 'creator', state: 'active', isMe: true }] });
    // M4b: a born Grumani's Home is the room with Sam, the Today card and the jobs.
    const care = fakeCare(careView({ name: 'Gary' }));
    Object.assign(api, { care: care.care });
    await renderApp(api, { confirmed: true });
    expect(await screen.findByText('Other')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('tab-me'));
    await fireEvent.press(await screen.findByTestId('grumani-row-The Lads'));
    expect(await screen.findByTestId('home-care')).toBeTruthy();
    expect(screen.getByTestId('home-name')).toHaveTextContent('Gary');
    await fireEvent.press(screen.getByTestId('home-group-line'));
    expect(await screen.findByTestId('group-body')).toBeTruthy();
  });
});


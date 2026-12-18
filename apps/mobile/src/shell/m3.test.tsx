import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { CARD_IDS, cardOptions } from '@grumani/config';
import { fakeServer, renderApp } from './m3Fake';

describe('Flow 2: the creator builds first, then invites', () => {
  it('create, Who is he, pick parts, the group type card, name him, invite, the board, Finish early, the reveal', async () => {
    const api = fakeServer();
    const { shared, copied } = await renderApp(api);
    await fireEvent.press(await screen.findByTestId('start-new'));
    await fireEvent.changeText(screen.getByTestId('create-nickname'), 'Mark');
    await fireEvent.press(screen.getByTestId('create-next'));

    // 3 · Who is he?
    expect(await screen.findByTestId('build-who')).toBeTruthy();
    // Nothing gendered before the choice, and nothing preselected (owner, 17 Dec).
    expect(screen.getByText('Who is your Grumani?')).toBeTruthy();
    expect(screen.queryByText(/\b(he|his|him|she|her)\b/)).toBeNull();
    expect(screen.getByTestId('who-next').props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByTestId('who-f'));
    await fireEvent.press(screen.getByTestId('who-next'));
    await waitFor(() => expect(api.setBase).toHaveBeenCalledWith('g1', 'f'));

    // 4 · Pick your parts: 5 people, the creator takes up to 3.
    expect(await screen.findByTestId('build-parts')).toBeTruthy();
    expect(screen.getByText('You can add up to 3 parts. 0 chosen.')).toBeTruthy();
    expect(screen.getByTestId('parts-done').props.accessibilityState.disabled).toBe(true);
    for (const card of CARD_IDS) expect(screen.getByTestId(`part-${card}`)).toBeTruthy();

    // 5 · Options: "Pick her hair", only you see this, choose.
    for (const card of ['hair', 'face', 'shoes'] as const) {
      await fireEvent.press(screen.getByTestId(`part-${card}`));
      expect(await screen.findByTestId('build-option')).toBeTruthy();
      await fireEvent.press(screen.getByTestId('option-1'));
      await fireEvent.press(screen.getByTestId('option-choose'));
      await waitFor(() => expect(screen.queryByTestId('build-option')).toBeNull());
    }
    expect(api.pick).toHaveBeenCalledWith('g1', 'hair', cardOptions('hair', 'f')[1]);
    expect(screen.getByText('You can add up to 3 parts. 3 chosen.')).toBeTruthy();

    // 5b · once all of the creator's parts are chosen.
    expect(await screen.findByTestId('group-type-sheet')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('type-family'));
    await waitFor(() => expect(api.setGroupType).toHaveBeenCalledWith('g1', 'family', undefined));

    await fireEvent.press(screen.getByTestId('parts-done'));

    // 6 · Name her.
    expect(await screen.findByText('What should we call her?')).toBeTruthy();
    expect(screen.getByText("If nobody names her, she's Sam.")).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('name-input'), 'Gina');
    await fireEvent.press(screen.getByTestId('name-suggest'));

    // 7 · Invite your group.
    expect(await screen.findByTestId('build-invite')).toBeTruthy();
    expect(screen.getByText('Gina is being built. 8h 00m left.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('invite-share'));
    expect(shared).toEqual(['Help us build a human. The Lads has 8h 00m left. https://grumani.app/i/ABCDEFGH']);
    await fireEvent.press(screen.getByTestId('invite-copy'));
    expect(copied).toEqual(['https://grumani.app/i/ABCDEFGH']);
    await fireEvent.press(screen.getByTestId('invite-continue'));

    // 8 · Live board.
    expect(await screen.findByTestId('build-board')).toBeTruthy();
    expect(screen.getByText('Gina is being built')).toBeTruthy();
    expect(screen.getByText('3 of 12 parts picked')).toBeTruthy();
    expect(screen.getByText('✓ Hair')).toBeTruthy();
    expect(screen.getByText('Extra')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('board-finish'));
    expect(screen.getByText('Finish now? Unpicked parts are randomised.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('finish-confirm'));

    // 9 · The reveal, forward only.
    expect(await screen.findByTestId('reveal-1')).toBeTruthy();
    expect(screen.getByText('This is Gina. This is what you built together.')).toBeTruthy();
    // The Sam they built, then rock bottom; no "Nobody picked…" lines (owner, 18 Dec).
    expect(screen.queryByText(/Nobody picked/)).toBeNull();
    // A tap skips the animation to its end.
    await fireEvent.press(screen.getByTestId('reveal-1'));
    expect(await screen.findByTestId('reveal-2')).toBeTruthy();
    expect(screen.getByText("…but she's born at rock bottom.")).toBeTruthy();
    await fireEvent.press(screen.getByTestId('reveal-2'));
    expect(screen.getByText('Now can your group get Gina back on track?')).toBeTruthy();
    expect(screen.queryByTestId('page-back')).toBeNull();
    await fireEvent.press(screen.getByTestId('reveal-meet'));

    // 10 · The promise: no skip, no back.
    expect(await screen.findByTestId('promise')).toBeTruthy();
    expect(screen.getByText('Gina is a symbol of our friendship.')).toBeTruthy();
    expect(screen.getByText('I promise to take care of her to the best of my abilities.')).toBeTruthy();
    expect(screen.queryByTestId('page-back')).toBeNull();
    expect(screen.queryByText('Skip')).toBeNull();
    await waitFor(() => expect(api.revealSeen).toHaveBeenCalled());
  });
});

describe('the group type card on Done', () => {
  it('Done with fewer parts than allowed shows the card once; Skip goes straight on to naming', async () => {
    const api = fakeServer();
    api.state.base = 'm';
    api.picks.set('hair', { by: 'u1', option: 'Afro' });
    api.me.mockResolvedValue({ userId: 'u1', nickname: 'Mark', backupProvider: null, groups: [{ id: 'g1', name: 'The Lads', state: 'building', role: 'creator', memberCount: 1, maxMembers: 12 }], notices: [], maxGroups: 10 });
    await renderApp(api, { confirmed: true });
    await fireEvent.press(await screen.findByTestId('home-open-group'));
    await fireEvent.press(await screen.findByTestId('parts-done'));
    expect(await screen.findByTestId('group-type-sheet')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('type-skip'));
    expect(await screen.findByTestId('build-name')).toBeTruthy();
    expect(screen.queryByTestId('group-type-sheet')).toBeNull();
    expect(api.buildDone).toHaveBeenCalledTimes(1);
  });
});

describe('Flow 4: invited, in the app', () => {
  it('a grumani.app/i/ link opens the invite page; the nickname comes next', async () => {
    const api = fakeServer();
    const { openLink } = await renderApp(api, { confirmed: true });
    await screen.findByTestId('tab-home');
    await openLink('ABCDEFGH');
    expect(await screen.findByTestId('invited-open')).toBeTruthy();
    expect(screen.getByText('Sara invited you to build a Grumani')).toBeTruthy();
    expect(screen.getByText('4 of 12 parts picked · 7h 12m left')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('invited-build'));
    expect(await screen.findByText("What's your nickname?")).toBeTruthy();
  });

  it('every card already taken: "All parts are taken", then straight to naming (no base chosen yet: they)', async () => {
    const api = fakeServer({ allTakenBy: 'u2' });
    api.me.mockResolvedValue({ userId: 'u1', nickname: 'Jon', backupProvider: null, groups: [{ id: 'g1', name: 'The Lads', state: 'building', role: 'member', memberCount: 2, maxMembers: 12 }], notices: [], maxGroups: 10 });
    await renderApp(api, { confirmed: true });
    await fireEvent.press(await screen.findByTestId('home-open-group'));
    expect(await screen.findByTestId('build-all-taken')).toBeTruthy();
    expect(screen.getByText('All parts are taken')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('all-taken-name'));
    expect(await screen.findByText('What should we call them?')).toBeTruthy();
  });
});

describe('the promise ring', () => {
  it('letting go early empties it; holding about 2 seconds makes the promise', async () => {
    jest.useFakeTimers();
    try {
      const api = fakeServer();
      api.state.born = true;
      api.state.revealSeen = true;
      api.picks.set('hair', { by: 'u1', option: 'Afro' });
      api.me.mockResolvedValue({ userId: 'u1', nickname: 'Mark', backupProvider: null, groups: [{ id: 'g1', name: 'The Lads', state: 'born', role: 'creator', memberCount: 2, maxMembers: 12, mascotName: 'Sam', pendingReveal: true }], notices: [], maxGroups: 10 });
      await renderApp(api, { confirmed: true });
      await act(async () => {
        await jest.advanceTimersByTimeAsync(500);
      });
      // The born, unpromised group opens the promise before Home (01 section 3b.12) — here through the build entry.
      await act(async () => {
        await jest.advanceTimersByTimeAsync(500);
      });
      const hold = await screen.findByTestId('promise-hold');
      fireEvent(hold, 'pressIn');
      await act(async () => {
        await jest.advanceTimersByTimeAsync(800);
      });
      expect(screen.getByText('Keep holding')).toBeTruthy();
      fireEvent(hold, 'pressOut');
      expect(api.promise).not.toHaveBeenCalled();
      fireEvent(hold, 'pressIn');
      await act(async () => {
        await jest.advanceTimersByTimeAsync(2200);
      });
      expect(api.promise).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Promised.')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });
});

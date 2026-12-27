import { describe, expect, it } from 'vitest';
import { config } from '@grumani/config';
import { chatBanUntil, chatListOrder, chatPotPoints, chatTabDot, countsForPot, potPointsForNextMessage, recordNews, seenBy, sendProblem, wipeDue, wipesAt } from './chat';

describe('GRUMANI 9: messages in a group chat disappear 24 hours after they are sent', () => {
  it('a message sent at noon is wiped at noon the next day, not a second before', () => {
    expect(wipesAt('2026-12-27T12:00:00.000Z')).toBe('2026-12-28T12:00:00.000Z');
    expect(wipeDue('2026-12-27T12:00:00.000Z', '2026-12-28T11:59:59.999Z')).toBe(false);
    expect(wipeDue('2026-12-27T12:00:00.000Z', '2026-12-28T12:00:00.000Z')).toBe(true);
    expect(config.chat.wipeAfterHours).toBe(24);
  });
});

describe('GRUMANI 7: 1 pot point for every 3 messages people send, at most 30 a day per group', () => {
  it('text, GIFs and voice notes count; Sam\'s own lines and cards do not', () => {
    expect((['text', 'gif', 'voice', 'sam', 'card'] as const).map(countsForPot)).toEqual([true, true, true, false, false]);
  });
  it('1 point for every 3 messages', () => {
    expect([0, 1, 2, 3, 5, 6, 9].map(chatPotPoints)).toEqual([0, 0, 0, 1, 1, 2, 3]);
    expect([0, 1, 2, 3, 4, 5].map(potPointsForNextMessage)).toEqual([0, 0, 1, 0, 0, 1]);
  });
  it('at most 30 a day: the 90th message pays the last point, the 91st to the 1,000th pay nothing', () => {
    expect(chatPotPoints(90)).toBe(30);
    expect(chatPotPoints(1000)).toBe(30);
    expect(potPointsForNextMessage(89)).toBe(1);
    expect(potPointsForNextMessage(92)).toBe(0);
    let total = 0;
    for (let n = 0; n < 500; n++) total += potPointsForNextMessage(n);
    expect(total).toBe(30);
  });
});

describe('Doc 2 section 5: who can send what', () => {
  const ok = { kind: 'text' as const, members: 5, bannedUntil: null, now: '2026-12-27T12:00:00.000Z', text: 'hello' };
  it('a group of one has no input', () => {
    expect(sendProblem({ ...ok, members: 1 })).toBe('solo');
    expect(sendProblem(ok)).toBeNull();
  });
  it('three strikes: no sending until the date, then again', () => {
    expect(sendProblem({ ...ok, bannedUntil: '2026-12-28T00:00:00.000Z' })).toBe('muted');
    expect(sendProblem({ ...ok, bannedUntil: '2026-12-27T11:00:00.000Z' })).toBeNull();
  });
  it('an empty message is not sent; a voice note is at most 2 minutes', () => {
    expect(sendProblem({ ...ok, text: '   ' })).toBe('empty');
    expect(sendProblem({ ...ok, text: '\u200b \u200d\ufeff' })).toBe('empty');
    expect(sendProblem({ ...ok, text: '👨\u200d👩\u200d👧' })).toBeNull();
    expect(sendProblem({ ...ok, kind: 'voice', voiceSeconds: 120 })).toBeNull();
    expect(sendProblem({ ...ok, kind: 'voice', voiceSeconds: 121 })).toBe('voice_too_long');
    expect(sendProblem({ ...ok, kind: 'voice', voiceSeconds: 0 })).toBe('empty');
  });
  it('GIFs can be switched off for everyone; text carries on', () => {
    expect(sendProblem({ ...ok, kind: 'gif', gifsEnabled: false })).toBe('gifs_off');
    expect(sendProblem({ ...ok, kind: 'gif', gifsEnabled: true })).toBeNull();
    expect(sendProblem({ ...ok, gifsEnabled: false })).toBeNull();
  });
});

describe('GRUMANI 12: three violations in 30 days stop a person sending for 7 days', () => {
  it('two is not enough; the third starts 7 days; old ones fall away', () => {
    const now = '2026-12-27T12:00:00.000Z';
    expect(chatBanUntil(['2026-12-20T00:00:00.000Z', '2026-12-26T00:00:00.000Z'], now)).toBeNull();
    expect(chatBanUntil(['2026-12-01T00:00:00.000Z', '2026-12-20T00:00:00.000Z', '2026-12-26T00:00:00.000Z'], now)).toBe('2027-01-02T00:00:00.000Z');
    expect(chatBanUntil(['2026-11-01T00:00:00.000Z', '2026-12-20T00:00:00.000Z', '2026-12-26T00:00:00.000Z'], now)).toBeNull();
    expect(chatBanUntil(['2026-12-01T00:00:00.000Z', '2026-12-02T00:00:00.000Z', '2026-12-03T00:00:00.000Z'], now)).toBeNull();
  });
});

describe('report and block', () => {
  it('a reported message is gone for the reporter; a blocked person\'s messages are hidden for whoever blocked them', () => {
    const m = { senderId: 'tony', hidden: false };
    expect(seenBy(m, { reported: false, blocked: [] })).toBe(true);
    expect(seenBy(m, { reported: true, blocked: [] })).toBe(false);
    expect(seenBy(m, { reported: false, blocked: ['tony'] })).toBe(false);
    expect(seenBy({ ...m, hidden: true }, { reported: false, blocked: [] })).toBe(false);
  });
  it('Sam cannot be blocked away', () => {
    expect(seenBy({ senderId: null, hidden: false }, { reported: false, blocked: ['tony'] })).toBe(true);
  });
});

describe('the chat list and the Chat tab\'s dot', () => {
  const rows = [
    { groupId: 'quiet-new', unread: 0, voteWaiting: false, lastAt: '2026-12-27T12:00:00.000Z' },
    { groupId: 'unread-old', unread: 2, voteWaiting: false, lastAt: '2026-12-27T08:00:00.000Z' },
    { groupId: 'vote', unread: 0, voteWaiting: true, lastAt: '2026-12-27T09:00:00.000Z' },
  ];
  it('rows that need you come first, then by latest message', () => {
    expect(chatListOrder(rows).map((r) => r.groupId)).toEqual(['vote', 'unread-old', 'quiet-new']);
  });
  it('the dot is red while there are unread messages or a vote waits for you', () => {
    expect(chatTabDot(rows)).toBe(true);
    expect(chatTabDot([rows[0]!])).toBe(false);
    expect(chatTabDot([])).toBe(false);
  });
});

describe('GRUMANI 8: Sam tells the group when a record is broken', () => {
  it('someone else\'s record: he speaks to whoever lost it, and only they get a push', () => {
    expect(recordNews({ previousHolder: 'jon', newHolder: 'mark', notNamed: [] })).toEqual({ news: 'other', pushTo: 'jon' });
  });
  it('their own record, and the first record of a game: no push', () => {
    expect(recordNews({ previousHolder: 'mark', newHolder: 'mark', notNamed: [] })).toEqual({ news: 'own', pushTo: null });
    expect(recordNews({ previousHolder: null, newHolder: 'mark', notNamed: [] })).toEqual({ news: 'first', pushTo: null });
  });
  it('he never writes about someone who has blocked, left or is away', () => {
    expect(recordNews({ previousHolder: 'jon', newHolder: 'mark', notNamed: ['jon'] })).toEqual({ news: 'first', pushTo: null });
  });
});

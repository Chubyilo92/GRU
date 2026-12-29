import { describe, expect, it } from 'vitest';
import { config } from '@grumani/config';
import { awayReminderDue, chatPushTo, isGroupPing, mayPingGroup, nudgeProblem, quietNow, slotDue, slotHour, slotPush, type GrumaniNow } from './notifications';

const g = (over: Partial<GrumaniNow> = {}): GrumaniNow => ({ groupId: 'lads', name: 'Sam', day: 6, myOpenJobs: ['shower'], openJobs: [{ job: 'shower', who: 'You' }], votesFinal: false, groupPingsToday: 0, away: false, ...over });

describe('GRUMANI 9 and 16.9: morning at 8am in your own time, your reminder at 6pm, the rescue ping at 9pm', () => {
  it('the three hours', () => {
    expect([slotHour('morning'), slotHour('reminder'), slotHour('rescue')]).toEqual([8, 18, 21]);
  });
  it('each slot is sent once a day, in its own hour only: "Morning." never arrives in the afternoon', () => {
    expect([7, 8, 9, 12, 18].map((h) => slotDue('morning', h, false))).toEqual([false, true, false, false, false]);
    expect([17, 18, 19, 21].map((h) => slotDue('reminder', h, false))).toEqual([false, true, false, false]);
    expect([20, 21, 22].map((h) => slotDue('rescue', h, false))).toEqual([false, true, false]);
    expect(slotDue('morning', 8, true)).toBe(false);
  });
});

describe('GRUMANI 9: at most 2 group pings a day', () => {
  it('the morning push and the 9pm rescue are group pings; the 6pm reminder is personal', () => {
    expect((['morning', 'reminder', 'rescue'] as const).map(isGroupPing)).toEqual([true, false, true]);
    expect(config.notifications.maxGroupPingsPerDay).toBe(2);
  });
  it('a third group ping is never sent', () => {
    expect([0, 1, 2, 3].map(mayPingGroup)).toEqual([true, true, false, false]);
    expect(slotPush('rescue', [g({ groupPingsToday: 2 })])).toBeNull();
    expect(slotPush('rescue', [g({ groupPingsToday: 1 })])?.pings).toEqual(['lads']);
  });
  it('the personal 6pm reminder does not use up a group ping', () => {
    expect(slotPush('reminder', [g({ groupPingsToday: 2 })])?.pings).toEqual([]);
  });
});

describe('GRUMANI 9: one combined push per slot, never one per group', () => {
  const mine = [g(), g({ groupId: 'family', name: 'Gina', myOpenJobs: [], openJobs: [{ job: 'tidy', who: 'Sara' }] }), g({ groupId: 'done', name: 'Rex', myOpenJobs: [], openJobs: [] })];
  it('morning: one push listing every Grumani', () => {
    expect(slotPush('morning', mine)?.groups.map((x) => x.name)).toEqual(['Sam', 'Gina', 'Rex']);
  });
  it('6pm: only the Grumanis where your own job is not done; none left, no push', () => {
    expect(slotPush('reminder', mine)?.groups.map((x) => x.name)).toEqual(['Sam']);
    expect(slotPush('reminder', [mine[1]!, mine[2]!])).toBeNull();
  });
  it('9pm: only the Grumanis with jobs left; none left, no push', () => {
    expect(slotPush('rescue', mine)?.groups.map((x) => x.name)).toEqual(['Sam', 'Gina']);
    expect(slotPush('rescue', [mine[2]!])).toBeNull();
  });
  it('a group you are away in is left out (away reminders cover it)', () => {
    expect(slotPush('morning', [g({ away: true })])).toBeNull();
  });
});

describe('GRUMANI 12: nothing between 9pm and 7am except the single 9pm rescue ping', () => {
  it('quiet from 9pm to 7am for game pushes', () => {
    expect([6, 7, 12, 20, 21, 23, 0, 3].map((h) => quietNow(h, 'other'))).toEqual([true, false, false, false, true, true, true, true]);
  });
  it('the rescue ping goes at 9pm and at no other night hour', () => {
    expect(quietNow(21, 'rescue')).toBe(false);
    expect(quietNow(22, 'rescue')).toBe(true);
  });
});

describe('GRUMANI 16.10: away reminders every 3 to 4 days, stop after 4, start again when the app is opened', () => {
  it('day 3, 7, 10 and 14, then no more', () => {
    const sentOn: number[] = [];
    let sent = 0;
    for (let day = 0; day <= 60; day++) {
      if (awayReminderDue(day, sent)) {
        sentOn.push(day);
        sent++;
      }
    }
    expect(sentOn).toEqual([3, 7, 10, 14]);
    expect(config.notifications.awayReminderMax).toBe(4);
  });
  it('opening the app starts the count again', () => {
    expect(awayReminderDue(2, 0)).toBe(false);
    expect(awayReminderDue(3, 0)).toBe(true);
  });
});

describe('GRUMANI 16.7: a nudge, one per person per day, 7am to 9pm', () => {
  const ok = { fromId: 'me', toId: 'jon', myJobsDone: true, theirJobDone: false, nudgesToThemToday: 0, groupHour: 12 };
  it('only once your own job is done, to someone whose job is not', () => {
    expect(nudgeProblem(ok)).toBeNull();
    expect(nudgeProblem({ ...ok, myJobsDone: false })).toBe('own_job_not_done');
    expect(nudgeProblem({ ...ok, theirJobDone: true })).toBe('their_job_done');
    expect(nudgeProblem({ ...ok, toId: 'me' })).toBe('yourself');
  });
  it('one per person per day', () => {
    expect(nudgeProblem({ ...ok, nudgesToThemToday: 1 })).toBe('already_nudged');
  });
  it('7am to 9pm', () => {
    expect([6, 7, 20, 21].map((h) => nudgeProblem({ ...ok, groupHour: h }))).toEqual(['too_early_or_late', null, null, 'too_early_or_late']);
  });
});

describe('GRUMANI 16.8: chat pushes work like WhatsApp, with mute per group', () => {
  it('everyone but the sender, except those who muted the group or blocked the sender', () => {
    const members = [
      { userId: 'mark', muted: false, blocked: [] },
      { userId: 'jon', muted: false, blocked: [] },
      { userId: 'sara', muted: true, blocked: [] },
      { userId: 'tony', muted: false, blocked: ['mark'] },
    ];
    expect(chatPushTo('mark', members)).toEqual(['jon']);
  });
});

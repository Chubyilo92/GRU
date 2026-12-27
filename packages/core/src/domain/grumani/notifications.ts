import { config } from '@grumani/config';

/**
 * Game pushes (M6a). GRUMANI.md sections 9 and 16 (7 to 10); Doc 2 section 10. Pure functions; the server runs the
 * same code and writes every push it sends to the notification log, which is what proves the cap.
 *
 *   One morning push with Sam's state (8am in each member's own time); one personal reminder at 6pm if your job
 *   is not done; one 9pm "rescue Sam" ping to everyone if jobs are left. At most 2 group pings a day. People in
 *   several groups get one combined push per slot that lists the Grumanis that need them. Nothing between 9pm and
 *   7am except the single 9pm rescue ping. Away reminders every 3 to 4 days, at most 4, starting again when the
 *   person opens the app. A nudge: one per person per day, 7am to 9pm.
 *   Chat messages are not game pushes: they push at any hour unless the person muted that group.
 */

export type Slot = 'morning' | 'reminder' | 'rescue';

/** The hour each slot goes out, on the clock that slot follows (the person's own for all three). */
export function slotHour(slot: Slot): number {
  const n = config.notifications;
  return slot === 'morning' ? n.morningPushHour : slot === 'reminder' ? n.reminderHour : n.rescuePingHour;
}

/** The morning push and the 9pm rescue go to everyone in a group: they are the group pings. The 6pm one is personal. */
export function isGroupPing(slot: Slot): boolean {
  return slot !== 'reminder';
}

/** A group may be pinged while fewer than 2 group pings went to it today. */
export function mayPingGroup(groupPingsToday: number): boolean {
  return groupPingsToday < config.notifications.maxGroupPingsPerDay;
}

/** Game pushes keep the night quiet: nothing from 9pm to 7am, except the 9pm rescue ping itself. */
export function quietNow(localHour: number, slot: Slot | 'other'): boolean {
  const { quietFromHour, quietToHour, rescuePingHour } = config.notifications;
  if (slot === 'rescue' && localHour === rescuePingHour) return false;
  return localHour >= quietFromHour || localHour < quietToHour;
}

/** One of a person's Grumanis, as a slot sees it. */
export interface GrumaniNow {
  groupId: string;
  /** Sam's own name in this group. */
  name: string;
  day: number;
  /** This person's own jobs still to do today (their names, e.g. "shower"). */
  myOpenJobs: readonly string[];
  /** Every job still open in the group, with who has it. */
  openJobs: readonly { job: string; who: string }[];
  /** A vote closed since the last morning push: "Final votes are in" rides in the morning push. */
  votesFinal: boolean;
  /** Group pings already sent to this group today. */
  groupPingsToday: number;
  /** The person is marked away in this group (they get away reminders, not these). */
  away: boolean;
}

/** One push: the slot and the Grumanis it lists, in the order given. Null means nothing is sent. */
export interface SlotPush {
  slot: Slot;
  groups: GrumaniNow[];
  /** The groups this push counts as a group ping for (written to the log). */
  pings: string[];
}

/**
 * The one combined push a person gets in a slot, or null. Morning: every Grumani they look after. 6pm: those where
 * their own job is not done. 9pm: those with jobs left. A group that already had its 2 group pings is left out of
 * the morning and rescue pushes.
 */
export function slotPush(slot: Slot, grumanis: readonly GrumaniNow[]): SlotPush | null {
  const here = grumanis.filter((g) => !g.away);
  const wanted = slot === 'morning' ? here : slot === 'reminder' ? here.filter((g) => g.myOpenJobs.length > 0) : here.filter((g) => g.openJobs.length > 0);
  const groups = isGroupPing(slot) ? wanted.filter((g) => mayPingGroup(g.groupPingsToday)) : wanted;
  if (groups.length === 0) return null;
  return { slot, groups, pings: isGroupPing(slot) ? groups.map((g) => g.groupId) : [] };
}

/** A slot is sent to a person once a day: due from its hour until the next slot, never twice. */
export function slotDue(slot: Slot, localHour: number, alreadySentToday: boolean): boolean {
  if (alreadySentToday) return false;
  const order: Slot[] = ['morning', 'reminder', 'rescue'];
  const next = order[order.indexOf(slot) + 1];
  const until = next ? slotHour(next) : slotHour('rescue') + 1;
  return localHour >= slotHour(slot) && localHour < until;
}

/**
 * Away reminders: on day 3, 7, 10 and 14 without opening the app (every 3 to 4 days), then no more. `sent` is how
 * many went out since the person last opened the app; opening it starts the count again.
 */
export function awayReminderDue(daysSinceOpened: number, sent: number): boolean {
  const days = config.notifications.awayReminderDays;
  if (sent >= config.notifications.awayReminderMax || sent >= days.length) return false;
  return daysSinceOpened >= days[sent]!;
}

export type NudgeProblem = 'too_early_or_late' | 'already_nudged' | 'own_job_not_done' | 'their_job_done' | 'yourself';

/** A nudge: only once your own job is done, to someone whose job is not, one per person per day, 7am to 9pm. */
export function nudgeProblem(n: { fromId: string; toId: string; myJobsDone: boolean; theirJobDone: boolean; nudgesToThemToday: number; groupHour: number }): NudgeProblem | null {
  if (n.fromId === n.toId) return 'yourself';
  if (!n.myJobsDone) return 'own_job_not_done';
  if (n.theirJobDone) return 'their_job_done';
  if (n.groupHour < config.notifications.nudgeFromHour || n.groupHour >= config.notifications.nudgeToHour) return 'too_early_or_late';
  if (n.nudgesToThemToday >= config.notifications.nudgesPerPersonPerDay) return 'already_nudged';
  return null;
}

/** A chat message pushes at any hour, to everyone but the sender, unless they muted the group or blocked the sender. */
export function chatPushTo(senderId: string, members: readonly { userId: string; muted: boolean; blocked: readonly string[] }[]): string[] {
  return members.filter((m) => m.userId !== senderId && !m.muted && !m.blocked.includes(senderId)).map((m) => m.userId);
}

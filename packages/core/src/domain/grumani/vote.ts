import { config } from '@grumani/config';
import { shuffled } from './games';

/**
 * The group vote "Who is most likely to..." (M4b). GRUMANI.md section 4 "The group vote" and section 16; Doc 2
 * section 5. Pure functions; the server runs the same code.
 *
 *   Every 3 days, each group with 4 or more active members gets one question, in a different order for each group;
 *   a question does not repeat in a group until the bank has run out (then it starts again from the beginning).
 *   A group with a type draws from its own list first, then from the main bank.
 *   Results are hidden until you vote. Votes are anonymous: only the counts are ever shown. Away members cannot be
 *   voted for. Every vote closes after 8 hours at most. Voting earns 5 points and never moves the Grumani.
 */

/** A vote day: every 3rd day after the birth day (day 3, 6, 9, ...), never the birth day itself. */
export function isVoteDay(dayNumber: number): boolean {
  const every = config.votes.whoIsMostLikelyEveryDays;
  return dayNumber > 0 && dayNumber % every === 0;
}

/** Only groups with 4 or more active members get a vote (Doc 2 section 13: no vote for groups of 2 or 3). */
export function groupGetsVote(activeMembers: number): boolean {
  return activeMembers >= config.votes.whoIsMostLikelyMinActiveMembers;
}

/** A small seeded random number source, so a group's order is the same every time it is worked out. */
export function seeded(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The group's own order: its type's list first (if it has one), then the main bank; each shuffled for this group. */
export function questionOrder(groupId: string, typeList: readonly string[], mainBank: readonly string[]): string[] {
  const rand = seeded(`vote:${groupId}`);
  const own = shuffled(typeList, rand);
  const main = shuffled(mainBank.filter((q) => !typeList.includes(q)), rand);
  return [...own, ...main];
}

/** The question at the group's place in its order; when the bank has run out it starts again from the beginning. */
export function questionAt(order: readonly string[], cursor: number): string {
  if (order.length === 0) throw new Error('The question bank is empty');
  return order[((cursor % order.length) + order.length) % order.length]!;
}

/** When a vote opens and closes: it opens with the day's jobs (7am) and closes 8 hours later, never after the day ends. */
export function voteWindow(jobsFrom: string, closesAt: string): { opensAt: string; closesAt: string } {
  const open = new Date(jobsFrom).getTime();
  const close = Math.min(open + config.votes.closeAfterHours * 3_600_000, new Date(closesAt).getTime());
  return { opensAt: new Date(open).toISOString(), closesAt: new Date(close).toISOString() };
}

export interface Ballot {
  voter: string;
  choice: string;
}

/** Who may cast a ballot and who may be voted for: members in the group; away members cannot be voted for. */
export function ballotProblem(v: { voter: string; choice: string; voters: readonly string[]; candidates: readonly string[]; ballots: readonly Ballot[]; open: boolean }): 'closed' | 'not_in_group' | 'not_a_candidate' | 'already_voted' | null {
  if (!v.open) return 'closed';
  if (!v.voters.includes(v.voter)) return 'not_in_group';
  if (!v.candidates.includes(v.choice)) return 'not_a_candidate';
  if (v.ballots.some((b) => b.voter === v.voter)) return 'already_voted';
  return null;
}

/** The live tally ("Mark 4, Jon 4, Luke 2"): counts only, most first, then in the order the names were listed. */
export function tally(ballots: readonly Ballot[], candidates: readonly string[]): { candidate: string; votes: number }[] {
  const counts = candidates.map((c, i) => ({ candidate: c, votes: ballots.filter((b) => b.choice === c).length, i }));
  return counts.sort((x, y) => y.votes - x.votes || x.i - y.i).map(({ candidate, votes }) => ({ candidate, votes }));
}

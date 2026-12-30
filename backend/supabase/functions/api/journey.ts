import { config } from '../_shared/config.ts';
import type { Journey } from '../_shared/api.ts';
import { BADGES, badgesEarned, fliesGone, weekMark, type Badge } from '../_shared/journeyTab.ts';
import type { DayOutcome } from '../_shared/care.ts';
import { getCare } from './care.ts';
import type { ServerDeps } from './ports.ts';

/**
 * The Journey tab (M6c; 02 section 6): one read call per Grumani. Everything about today (who he is, how to draw him,
 * his day, the streaks) comes from the care view, so the two can never disagree; this file adds only what the Journey
 * alone shows: the last closed days, the before and after numbers and the badges.
 *
 * Badges (owner module: Journey, table public.badges) are settled here, from facts that only ever grow, and written
 * once: a badge is never taken away, whatever happens to him afterwards (GRUMANI 3).
 */
export async function getJourney(deps: ServerDeps, userId: string, groupId: string, now: Date): Promise<Journey> {
  // Brings the day up to date first (closes what is due) and refuses anyone who is not in the group.
  const care = await getCare(deps, userId, groupId, now);
  const db = deps.db;

  const closed = await db.query<{ day: string; outcome: DayOutcome; sam_day_after: number }>(
    `select day::text as day, outcome, sam_day_after from public.days where group_id = $1 and state = 'closed' and outcome is not null order by day desc limit $2`,
    [groupId, config.journeyTab.weekDays],
  );
  const facts = (
    await db.query<{ full_days: number | string; best_group_streak: number; best_day: number; jobs_done: number | string; my_perfect: number | string }>(
      `select (select count(*) from public.days d where d.group_id = g.id and d.outcome = 'full') as full_days,
              g.best_group_streak, g.best_day,
              (select count(*) from public.jobs j where j.group_id = g.id and j.kind <> 'caress' and j.state in ('done', 'rescued')) as jobs_done,
              (select count(*) from public.jobs j where j.group_id = g.id and j.kind <> 'caress' and j.done_by = $2 and j.perfect) as my_perfect
       from public.groups g where g.id = $1`,
      [groupId, userId],
    )
  )[0]!;

  const due = badgesEarned({ fullDays: Number(facts.full_days), bestGroupStreak: facts.best_group_streak, bestDay: facts.best_day, myPerfectScores: Number(facts.my_perfect) });
  const kept = await db.query<{ badge: Badge }>(`select badge from public.badges where group_id = $1 and (user_id is null or user_id = $2)`, [groupId, userId]);
  const have = new Set(kept.map((k) => k.badge));
  for (const badge of due) {
    if (have.has(badge)) continue;
    const own = badge === 'perfect_scores';
    await db.query(`insert into public.badges (group_id, user_id, badge, earned_at) values ($1, $2, $3, $4) on conflict do nothing`, [groupId, own ? userId : null, badge, now.toISOString()]);
    have.add(badge);
  }

  return {
    groupId: care.groupId,
    groupName: care.groupName,
    name: care.name,
    base: care.base,
    look: care.look,
    outfit: care.outfit,
    sam: { day: care.sam.day, bestDay: care.sam.bestDay, goalWarning: care.sam.goalWarning, daysToNormal: care.sam.daysToNormal, tomorrow: care.sam.tomorrow },
    jobsTotal: care.jobsTotal,
    groupStreak: care.sam.groupStreak,
    myStreak: care.me.streak,
    week: closed.reverse().map((d) => ({ day: d.day, mark: weekMark(d.outcome), samDay: d.sam_day_after })),
    totals: { days: care.day.number, jobsDone: Number(facts.jobs_done), fliesGone: fliesGone(care.sam.day) },
    badges: BADGES.map((badge) => ({ badge, earned: have.has(badge) })),
  };
}

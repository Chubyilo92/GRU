import { forwardRef, type ComponentRef } from 'react';
import { Text, View } from 'react-native';
import { fill, messages } from '@grumani/config';
import { pronouns } from '@grumani/core';
import type { Journey } from '@grumani/api';
import type { SamState } from '@grumani/avatar';
import { SamCanvas } from '@grumani/avatar/skia';
import { LogoOnBlack, colour, font, radius, space } from '@grumani/ui';
import { LineIcon, type IconName } from '../../shared/icons';
import { dressed } from '../../shared/scene';

/**
 * The Journey's parts the owner picked from pictures on 29 Dec (option A of each): this week, streak and badges,
 * coming next, the warning at the goal, and the share card. Same look as the drawn parts: white cards, black, lime
 * only as a small accent, thin line icons.
 */
const t = messages.journey;

export function samOn(j: Journey, day: number, id: string): SamState {
  return { ...dressed(j.base, j.look, j.outfit), day, id, mood: undefined };
}

function Title({ children }: { children: string }) {
  return <Text style={{ fontFamily: font.display, fontSize: 24, color: colour.black, paddingHorizontal: space.xl }}>{children}</Text>;
}

/** The weekday's first letter of a day key (YYYY-MM-DD). */
const weekdayOf = (day: string): string => t.weekdays[new Date(`${day}T12:00:00Z`).getUTCDay()] ?? '';

// ---------------------------------------------------------------------------------------------------------------
// This week: the last 7 closed days as circles, then tomorrow's step
// ---------------------------------------------------------------------------------------------------------------
export function ThisWeek({ journey }: { journey: Journey }) {
  const { week, sam } = journey;
  const size = 38;
  return (
    <View testID="journey-week" style={{ paddingTop: space.xl }}>
      <Title>{t.thisWeek}</Title>
      {week.length > 0 ? (
        <View style={{ backgroundColor: colour.white, borderRadius: 22, marginTop: 14, marginHorizontal: space.lg, padding: 14 }}>
          <View style={{ flexDirection: 'row', justifyContent: week.length === 7 ? 'space-between' : 'flex-start', gap: week.length === 7 ? 0 : 10 }}>
            {week.map((d) => (
              <View key={d.day} testID={`journey-week-${d.mark}`} accessibilityLabel={d.mark === 'asleep' ? undefined : t[d.mark === 'so_close' ? 'soClose' : d.mark]} style={{ alignItems: 'center', gap: 6 }}>
                <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: d.mark === 'full' ? colour.black : d.mark === 'so_close' ? colour.white : colour.grey.chip, borderWidth: d.mark === 'so_close' ? 2 : 0, borderColor: colour.black }}>
                  {d.mark === 'full' ? <LineIcon name="check" size={20} tint={colour.white} weight={2.4} /> : d.mark === 'so_close' ? <LineIcon name="soClose" size={20} weight={2.2} /> : d.mark === 'slipped' ? <LineIcon name="slipped" size={19} tint={colour.grey.text2} weight={2.2} /> : null}
                </View>
                <Text style={{ fontFamily: font.bold, fontSize: 12, color: colour.grey.text2 }}>{weekdayOf(d.day)}</Text>
              </View>
            ))}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 14, marginTop: 12 }}>
            {(
              [
                ['check', t.full, colour.black],
                ['soClose', t.soClose, colour.black],
                ['slipped', t.slipped, colour.grey.text2],
              ] as [IconName, string, string][]
            ).map(([icon, word, tint]) => (
              <View key={word} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <LineIcon name={icon} size={13} tint={tint} weight={2.5} />
                <Text style={{ fontFamily: font.semibold, fontSize: 12, color: colour.grey.text2 }}>{word}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}
      {sam.tomorrow ? (
        <View testID="journey-tomorrow" style={{ marginTop: space.md, marginHorizontal: space.lg, borderRadius: 22, backgroundColor: colour.white, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14, height: 128, overflow: 'hidden' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: font.bold, fontSize: 11, letterSpacing: 0.8, color: colour.grey.text2 }}>{fill(t.tomorrowIf, { total: journey.jobsTotal }).toUpperCase()}</Text>
            <Text testID="journey-tomorrow-change" style={{ fontFamily: font.bold, fontSize: 18, lineHeight: 23, color: colour.black, marginTop: 4 }}>
              {sam.tomorrow}
            </Text>
          </View>
          <View style={{ width: 100, height: 128, alignItems: 'center', opacity: 0.45 }}>
            <View style={{ marginTop: -4 }}>
              <SamCanvas state={samOn(journey, Math.min(sam.day + 1, 30), 'jTomorrow')} height={230} />
            </View>
          </View>
          <View style={{ position: 'absolute', right: 10, bottom: 10, width: 28, height: 28, borderRadius: 14, backgroundColor: colour.black, alignItems: 'center', justifyContent: 'center' }}>
            <LineIcon name="lock" size={15} tint={colour.white} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Streak and badges
// ---------------------------------------------------------------------------------------------------------------
const BADGE_ICONS: Record<Journey['badges'][number]['badge'], IconName> = { first_full_day: 'sun', seven_day_streak: 'flame', back_to_normal: 'heart', goal_reached: 'flag', perfect_scores: 'star' };

function StreakTile({ label, value, testID }: { label: string; value: number; testID: string }) {
  return (
    <View style={{ flex: 1, borderRadius: 20, overflow: 'hidden', backgroundColor: colour.white, borderWidth: 2, borderColor: colour.black }}>
      <View style={{ backgroundColor: colour.black, paddingVertical: 6 }}>
        <Text style={{ fontFamily: font.bold, fontSize: 11, letterSpacing: 1, color: colour.white, textAlign: 'center' }}>{label.toUpperCase()}</Text>
      </View>
      <Text testID={testID} style={{ fontFamily: font.display, fontSize: 26, color: colour.black, textAlign: 'center', paddingVertical: 12 }}>
        {value}
      </Text>
    </View>
  );
}

export function StreakAndBadges({ journey }: { journey: Journey }) {
  return (
    <View testID="journey-badges" style={{ paddingTop: space.xl }}>
      <Title>{t.streakAndBadges}</Title>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, marginHorizontal: space.lg }}>
        <StreakTile testID="journey-group-streak" label={t.groupStreak} value={journey.groupStreak} />
        <StreakTile testID="journey-my-streak" label={t.yourStreak} value={journey.myStreak} />
      </View>
      <View style={{ backgroundColor: colour.white, borderRadius: 22, marginTop: space.md, marginHorizontal: space.lg, paddingVertical: 16, paddingHorizontal: 8, flexDirection: 'row', justifyContent: 'space-between' }}>
        {journey.badges.map((b) => (
          <View key={b.badge} testID={`journey-badge-${b.badge}`} accessibilityState={{ selected: b.earned }} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
            <View style={{ width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: b.earned ? colour.black : colour.white, borderWidth: b.earned ? 0 : 2, borderStyle: 'dashed', borderColor: colour.grey.border }}>
              <LineIcon name={BADGE_ICONS[b.badge]} size={26} tint={b.earned ? colour.lime : colour.grey.border} />
            </View>
            <Text style={{ fontFamily: font.bold, fontSize: 11, lineHeight: 13, textAlign: 'center', color: b.earned ? colour.black : colour.grey.text3 }}>{t.badges[b.badge]}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Coming next: four locked tiles, nothing behind them
// ---------------------------------------------------------------------------------------------------------------
const NEXT_ICONS: IconName[] = ['shirt', 'house', 'briefcase', 'paw'];

export function ComingNext({ journey }: { journey: Journey }) {
  const names = t.next.map((n, i) => (i === 1 ? (journey.base === 'f' ? t.nextHer : journey.base === 'm' ? n : t.nextTheir) : n));
  return (
    <View testID="journey-next" style={{ paddingTop: space.xl }}>
      <Title>{t.comingNext}</Title>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14, marginHorizontal: space.lg }}>
        {names.map((name, i) => (
          <View key={name} testID={`journey-next-${i}`} style={{ flexBasis: '47%', flexGrow: 1, backgroundColor: colour.white, borderRadius: 20, paddingTop: 16, paddingBottom: 14, alignItems: 'center' }}>
            <View style={{ position: 'absolute', right: 10, top: 10 }}>
              <LineIcon name="lock" size={15} tint={colour.grey.border} />
            </View>
            <LineIcon name={NEXT_ICONS[i]!} size={34} tint={colour.grey.border} weight={1.7} />
            <Text style={{ fontFamily: font.bold, fontSize: 15, color: colour.grey.text2, marginTop: 8 }}>{name}</Text>
            <Text style={{ fontFamily: font.semibold, fontSize: 12, color: colour.grey.text3, marginTop: 2 }}>{t.comingSoon}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// At the goal, after one bad day
// ---------------------------------------------------------------------------------------------------------------
export function GoalWarning({ journey }: { journey: Journey }) {
  const p = pronouns(journey.base);
  return (
    <View testID="journey-warning" style={{ marginTop: space.md, marginHorizontal: space.lg, backgroundColor: colour.white, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <LineIcon name="warning" size={22} tint={colour.red} weight={2} />
      <Text style={{ flex: 1, fontFamily: font.bold, fontSize: 15, color: colour.black }}>{p.he === 'they' ? t.oneMoreBadDayThey : fill(t.oneMoreBadDay, { he: p.he })}</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The share card: black, the mark inside the picture, Day 0 next to today, the three numbers
// ---------------------------------------------------------------------------------------------------------------
export const SHARE_CARD = { width: 360, picture: 300 } as const;

export const ShareCard = forwardRef<ComponentRef<typeof View>, { journey: Journey }>(function ShareCard({ journey }, ref) {
  const { totals, sam } = journey;
  const cardW = (SHARE_CARD.width - 28 - 8) / 2;
  const flies = totals.fliesGone === 0 ? '0' : `-${totals.fliesGone}`;
  return (
    <View ref={ref} collapsable={false} testID="journey-share-card" style={{ width: SHARE_CARD.width, backgroundColor: colour.black, borderRadius: 28, paddingHorizontal: 14, paddingTop: 16, paddingBottom: 16 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <LogoOnBlack size={22} />
        <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.bold, fontSize: 14, color: colour.white, marginLeft: space.md }}>
          {journey.groupName}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[0, sam.day].map((day, i) => (
          <View key={i} style={{ width: cardW, height: SHARE_CARD.picture, borderRadius: radius.lg, backgroundColor: i === 1 ? colour.limeTint : colour.grey.chip, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' }}>
            <View style={{ position: 'absolute', left: 10, top: 10, zIndex: 2, backgroundColor: i === 1 ? colour.black : colour.white, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 }}>
              <Text style={{ fontFamily: font.bold, fontSize: 13, color: i === 1 ? colour.white : colour.black }}>{fill(t.dayTag, { day })}</Text>
            </View>
            <SamCanvas state={samOn(journey, day, `jShare${i}`)} height={SHARE_CARD.picture} />
          </View>
        ))}
      </View>
      <Text style={{ fontFamily: font.display, fontSize: 20, color: colour.white, textAlign: 'center', marginTop: 14 }}>
        {fill(totals.days === 1 ? t.shareNumbersOne : t.shareNumbers, { days: totals.days, jobs: totals.jobsDone.toLocaleString('en-GB'), flies })}
      </Text>
    </View>
  );
});

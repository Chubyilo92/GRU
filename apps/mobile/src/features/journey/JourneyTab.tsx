import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Canvas, Path } from '@shopify/react-native-skia';
import { config, fill, messages } from '@grumani/config';
import { pronouns, stepOpens } from '@grumani/core';
import type { GroupSummary, Journey } from '@grumani/api';
import type { SamState } from '@grumani/avatar';
import { SamCanvas } from '@grumani/avatar/skia';
import { Button, LogoOnBlack, Sheet, colour, font, radius, space } from '@grumani/ui';
import { useCare } from '../../shared/care';
import { LineIcon } from '../../shared/icons';
import { useNavigation } from '../../shared/navigation';
import { useAppServices } from '../../shared/services';
import { usePhoneBack } from '../../shared/phoneBack';
import { WalletPill } from '../../shared/rewardFx';
import { SwitcherPill, SwitcherSheet } from '../../shared/switcher';
import { PATH_FRAME, TOUCH_REACH, nearestStep, pathLine, pathPoints } from './path';
import { GoalWarning, SHARE_CARD, ShareCard, StreakAndBadges, ThisWeek, samOn } from './Parts';
import { useJourney } from './useJourney';

/**
 * The Journey tab (02 section 6; Grumani-journey.png phones 1 and 2), M6c: one scrolling tab per Grumani. The path
 * from day 0 to the goal, then before and after. It reads one server call (useJourney) and draws Sam through the
 * shared drawing; it knows no other feature.
 */
const t = messages.journey;
const GOAL = config.journey.goalDay;
const NORMAL = config.journey.recoveryDays;
const SHOP = config.shop.opensOnDay;

/** His head, cut from his own drawing (the same cut as the switcher's face). */
function FaceOn({ state, size }: { state: SamState; size: number }) {
  const h = size * 3.4;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: colour.limeTint }}>
      <View style={{ position: 'absolute', left: (size - (h * 420) / 640) / 2, top: -h * 0.1 }}>
        <SamCanvas state={state} height={h} />
      </View>
    </View>
  );
}

export function JourneyBeforeBirth({ name }: { name: string }) {
  return (
    <View testID="journey-before-birth" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, backgroundColor: colour.grey.bg }}>
      <Text style={{ fontFamily: font.display, fontSize: 24, color: colour.black, textAlign: 'center' }}>{fill(messages.shop.opensWhenBorn, { name })}</Text>
    </View>
  );
}

export function JourneyTab({ group }: { group: GroupSummary }) {
  const nav = useNavigation();
  const { journey, failed, refresh } = useJourney(group.id);
  const care = useCare(group.id);
  const { width } = useWindowDimensions();
  const [switcher, setSwitcher] = useState(false);
  const [step, setStep] = useState<number | null>(null);
  // Android's back button closes an opened day, as its × does (02 section 8b).
  usePhoneBack(step !== null, () => setStep(null));
  const { device } = useAppServices();
  const card = useRef<ComponentRef<typeof View>>(null);
  const sharing = useRef(false);
  // One press, one share sheet: a second press while it opens does nothing.
  const share = async () => {
    if (sharing.current) return;
    sharing.current = true;
    try {
      await device.shareView?.(card);
    } finally {
      sharing.current = false;
    }
  };

  if (!journey) return <JourneySkeleton failed={failed} onRetry={() => void refresh()} />;
  return (
    <View testID="journey-tab" style={{ flex: 1, backgroundColor: colour.grey.bg }}>
      {failed ? (
        <View testID="journey-offline" style={{ backgroundColor: colour.grey.chip, paddingVertical: 4, alignItems: 'center' }}>
          <Text style={{ fontFamily: font.semibold, fontSize: 12, color: colour.grey.text2 }}>{config.resilience.offlineBar}</Text>
        </View>
      ) : null}
      <ScrollView testID="journey-scroll" contentContainerStyle={{ paddingTop: space.sm, paddingBottom: space.xxl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg }}>
          {care.view ? <SwitcherPill view={care.view} onPress={() => setSwitcher(true)} /> : <View style={{ height: 36 }} />}
          {care.view ? (
            <Pressable testID="journey-wallet-button" accessibilityRole="button" accessibilityLabel={messages.wallet.title} onPress={() => nav.open({ name: 'wallet', groupId: journey.groupId })}>
              <WalletPill testID="journey-wallet" points={care.view.wallet.points} />
            </Pressable>
          ) : null}
        </View>
        <Header journey={journey} />
        {journey.sam.day >= GOAL && journey.sam.goalWarning ? <GoalWarning journey={journey} /> : null}
        <ThePath journey={journey} width={width} onOpen={setStep} />
        <ThisWeek journey={journey} />
        <BeforeAfter journey={journey} width={width} onShare={share} />
        <StreakAndBadges journey={journey} />
      </ScrollView>
      {/* The share card is drawn off the edge of the screen, so its picture can be taken when Share is pressed. */}
      <View pointerEvents="none" style={{ position: 'absolute', left: -SHARE_CARD.width - 40, top: 0 }}>
        <ShareCard ref={card} journey={journey} />
      </View>
      <SwitcherSheet visible={switcher} current={journey.groupId} onClose={() => setSwitcher(false)} onPick={(id) => nav.choose?.(id)} />
      <StepSheet journey={journey} step={step} width={width} onClose={() => setStep(null)} />
    </View>
  );
}

function Header({ journey }: { journey: Journey }) {
  const { sam, groupStreak } = journey;
  const atGoal = sam.day >= GOAL;
  const under = atGoal || sam.daysToNormal === 0 ? fill(t.streakOnly, { streak: groupStreak }) : fill(sam.daysToNormal === 1 ? t.toNormalOne : t.toNormal, { left: sam.daysToNormal, streak: groupStreak });
  return (
    <View style={{ paddingHorizontal: space.xl, paddingTop: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text testID="journey-group" numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.bold, fontSize: 13, letterSpacing: 0.6, color: colour.grey.text2 }}>
          {journey.groupName.toUpperCase()}
        </Text>
        {/* Owner, 29 Dec: the most shared page says Grumani, by the group name and inside its pictures. */}
        <LogoOnBlack testID="journey-mark" size={13} />
      </View>
      <Text testID="journey-title" style={{ fontFamily: font.display, fontSize: atGoal ? 28 : 34, color: colour.black, marginTop: 2 }}>
        {atGoal ? fill(t.keepAtBest, { name: journey.name, his: pronouns(journey.base).his }) : fill(t.dayOf, { day: sam.day })}
      </Text>
      <Text testID="journey-sub" style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2, marginTop: 3 }}>
        {under}
      </Text>
    </View>
  );
}

function ThePath({ journey, width, onOpen }: { journey: Journey; width: number; onOpen: (step: number) => void }) {
  const k = width / PATH_FRAME.width;
  const today = journey.sam.day;
  const points = useMemo(() => pathPoints(width), [width]);
  const here = points[today]!;
  const top = points[GOAL]!;
  const card = { w: PATH_FRAME.goalCard.width * k, h: PATH_FRAME.goalCard.height * k };
  const label = { position: 'absolute' as const, fontFamily: font.bold, fontSize: 12 };
  const goalSam = useMemo(() => samOn(journey, GOAL, 'jGoal'), [journey]);
  const todaySam = useMemo(() => samOn(journey, today, 'jToday'), [journey, today]);
  return (
    <View testID="journey-path" style={{ width, height: PATH_FRAME.height * k }}>
      <Canvas style={{ position: 'absolute', left: 0, top: 0, width, height: PATH_FRAME.height * k }}>
        <Path path={pathLine(points)} style="stroke" strokeWidth={10 * k} strokeJoin="round" strokeCap="round" color={colour.grey.line} />
        {today > 0 ? <Path path={pathLine(points, today)} style="stroke" strokeWidth={10 * k} strokeJoin="round" strokeCap="round" color={colour.black} /> : null}
      </Canvas>
      {points.map((p) => {
        if (p.day === today) return null;
        const big = p.day === 0 || p.day === NORMAL || p.day === GOAL;
        const size = (big ? 30 : 14) * k;
        const passed = p.day < today;
        const dot = (
          <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: passed ? colour.black : colour.white, borderWidth: passed ? 0 : 3, borderColor: colour.grey.line }}>
            {big ? <Text style={{ fontFamily: font.bold, fontSize: 12, color: passed ? colour.white : colour.grey.text2 }}>{p.day}</Text> : null}
          </View>
        );
        return (
          <View key={p.day} testID={`journey-step-${p.day}`} pointerEvents="none" style={{ position: 'absolute', left: p.x - size / 2, top: p.y - size / 2 }}>
            {dot}
          </View>
        );
      })}
      {/* The steps sit closer together than a fingertip is wide, so one touch layer opens the passed step nearest the touch. */}
      <Pressable
        testID="journey-path-touch"
        accessible={false}
        style={{ position: 'absolute', left: 0, top: 0, width, height: PATH_FRAME.height * k }}
        onPress={(e) => {
          const hit = nearestStep(points, e.nativeEvent.locationX, e.nativeEvent.locationY, TOUCH_REACH * k);
          if (hit !== null && stepOpens(hit, today)) onOpen(hit);
        }}
      />
      <Text style={{ ...label, left: points[0]!.x + 24 * k, top: points[0]!.y - 9, color: colour.grey.text2 }}>{t.rockBottom}</Text>
      {/* Owner, 30 Dec: the day his shop opens is marked on the path too. To the left of its step, where neither
          Sam's face nor his "Today" chip covers it on the days before; it gives way while he stands on it or just past it. */}
      {today < SHOP || today > SHOP + 2 ? (
        <Text testID="journey-shop-opens" style={{ ...label, width: 160, textAlign: 'right', left: points[SHOP]!.x - 22 * k - 160, top: points[SHOP]!.y - 4, color: colour.black }}>
          {fill(t.shopOpens, { day: SHOP })}
        </Text>
      ) : null}
      {today !== NORMAL ? <Text style={{ ...label, left: points[NORMAL]!.x + 24 * k, top: points[NORMAL]!.y - 9, color: colour.black }}>{t.backToNormal}</Text> : null}
      {/* The goal look, pinned at the top. */}
      <View testID="journey-goal" style={{ position: 'absolute', left: top.x - card.w / 2, top: top.y - 188 * k, width: card.w, height: card.h, borderRadius: radius.lg, backgroundColor: colour.limeTint, borderWidth: 2, borderColor: colour.lime, overflow: 'hidden', alignItems: 'center' }}>
        <View style={{ marginTop: -14 * k }}>
          <SamCanvas state={goalSam} height={250 * k} />
        </View>
        <View style={{ position: 'absolute', bottom: 8 * k }}>
          <LogoOnBlack testID="journey-mark-goal" size={10 * k} />
        </View>
      </View>
      <Text style={{ ...label, left: top.x + 72 * k, top: top.y - 110 * k, color: colour.black }}>{t.theGoal}</Text>
      {/* Sam's face of today on his step (at the goal he stands in the goal card itself). */}
      {today < GOAL ? (
        <Pressable testID="journey-today" accessibilityRole="button" accessibilityLabel={fill(t.todayTag, { day: today })} disabled={!stepOpens(today, today)} onPress={() => onOpen(today)} style={{ position: 'absolute', left: here.x - 35 * k, top: here.y - 35 * k, width: 70 * k, height: 70 * k, borderRadius: 35 * k, backgroundColor: colour.lime, borderWidth: 5 * k, borderColor: colour.white, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 6 }, elevation: 4 }}>
          <FaceOn state={todaySam} size={52 * k} />
        </Pressable>
      ) : null}
      <View style={{ position: 'absolute', left: today < GOAL ? here.x + 38 * k : top.x + 72 * k, top: today < GOAL ? here.y - 12 : top.y - 84 * k, backgroundColor: colour.black, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4 }}>
        <Text testID="journey-today-tag" style={{ fontFamily: font.bold, fontSize: 12, color: colour.white }}>
          {fill(t.todayTag, { day: today })}
        </Text>
      </View>
    </View>
  );
}

/** Two Sams side by side, both standing calmly; the right one on the lime tint. */
function Pair({ journey, left, right, width, id, mark }: { journey: Journey; left: { day: number; tag: string }; right: { day: number; tag: string } | null; width: number; id: string; mark?: boolean }) {
  const cardW = right ? (width - space.lg * 2 - 10) / 2 : width - space.lg * 2;
  const cardH = 330 * (width / PATH_FRAME.width);
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {[left, right].map((c, i) =>
        c ? (
          <View key={i} testID={`${id}-${i === 0 ? 'before' : 'after'}`} style={{ width: cardW, height: cardH, borderRadius: radius.lg, backgroundColor: i === 1 ? colour.limeTint : colour.grey.chip, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' }}>
            <View style={{ position: 'absolute', left: 10, top: 10, zIndex: 2, backgroundColor: i === 1 ? colour.black : colour.white, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 }}>
              <Text style={{ fontFamily: font.bold, fontSize: 13, color: i === 1 ? colour.white : colour.black }}>{c.tag}</Text>
            </View>
            <View>
              <SamCanvas state={samOn(journey, c.day, `${id}${i}`)} height={cardH} />
            </View>
            {mark && (i === 1 || !right) ? (
              <View style={{ position: 'absolute', right: 10, bottom: 10 }}>
                <LogoOnBlack testID={`${id}-mark`} size={12} />
              </View>
            ) : null}
          </View>
        ) : null,
      )}
    </View>
  );
}

function BeforeAfter({ journey, width, onShare }: { journey: Journey; width: number; onShare: () => void }) {
  const { totals, sam } = journey;
  const words = { group: journey.groupName, name: journey.name, ...pronouns(journey.base) };
  // The day he is born there is nothing to compare yet: day 0 alone, and a line saying so.
  const first = sam.day === 0 && totals.days === 0;
  const sub = first ? fill(t.firstDay, words) : totals.days === 1 ? fill(t.dayOfOne, words) : fill(t.daysOf, { ...words, days: t.numbers[totals.days] ?? totals.days });
  const stats: [string, string, string][] = [
    ['days', String(totals.days), totals.days === 1 ? t.day : t.days],
    ['jobs', totals.jobsDone.toLocaleString('en-GB'), t.jobsDone],
    ['flies', totals.fliesGone === 0 ? '0' : `-${totals.fliesGone}`, t.flies],
  ];
  return (
    <View testID="journey-before-after" style={{ paddingTop: space.lg }}>
      <View style={{ paddingHorizontal: space.xl }}>
        <Text style={{ fontFamily: font.display, fontSize: 30, color: colour.black }}>{t.beforeAfter}</Text>
        <Text testID="journey-ba-sub" style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2, marginTop: 4 }}>
          {sub}
        </Text>
      </View>
      <View style={{ marginTop: space.lg, marginHorizontal: space.lg }}>
        <Pair mark journey={journey} id="journey-ba" width={width} left={{ day: 0, tag: fill(t.dayTag, { day: 0 }) }} right={first ? null : { day: sam.day, tag: fill(t.todayTag, { day: sam.day }) }} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: space.md, marginHorizontal: space.lg }}>
        {stats.map(([id, value, label]) => (
          <View key={id} style={{ flex: 1, backgroundColor: colour.white, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 6, alignItems: 'center' }}>
            <Text testID={`journey-stat-${id}`} style={{ fontFamily: font.display, fontSize: 26, color: colour.black }}>
              {value}
            </Text>
            <Text style={{ fontFamily: font.semibold, fontSize: 12, color: colour.grey.text2 }}>{label}</Text>
          </View>
        ))}
      </View>
      {first ? null : (
        <Pressable testID="journey-share" accessibilityRole="button" accessibilityLabel={t.share} onPress={onShare} style={{ marginTop: 14, marginHorizontal: space.lg, backgroundColor: colour.black, borderRadius: 16, paddingVertical: 14, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
          <LineIcon name="share" size={18} tint={colour.white} weight={2.2} />
          <Text style={{ fontFamily: font.bold, fontSize: 16, color: colour.white }}>{t.share}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** A passed step, opened: the day before next to that day (an information sheet: × top right). */
function StepSheet({ journey, step, width, onClose }: { journey: Journey; step: number | null; width: number; onClose: () => void }) {
  if (step === null) return null;
  return (
    <Sheet visible title={fill(t.dayTag, { day: step })} onClose={onClose} testID="journey-step-sheet">
      <Pair journey={journey} id="journey-day" width={width - space.xl * 2 + space.lg * 2} left={{ day: step - 1, tag: fill(t.dayTag, { day: step - 1 }) }} right={{ day: step, tag: fill(t.dayTag, { day: step }) }} />
      {config.path.changeByDay[step as keyof typeof config.path.changeByDay] ? (
        <Text testID="journey-step-change" style={{ fontFamily: font.semibold, fontSize: 15, color: colour.black, textAlign: 'center' }}>
          {config.path.changeByDay[step as keyof typeof config.path.changeByDay]}
        </Text>
      ) : null}
    </Sheet>
  );
}

function JourneySkeleton({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  return (
    <View testID="journey-skeleton" style={{ flex: 1, backgroundColor: colour.grey.bg, padding: space.lg, gap: space.md }}>
      <View style={{ height: 36, width: 110, borderRadius: radius.pill, backgroundColor: colour.white }} />
      <View style={{ height: 34, width: 200, borderRadius: radius.md, backgroundColor: colour.grey.chip }} />
      <View style={{ height: 300, borderRadius: radius.lg, backgroundColor: colour.white }} />
      {failed ? (
        <View style={{ gap: space.sm }}>
          <Text style={{ fontFamily: font.regular, fontSize: 15, color: colour.grey.text2 }}>{config.resilience.errorTitle} That's on us.</Text>
          <Button testID="journey-retry" label={config.resilience.errorAction} kind="secondary" onPress={onRetry} />
        </View>
      ) : null}
    </View>
  );
}

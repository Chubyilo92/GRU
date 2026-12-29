import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text, View } from 'react-native';
import { fill, messages } from '@grumani/config';
import { pathStep, potBonus, pointsFor } from '@grumani/core';
import type { CareView } from '@grumani/api';
import { confettiSvg } from '@grumani/avatar';
import { ArtSvg, SamCanvas } from '@grumani/avatar/skia';
import { colour, font, radius, space } from '@grumani/ui';
import { useAppServices } from '../../shared/services';
import { useCountUp } from '../../shared/rewardFx';
import { usePhoneBack } from '../../shared/phoneBack';
import type { NextStep } from '../../shared/nextStep';
import { SamLive } from '../../shared/samLive';
import { StepButtons } from '../../shared/StepButtons';
import { samStateOf } from '../../shared/scene';

/**
 * The big moments that play over Home, once each (02 section 3.5), M4b. Day complete (Grumani-journey.png panels 3
 * and 4): beat 1 "DAY 6 DONE!" with yesterday's Sam next to today's and one line saying what changed (chime,
 * confetti, firm vibration); beat 2 a card with Jobs, Streak and Group pot counting up with coin clinks, then a
 * greyed, locked peek at tomorrow's change and the next step (shared/nextStep.ts; owner, 25 Dec: no goodbye). The morning reveal, so close and slipped back
 * follow their videos (animations/videos/), in Grumani's look. One-way moments: forward only; a tap skips ahead.
 */
export type Moment = 'morning' | 'so_close' | 'slipped';

/** Which moment the first open after the 4am close plays, if any (GRUMANI 3: full, so close, slipped back). */
export function momentFor(view: CareView): Moment | null {
  const c = view.lastClose;
  if (!c) return null;
  if (c.outcome === 'full') return 'morning';
  if (c.outcome === 'so_close') return 'so_close';
  if (c.outcome === 'slipped' || c.outcome === 'nothing') return 'slipped';
  return null;
}

const CONFETTI = [colour.black, colour.lime, colour.white, '#F2C14E'];

function Confetti({ width, height }: { width: number; height: number }) {
  const [pieces] = useState(() => Array.from({ length: 26 }, (_, k) => ({ k, x: Math.random() * width, v: new Animated.Value(0), r: Math.random() * 360, d: 1600 + Math.random() * 1400 })));
  useEffect(() => {
    Animated.parallel(pieces.map((p) => Animated.timing(p.v, { toValue: 1, duration: p.d, easing: Easing.in(Easing.quad), useNativeDriver: true }))).start();
  }, [pieces]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width, height }}>
      {pieces.map((p) => (
        <Animated.View
          key={p.k}
          style={{
            position: 'absolute',
            left: p.x,
            top: -10,
            transform: [{ translateY: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, height * 0.9] }) }, { rotate: p.v.interpolate({ inputRange: [0, 1], outputRange: [`${p.r}deg`, `${p.r + 540}deg`] }) }],
          }}
        >
          <ArtSvg svg={confettiSvg(CONFETTI[p.k % 4]!)} width={10} height={5} />
        </Animated.View>
      ))}
    </View>
  );
}

function useAppear(delay: number, run: boolean) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!run) return;
    Animated.sequence([Animated.delay(delay), Animated.spring(v, { toValue: 1, useNativeDriver: true, speed: 12, bounciness: 8 })]).start();
  }, [v, delay, run]);
  return v;
}

/** Day complete: plays when the last job of the day is done (02 section 3.2). */
export function DayComplete({ view, step, width, height, onDone, onNext }: { view: CareView; step: NextStep; width: number; height: number; onDone: () => void; onNext: () => void }) {
  const { device } = useAppServices();
  const [beat, setBeat] = useState<1 | 2>(1);
  usePhoneBack(true, onDone); // Android's back goes on to Home, as its own Home button does; never out of the app
  useEffect(() => {
    device.play?.('perfect');
    device.buzz?.('heavy');
    const t = setTimeout(() => setBeat(2), 3600);
    return () => clearTimeout(t);
  }, [device]);
  const title = useAppear(0, true);
  const cards = useAppear(350, true);
  const lineV = useAppear(1200, true);
  const change = pathStep(view.sam.day).change;
  const cardW = (width - space.lg * 3) / 2;
  const samH = cardW * 1.25;

  // Beat 2: the numbers count up with coin clinks.
  const pot = view.jobs.reduce((sum, j) => sum + (j.state === 'done' || j.state === 'rescued' ? potBonus(pointsFor(j.perfect ? 'perfect_job' : 'job')) : 0), 0);
  const potShown = useCountUp(beat === 2 ? pot : 0, 900);
  useEffect(() => {
    if (beat !== 2) return undefined;
    let n = 0;
    const t = setInterval(() => {
      device.buzz?.('light');
      if (++n >= 5) clearInterval(t);
    }, 160);
    return () => clearInterval(t);
  }, [beat, device]);
  const slide = useAppear(0, beat === 2);
  const tomorrow = view.sam.tomorrow;

  return (
    <Pressable testID="day-complete" accessibilityLabel="Day complete" onPress={() => setBeat(2)} style={{ position: 'absolute', left: 0, top: 0, width, height, backgroundColor: 'rgba(17,17,17,0.72)' }}>
      <Confetti width={width} height={height} />
      <Animated.View style={{ alignItems: 'center', marginTop: space.xxl + space.lg, opacity: title, transform: [{ scale: title.interpolate({ inputRange: [0, 1], outputRange: [1.4, 1] }) }] }}>
        <Text testID="day-complete-title" style={{ fontFamily: font.display, fontSize: 38, color: colour.white }}>
          {fill(messages.moments.dayDone, { day: view.sam.day })}
        </Text>
        <View style={{ marginTop: space.sm, backgroundColor: colour.black, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 6 }}>
          <Text style={{ fontFamily: font.bold, fontSize: 13, color: colour.lime }}>{fill(messages.moments.allJobs, { total: view.jobsTotal, group: view.groupName })}</Text>
        </View>
      </Animated.View>
      <Animated.View style={{ flexDirection: 'row', gap: space.lg, paddingHorizontal: space.lg, marginTop: space.xl, opacity: cards, transform: [{ translateY: cards.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }] }}>
        {[
          { tag: messages.moments.yesterday, state: { ...samStateOf(view), mood: undefined, day: Math.max(0, view.sam.day - 1), id: 'dcY' }, today: false },
          { tag: messages.moments.todayTag, state: { ...samStateOf(view, 'happy'), id: 'dcT' }, today: true },
        ].map((c) => (
          <View key={c.tag} style={{ width: cardW, height: samH + 20, borderRadius: radius.lg, backgroundColor: c.today ? colour.limeTint : 'rgba(255,255,255,0.12)', borderWidth: c.today ? 3 : 0, borderColor: colour.lime, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' }}>
            <View style={{ position: 'absolute', left: space.sm, top: space.sm, backgroundColor: c.today ? colour.black : colour.white, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4, zIndex: 2 }}>
              <Text style={{ fontFamily: font.bold, fontSize: 12, color: c.today ? colour.white : colour.black }}>{c.tag}</Text>
            </View>
            {/* Before/after pictures show both Sams standing calmly (GRUMANI 10). */}
            <SamCanvas state={c.state} height={samH} />
          </View>
        ))}
      </Animated.View>
      {change ? (
        <Animated.View style={{ alignSelf: 'center', marginTop: space.lg, backgroundColor: colour.white, borderRadius: radius.md, paddingHorizontal: space.lg, paddingVertical: space.sm, opacity: lineV }}>
          <Text style={{ fontFamily: font.semibold, fontSize: 14, color: colour.black }}>{change}</Text>
        </Animated.View>
      ) : null}

      {beat === 2 ? (
        <Animated.View
          testID="day-complete-card"
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colour.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: space.xl, gap: space.md, transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [400, 0] }) }] }}
        >
          <Text style={{ textAlign: 'center', fontFamily: font.display, fontSize: 28, color: colour.black }}>{fill(messages.moments.dayDoneTitle, { day: view.sam.day })}</Text>
          {view.line ? <Text style={{ textAlign: 'center', fontFamily: font.regular, fontSize: 14, color: colour.grey.text2 }}>{fill(messages.moments.samSays, { name: view.name, line: view.line })}</Text> : null}
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Tile label={messages.moments.jobs} value={`${view.jobsDone}/${view.jobsTotal}`} />
            <Tile label={messages.moments.streak} value={String(view.sam.groupStreak + 1)} />
            <Tile label={messages.moments.groupPot} value={`+${potShown}`} coin />
          </View>
          {tomorrow ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colour.grey.bg, borderRadius: radius.lg, padding: space.md, gap: space.md }}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ fontFamily: font.bold, fontSize: 11, color: colour.grey.text2, letterSpacing: 0.4 }}>{fill(messages.moments.tomorrowIf, { total: view.jobsTotal }).toUpperCase()}</Text>
                <Text testID="day-complete-tomorrow" style={{ fontFamily: font.bold, fontSize: 16, color: colour.black }}>
                  {tomorrow}
                </Text>
              </View>
              <View style={{ opacity: 0.55 }}>
                <SamCanvas state={{ ...samStateOf(view), mood: undefined, day: Math.min(30, view.sam.day + 1), id: 'dcN' }} height={86} silhouette={colour.grey.text3} />
              </View>
            </View>
          ) : null}
          <StepButtons step={step} onNext={onNext} onHome={onDone} nextID="day-complete-next" homeID="day-complete-home" />
        </Animated.View>
      ) : null}
    </Pressable>
  );
}

function Tile({ label, value }: { label: string; value: string; coin?: boolean }) {
  return (
    <View style={{ flex: 1, borderWidth: 2, borderColor: colour.black, borderRadius: radius.md, overflow: 'hidden' }}>
      <Text style={{ backgroundColor: colour.black, color: colour.white, textAlign: 'center', fontFamily: font.bold, fontSize: 11, paddingVertical: 4, letterSpacing: 0.4 }}>{label.toUpperCase()}</Text>
      <Text style={{ textAlign: 'center', fontFamily: font.display, fontSize: 22, color: colour.black, paddingVertical: space.sm }}>
        {value}
      </Text>
    </View>
  );
}

/** The first open after the 4am close: the morning reveal, so close or slipped back (their videos, in our look). */
export function MorningMoment({ view, moment, width, height, onDone }: { view: CareView; moment: Moment; width: number; height: number; onDone: () => void }) {
  const { device } = useAppServices();
  const c = view.lastClose!;
  const [end, setEnd] = useState(false);
  usePhoneBack(true, onDone);
  const title = useAppear(0, true);
  const chip = useAppear(900, true);
  const line = useAppear(1700, true);
  useEffect(() => {
    if (moment === 'morning') device.play?.('reward');
    device.buzz?.(moment === 'morning' ? 'medium' : 'light');
    const t = setTimeout(() => setEnd(true), 2600);
    return () => clearTimeout(t);
  }, [device, moment]);
  const m = messages.moments;
  const heading = moment === 'morning' ? m.goodMorning : moment === 'so_close' ? m.soClose : m.slippedBack;
  const sub = moment === 'morning' ? (pathStep(c.samDayAfter).change ? fill(m.overnight, { change: pathStep(c.samDayAfter).change! }) : null) : fill(m.yesterdayJobs, { done: c.jobsDone, total: c.jobsTotal });
  const chipText =
    moment === 'morning'
      ? view.sam.daysToNormal > 0
        ? fill(m.dayChip, { day: view.sam.day, left: view.sam.daysToNormal })
        : fill(m.dayChipNormal, { day: view.sam.day })
      : moment === 'so_close'
        ? fill(m.stillDay, { day: c.samDayAfter })
        : fill(m.dayToDay, { from: c.samDayBefore, to: c.samDayAfter });
  const chipTone = moment === 'morning' ? { bg: colour.lime, fg: colour.black } : moment === 'so_close' ? { bg: colour.black, fg: colour.lime } : { bg: colour.red, fg: colour.white };
  const samH = Math.min(height * 0.5, width * 1.1);
  const shown = end ? 1 : undefined;
  return (
    <Pressable testID={`moment-${moment}`} onPress={() => setEnd(true)} style={{ position: 'absolute', left: 0, top: 0, width, height, backgroundColor: 'rgba(17,17,17,0.72)', alignItems: 'center' }}>
      <Animated.View style={{ marginTop: space.xxl, alignItems: 'center', gap: space.sm, opacity: shown ?? title }}>
        <Text testID="moment-title" style={{ fontFamily: font.display, fontSize: 34, color: colour.white }}>
          {heading}
        </Text>
        {sub ? <Text style={{ fontFamily: font.medium, fontSize: 14, color: colour.white }}>{sub}</Text> : null}
      </Animated.View>
      <View style={{ marginTop: space.lg }}>
        <SamLive state={samStateOf(view, moment === 'morning' ? 'happy' : 'sad')} height={samH} flies={view.sam.flies} smell={view.sam.smellLines} />
      </View>
      <Animated.View style={{ marginTop: -space.xl, backgroundColor: chipTone.bg, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 6, opacity: shown ?? chip }}>
        <Text testID="moment-chip" style={{ fontFamily: font.bold, fontSize: 13, color: chipTone.fg }}>
          {chipText}
        </Text>
      </Animated.View>
      {view.line ? (
        <Animated.View style={{ marginTop: space.md, marginHorizontal: space.xl, backgroundColor: colour.white, borderRadius: radius.md, padding: space.md, opacity: shown ?? line }}>
          <Text style={{ fontFamily: font.medium, fontSize: 14, color: colour.black }}>“{view.line}”</Text>
        </Animated.View>
      ) : null}
      <View style={{ position: 'absolute', left: space.xl, right: space.xl, bottom: space.xl }}>
        <Pressable testID="moment-ok" accessibilityRole="button" onPress={onDone} style={{ backgroundColor: colour.white, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center' }}>
          <Text style={{ fontFamily: font.bold, fontSize: 16, color: colour.black }}>{m.ok}</Text>
        </Pressable>
      </View>
      {moment === 'morning' && !end ? <Confetti width={width} height={height} /> : null}
    </Pressable>
  );
}


import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { config, fill, messages, type SamLines } from '@grumani/config';
import { ApiRequestError, type CareView, type Me } from '@grumani/api';
import { colour, font, radius, space } from '@grumani/ui';
import { takeRefused, useCare, usePlaying } from '../../shared/care';
import { anyWaiting, countedJobs } from '../../shared/waiting';
import { useNextStep } from '../../shared/nextStep';
import { LineIcon } from '../../shared/icons';
import { useNavigation } from '../../shared/navigation';
import { useAppServices } from '../../shared/services';
import { useNotify } from '../../shared/notify';
import { CoinBurst, PointsPop, WalletPill, useSquash } from '../../shared/rewardFx';
import { LoveMeter } from './LoveMeter';
import { freshLine, thanksLine } from './lines';
import type { RoomComponent } from '../../shared/occupant';
import { roomHeightFor } from '../../shared/roomLayout';
import { isAsleep, samNow } from '../../shared/samNow';
import { jobRows, nextLove, todayCard, type JobRow } from './today';
import { DayComplete, MorningMoment, momentFor } from './Moments';
import { SwitcherSheet, SwitcherPill } from '../../shared/switcher';
import { pronouns, systemClock } from '@grumani/core';
import type { DanceMove } from '@grumani/avatar';
import { takeDance, useDanceWaiting } from '../../shared/dance';

/**
 * Home for a born Grumani (02 section 3; Grumani-home.png, -home-alldone.png, -today-states.png, -rescue.png), M4b.
 * The room fills the top half with Sam in it; the Today card and Today's jobs sit under him and never cover him.
 * Home refreshes by itself, so a job done on one phone shows on the others in seconds. Big moments (the morning
 * reveal, so close, slipped back, Day complete) play over this same Home, once each.
 */
export function HomeCare({ group, Room, onDecorate }: { group: Me['groups'][number]; /** The shared room (features/room), handed in by the shell: features never import each other. */ Room: RoomComponent; onDecorate?: () => void }) {
  const { view, offline, failed, refresh, submit } = useCare(group.id, { poll: true });
  const { width: screenW, height: screenH } = useWindowDimensions();
  // The window's size until the first layout says exactly how much room Home has (it sits above the tab bar).
  const [size, setSize] = useState({ w: screenW, h: Math.round(screenH * 0.88) });
  if (!view) return <HomeSkeleton failed={failed} onRetry={refresh} />;
  return (
    <View testID="home-care" style={{ flex: 1, backgroundColor: colour.grey.bg }} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height || screenH })}>
      {/* A fresh Home for each Grumani: a half-filled love meter never carries over to another group. */}
      <HomeBody key={view.groupId} view={view} Room={Room} width={size.w} height={size.h} offline={offline} submit={submit} onDecorate={onDecorate} />
    </View>
  );
}

/** Who this phone nudged, per Grumani and day: kept while the app is open, so leaving Home does not bring the button back. */
const nudges = new Map<string, Set<string>>();
function nudgedOn(groupId: string, day: string): Set<string> {
  const key = `${groupId}:${day}`;
  let set = nudges.get(key);
  if (!set) {
    nudges.clear(); // only today's is ever needed
    set = new Set();
    nudges.set(key, set);
  }
  return set;
}

function HomeSkeleton({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  // ARCHITECTURE-RULES 9.1: the first ever open shows grey shapes in the layout, never a blank or a lone spinner.
  return (
    <View testID="home-skeleton" style={{ flex: 1, backgroundColor: colour.grey.bg }}>
      <View style={{ height: '50%', backgroundColor: colour.grey.soft }} />
      <View style={{ padding: space.lg, gap: space.md }}>
        <View style={{ height: 56, borderRadius: radius.lg, backgroundColor: colour.white }} />
        {[0, 1, 2, 3].map((k) => (
          <View key={k} style={{ height: 36, borderRadius: radius.sm, backgroundColor: colour.grey.chip }} />
        ))}
        {failed ? (
          <Pressable testID="home-retry" onPress={onRetry} style={{ alignSelf: 'center', padding: space.md }}>
            <Text style={{ fontFamily: font.semibold, color: colour.black }}>
              {config.resilience.errorTitle} {config.resilience.errorAction}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function HomeBody({ view, Room, width, height, offline, submit, onDecorate }: { view: CareView; Room: RoomComponent; width: number; height: number; offline: boolean; submit: ReturnType<typeof useCare>['submit']; onDecorate?: () => void }) {
  const nav = useNavigation();
  const { api, device, store } = useAppServices();
  const notify = useNotify();
  // The room fills the top half (CLAUDE.md "Home layout"); the panel slides over its bottom edge.
  const roomH = roomHeightFor(width, height);
  const panelTop = roomH - 20;
  const next = useNextStep(view)!;
  const card = todayCard(view, next.step);
  // Nudges sent from this phone today (one per person per day; the server keeps the real count).
  const [, setNudgeTick] = useState(0);
  const nudgedToday = nudgedOn(view.groupId, view.day.key);
  const rows = jobRows(view, nudgedToday);
  const nudge = (userId: string) => {
    if (nudgedToday.has(userId)) return;
    // Shown at once, so a double tap sends one nudge.
    nudgedToday.add(userId);
    setNudgeTick((n) => n + 1);
    device.buzz?.('light');
    void Promise.resolve()
      .then(() => api.nudge(view.groupId, userId))
      .catch((e: unknown) => {
        // "Already got a nudge today" stays as Nudged; anything else (no connection, too late) gives the button back.
        if (e instanceof ApiRequestError && e.code === 'already_nudged') return;
        nudgedToday.delete(userId);
        setNudgeTick((n) => n + 1);
      });
  };
  const [switcher, setSwitcher] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  // A game played offline and sent after the day had closed: said once, on the card (02 section 13).
  useEffect(() => {
    const said = takeRefused(view.groupId);
    if (!said) return;
    setNote(said);
    setTimeout(() => setNote((n) => (n === said ? null : n)), 8000);
  }, [view]);

  // ---------------- the caress ----------------
  const [caressing, setCaressing] = useState(false);
  const [hint, setHint] = useState(false);
  // Owner, 19 Dec: clearer caress. When a caress is yours today, the finger shows on his head until you start.
  const caressDue = card.action?.type === 'caress' && !view.caress.doneByMe;
  useEffect(() => {
    if (caressDue) setHint(true);
  }, [caressDue]);
  const [bump, setBump] = useState(0);
  const toldLoved = useRef(false);
  const [cheer, setCheer] = useState(0);
  const [quarter, setQuarter] = useState(0);
  const [love, setLove] = useState(0);
  const [burst, setBurst] = useState<{ id: number; counted: boolean } | null>(null);
  const loveRef = useRef(0);
  const sent = useRef(false);
  const [walletGlow, setWalletGlow] = useState(false);
  const [shownPoints, setShownPoints] = useState(view.wallet.points);
  useEffect(() => {
    if (!burst) setShownPoints(view.wallet.points);
  }, [view.wallet.points, burst]);

  const onStroke = useCallback(
    (dt: number) => {
      // Counted once a day (GRUMANI 4): after that he still loves it (hearts, blush), but the meter stays full and no
      // more points or bursts appear (owner, 19 Dec: "the caressing seems to be unlimited").
      if (view.caress.doneByMe && !sent.current) return;
      const next = nextLove(loveRef.current, dt);
      // Each quarter of the meter: a stronger tap, a pop, a burst of hearts and a little jump of the meter.
      if (!next.full && Math.floor(next.love * 4) > Math.floor(loveRef.current * 4)) {
        device.buzz?.('medium');
        device.play?.('pop');
        setQuarter((q) => q + 1);
      }
      loveRef.current = next.love;
      setLove(next.love);
      if (next.full && !sent.current) {
        sent.current = true;
        setCaressing(false);
        setHint(false);
        setBurst({ id: systemClock.now().getTime(), counted: true });
        setCheer(systemClock.now().getTime());
        device.play?.('giggle');
        setTimeout(() => device.play?.('fanfare'), 450);
        device.buzz?.('heavy');
        void submit({ kind: 'caress' });
      }
    },
    [view.caress.doneByMe, device, submit],
  );
  const onStrokeStart = useCallback(() => {
    setHint(false);
    if (view.caress.doneByMe && !toldLoved.current) {
      toldLoved.current = true;
      const said = fill(messages.today.alreadyCounted, { name: view.name });
      setNote(said);
      // Said for a moment only: the line belongs to the next step.
      setTimeout(() => setNote((n) => (n === said ? null : n)), 3000);
    }
    setCaressing(true);
  }, [view.caress.doneByMe, view.name]);
  useEffect(() => {
    if (!caressing) return undefined;
    // Lifting the finger for a moment keeps the meter; a long pause ends the caress look.
    const t = setTimeout(() => setCaressing(false), 1600);
    return () => clearTimeout(t);
  }, [caressing, love]);

  // ---------------- big moments, once each ----------------
  const [moment, setMoment] = useState<ReturnType<typeof momentFor>>(null);
  const [dayDone, setDayDone] = useState(false);
  const playing = usePlaying();
  const prev = useRef<CareView | null>(null);
  useEffect(() => {
    const before = prev.current;
    prev.current = view;
    const k = `screen:moment:${view.groupId}`;
    void (async () => {
      const seen = JSON.parse((await store.getItem(k).catch(() => null)) ?? '{}') as Record<string, boolean>;
      // The last job of the day sets off Day complete (on every phone that is looking), once the server has them all: a
      // job saved offline counts when it is sent.
      const dk = `done:${view.day.key}`;
      if (!seen[dk] && view.jobsTotal > 0 && countedJobs(view) === view.jobsTotal && before && before.day.key === view.day.key && countedJobs(before) < before.jobsTotal) {
        seen[dk] = true;
        await store.setItem(k, JSON.stringify(seen)).catch(() => {});
        setDayDone(true);
        return;
      }
      // First open after the 4am close: the morning reveal, so close, or slipped back.
      const m = momentFor(view);
      if (m && !seen[`close:${view.lastClose?.day}`]) {
        seen[`close:${view.lastClose?.day}`] = true;
        await store.setItem(k, JSON.stringify(seen)).catch(() => {});
        setMoment(m);
      }
    })();
  }, [view, store]);

  // His dance for the job just done (M6d): once the game, its reward and any big moment are off the screen. For a
  // minute he is happy and thanks this person for that job (owner, 30 Dec: "as soon as a job is done he is not happy,
  // the text is still a complaint"); then he goes back to what is still open. Only this phone shows it.
  const [dance, setDance] = useState<{ move: DanceMove; n: number } | null>(null);
  const [thanks, setThanks] = useState<{ need: keyof SamLines['thanks']; line: string } | null>(null);
  const waiting = useDanceWaiting(view.groupId);
  // The thanks start the moment the job is done, so Home never shows the old complaint first; the move follows.
  useEffect(() => {
    if (waiting?.done && waiting.day === view.day.key && !isAsleep(view)) setThanks({ need: waiting.need, line: thanksLine(waiting.need, '') });
  }, [waiting]);
  // A game opened over Home: he stops, so nothing of his takes the phone's attention from the game.
  useEffect(() => {
    if (playing) setDance(null);
  }, [playing]);
  useEffect(() => {
    if (playing || dayDone || moment) return;
    const d = takeDance(view.groupId, view.day.key);
    if (d && !isAsleep(view)) setDance({ move: d.move, n: systemClock.now().getTime() });
  }, [playing, dayDone, moment, view]);
  useEffect(() => {
    if (!thanks) return undefined;
    const t = setTimeout(() => setThanks(null), config.moods.thanksSeconds * 1000);
    return () => clearTimeout(t);
  }, [thanks?.need]);

  // One press at a time: a double tap on Do it or Rescue opens one game, never two (the owner's "try to break it").
  const opening = useRef(0);
  const openGame = (kind: CareView['jobs'][number]['kind']) => {
    const now = systemClock.now().getTime();
    if (now - opening.current < 1200) return;
    opening.current = now;
    nav.open({ name: 'game', groupId: view.groupId, kind });
  };
  const act = () => {
    device.buzz?.('light');
    const a = card.action;
    if (!a) return;
    if (a.type === 'caress') {
      setHint(true);
      return;
    }
    if (a.type !== 'job') return next.go();
    openGame(a.kind);
  };
  const squash = useSquash();
  // The room sees him only through the public occupant card (ARCHITECTURE-RULES 8b).
  const now = useMemo(() => samNow(view), [view]);
  const thanked = !!thanks && !now.occupant.drawing.still;
  const occupants = useMemo(() => [thanked ? { ...now.occupant, drawing: { ...now.occupant.drawing, sam: { ...now.occupant.drawing.sam, mood: 'happy' as const } } } : now.occupant], [now, thanked]);
  const thanksNeed = thanks?.need;
  const nextLine = useCallback((last: string) => (thanksNeed ? thanksLine(thanksNeed, last) : freshLine(view, last)), [view, thanksNeed]);
  const strokeHint = useMemo(() => ({ title: fill(messages.today.strokeHint, pronouns(view.base)), sub: messages.today.strokeHintSub }), [view.base]);
  const walletX = width - 60;
  const walletY = 26;

  return (
    <View style={{ flex: 1 }}>
      <Room
        testID="home-room-area"
        scene={now.room}
        occupants={occupants}
        line={thanked ? thanks.line : now.line}
        nextLine={nextLine}
        width={width}
        height={roomH}
        stroked={caressing}
        strokeTickMs={config.caress.tickMs}
        hint={hint && !caressing ? strokeHint : null}
        // Below the love meter (drawn further down at space.sm + 76, about 46 high), so the two never touch.
        hintTop={space.sm + 76 + 52}
        cheer={cheer}
        cheerLine={cheer ? messages.today.caressLines[cheer % messages.today.caressLines.length] : undefined}
        quarter={quarter}
        dance={dance}
        danceNext={waiting?.done ? waiting.move : null}
        onStroke={onStroke}
        onStrokeStart={onStrokeStart}
        buzz={() => device.buzz?.('light')}
      />
      {/* The top bar and the group line sit on his ceiling. */}
      <View style={{ position: 'absolute', left: space.lg, right: space.lg, top: space.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <SwitcherPill view={view} onPress={() => setSwitcher(true)} />
        <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
          {/* The trophy opens the leaderboard; its dot shows when someone new took #1 (02 section 4b). */}
          <Pressable testID="home-trophy" accessibilityRole="button" accessibilityLabel={messages.leaderboard.title} onPress={() => nav.open({ name: 'leaderboard', groupId: view.groupId })} style={{ backgroundColor: colour.white, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 8 }}>
            <LineIcon name="trophy" size={18} />
            {view.newLeader ? <View testID="home-trophy-dot" style={{ position: 'absolute', right: 6, top: 5, width: 7, height: 7, borderRadius: 4, backgroundColor: colour.red }} /> : null}
          </Pressable>
          <Pressable testID="home-wallet-button" accessibilityRole="button" accessibilityLabel={messages.wallet.title} onPress={() => nav.open({ name: 'wallet', groupId: view.groupId })}>
            <WalletPill testID="home-wallet" points={shownPoints} glow={walletGlow} bump={bump} />
          </Pressable>
        </View>
      </View>
      <Pressable testID="home-group-line" accessibilityRole="button" onPress={() => nav.open({ name: 'group', groupId: view.groupId })} style={{ position: 'absolute', left: space.lg + 4, top: space.sm + 44, paddingVertical: 4 }}>
        <Text style={{ fontFamily: font.medium, fontSize: 13, color: colour.black }}>
          {fill(messages.today.dayLine, { group: view.groupName, day: view.sam.day })}
          {view.sam.groupStreak > 0 ? ` · ${view.sam.groupStreak}` : ''}
          {'  ›'}
        </Text>
      </Pressable>
      {notify.banner ? (
        // 02 section 9 (Grumani-notifications.png 4): over the same Home, under the pills and the group line (which must stay
        // tappable); the cross hides it for 7 days.
        <View testID="notify-banner" style={{ position: 'absolute', left: space.md, right: space.md, top: space.sm + 74, flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: colour.white, borderRadius: radius.lg, paddingVertical: space.sm, paddingLeft: space.md, paddingRight: space.sm }}>
          <Text testID="notify-banner-text" style={{ flex: 1, fontFamily: font.semibold, fontSize: 13, lineHeight: 17, color: colour.black }}>
            {notify.refusedNow ? messages.notify.refused : fill(messages.notify.banner, { name: view.name })}
          </Text>
          <Pressable testID="notify-banner-on" accessibilityRole="button" onPress={() => void notify.turnOn()} style={{ backgroundColor: colour.black, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 7 }}>
            <Text style={{ fontFamily: font.semibold, fontSize: 13, color: colour.white }}>{notify.refusedNow || notify.status === 'denied' ? messages.notify.openSettings : messages.notify.turnOn}</Text>
          </Pressable>
          <Pressable testID="notify-banner-close" accessibilityRole="button" accessibilityLabel="Close" onPress={notify.hide} hitSlop={8} style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: colour.grey.chip, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.semibold, fontSize: 14, color: colour.black }}>×</Text>
          </Pressable>
        </View>
      ) : null}
      {offline ? (
        <View testID="offline-bar" style={{ position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colour.grey.chip, paddingVertical: 4 }}>
          <Text style={{ textAlign: 'center', fontFamily: font.medium, fontSize: 12, color: colour.black }}>{config.resilience.offlineBar}</Text>
        </View>
      ) : null}
      {(hint || caressing || (love > 0 && love < 1)) && !(view.caress.doneByMe && !sent.current && !caressing) ? (
        // Under the group line, at the top of the room, so it never covers him (owner, 19 Dec).
        <View style={{ position: 'absolute', left: space.lg, right: space.lg, top: space.sm + 76 }}>
          <LoveMeter testID="love-meter" value={view.caress.doneByMe && !sent.current ? 1 : love} done={view.caress.doneByMe || love >= 1} pulse={quarter} />
        </View>
      ) : null}

      {onDecorate ? (
        <Pressable testID="home-decorate" accessibilityRole="button" accessibilityLabel={messages.shop.decorate} onPress={onDecorate} style={{ position: 'absolute', left: space.md + 2, top: panelTop - 52, width: 40, height: 40, borderRadius: 20, backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center' }}>
          <LineIcon name="pencil" size={18} />
        </Pressable>
      ) : null}

      {/* The bottom half: the Today card and Today's jobs (always open, scrolling). */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: panelTop, bottom: 0, backgroundColor: colour.grey.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: space.md, paddingTop: space.md }}>
        <Animated.View style={squash.style}>
          <View testID="today-card" style={{ backgroundColor: colour.white, borderRadius: radius.lg + 2, paddingVertical: space.sm + 2, paddingLeft: space.lg, paddingRight: space.sm + 2, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 }}>
            <View style={{ flex: 1 }}>
              <Text testID="today-title" style={{ fontFamily: font.bold, fontSize: 16, color: colour.black }}>
                {card.title}
              </Text>
              <Text testID="today-sub" style={{ fontFamily: font.regular, fontSize: 12, color: colour.grey.text2, marginTop: 2 }}>
                {note ?? (card.situation === 'next' && anyWaiting(view) ? messages.today.savedOffline : card.sub)}
              </Text>
            </View>
            {card.action ? (
              <Pressable testID="today-action" accessibilityRole="button" onPress={act} onPressIn={squash.onPressIn} onPressOut={squash.onPressOut} style={{ backgroundColor: colour.black, borderRadius: radius.md, paddingHorizontal: space.lg, paddingVertical: 10 }}>
                <Text style={{ fontFamily: font.bold, fontSize: 14, color: colour.white }}>{card.action.label}</Text>
              </Pressable>
            ) : null}
          </View>
        </Animated.View>
        {/* Everyone away: no jobs today, so no "0 of 0 done" (owner, 29 Dec). */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.md, marginBottom: space.xs, paddingHorizontal: 4, opacity: view.sam.frozen && view.jobsTotal === 0 ? 0 : 1 }}>
          <Text style={{ fontFamily: font.display, fontSize: 12, letterSpacing: 0.3, color: colour.black }}>{messages.today.listTitle.toUpperCase()}</Text>
          <Text testID="today-count" style={{ fontFamily: font.display, fontSize: 12, letterSpacing: 0.3, color: colour.black }}>
            {fill(messages.today.listDone, { done: view.jobsDone, total: view.jobsTotal }).toUpperCase()}
          </Text>
        </View>
        {view.sam.frozen && view.jobsTotal === 0 ? null : <ProgressBar done={view.jobsDone} total={view.jobsTotal} />}
        <ScrollView testID="today-list" style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: space.xl }}>
          {rows.map((r, i) => (
            <JobRowView key={r.key} row={r} first={i === 0} onRescue={(kind) => openGame(kind as CareView['jobs'][number]['kind'])} onNudge={nudge} />
          ))}
        </ScrollView>
      </View>

      {burst ? (
        <>
          <CoinBurst
            key={burst.id}
            count={config.points.caress}
            x={width / 2}
            y={roomH * 0.4}
            toX={walletX}
            toY={walletY}
            onCoin={() => {
              device.play?.('coin');
              device.buzz?.('light');
              setWalletGlow(true);
              setBump((b) => b + 1);
              setShownPoints((p) => p + 1);
            }}
            onDone={() => {
              setWalletGlow(false);
              setBurst(null);
            }}
          />
          <PointsPop key={`p${burst.id}`} testID="caress-points" text={`+${config.points.caress}`} x={width / 2 + 60} y={roomH * 0.3} />
        </>
      ) : null}

      {dayDone && !playing ? <DayComplete view={view} step={next.step} width={width} height={height} onDone={() => setDayDone(false)} onNext={() => {
        setDayDone(false);
        if (next.step.type === 'caress') setHint(true);
        else next.go();
      }} /> : null}
      {moment && !dayDone && !playing ? <MorningMoment view={view} moment={moment} width={width} height={height} onDone={() => setMoment(null)} /> : null}
      <SwitcherSheet visible={switcher} current={view.groupId} onClose={() => setSwitcher(false)} />
    </View>
  );
}

/** The day's progress fills with a little bounce per job (docs/build/M4b.md "Finch feel"). */
function ProgressBar({ done, total }: { done: number; total: number }) {
  const v = useRef(new Animated.Value(total ? done / total : 0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: total ? done / total : 0, useNativeDriver: false, speed: 10, bounciness: 12 }).start();
  }, [done, total, v]);
  return (
    <View testID="today-progress" style={{ height: 6, borderRadius: 3, backgroundColor: colour.grey.chip, marginHorizontal: 4, marginBottom: space.xs, overflow: 'hidden' }}>
      <Animated.View style={{ height: 6, borderRadius: 3, backgroundColor: colour.lime, width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
    </View>
  );
}

function JobRowView({ row, first, onRescue, onNudge }: { row: JobRow; first: boolean; onRescue: (kind: string) => void; onNudge: (userId: string) => void }) {
  const pointsStyle =
    row.pointsTone === 'green' ? { color: colour.doneGreen, backgroundColor: colour.doneGreenTint } : row.pointsTone === 'lime' ? { color: colour.black, backgroundColor: colour.limeTint } : { color: colour.grey.text2, backgroundColor: colour.grey.chip };
  return (
    <View
      testID={`job-row-${row.key}`}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 8,
        paddingHorizontal: row.mine ? 8 : 4,
        marginHorizontal: row.mine ? -4 : 0,
        borderRadius: row.mine ? 12 : 0,
        backgroundColor: row.mine ? colour.limeTint : 'transparent',
        borderTopWidth: first || row.mine ? 0 : 1,
        borderTopColor: colour.grey.line,
      }}
    >
      <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: row.mine ? colour.lime : colour.grey.chip, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: font.bold, fontSize: 11, color: row.mine ? colour.black : colour.grey.text2 }}>{row.initials}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text style={{ flexShrink: 1, fontFamily: font.regular, fontSize: 14, color: colour.black }} numberOfLines={1}>
            <Text style={{ fontFamily: font.bold }}>{row.what}</Text> · {row.who}
          </Text>
          {row.crown ? <LineIcon testID={`job-crown-${row.key}`} name="crown" size={15} label="Group record" /> : null}
        </View>
        {row.bestToday ? (
          <Text testID={`job-best-${row.key}`} style={{ fontFamily: font.medium, fontSize: 11, color: colour.grey.text2 }} numberOfLines={1}>
            {row.bestToday}
          </Text>
        ) : null}
      </View>
      <Text style={{ fontFamily: font.bold, fontSize: 12, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3, overflow: 'hidden', ...pointsStyle }}>{row.points}</Text>
      {'button' in row.state && row.state.button === 'nudge' ? (
        <Pressable testID={`job-nudge-${row.key}`} accessibilityRole="button" onPress={() => onNudge((row.state as { userId: string }).userId)} style={{ backgroundColor: colour.black, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5, minWidth: 64, alignItems: 'center' }}>
          <Text style={{ fontFamily: font.bold, fontSize: 12, color: colour.white }}>{messages.notify.nudge}</Text>
        </Pressable>
      ) : 'button' in row.state ? (
        <Pressable testID={`job-rescue-${row.key}`} accessibilityRole="button" onPress={() => onRescue((row.state as { kind: string }).kind)} style={{ borderWidth: 1.5, borderColor: colour.red, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4, minWidth: 64, alignItems: 'center' }}>
          <Text style={{ fontFamily: font.bold, fontSize: 12, color: colour.red }}>{messages.today.rescue}</Text>
        </Pressable>
      ) : (
        <Text testID={`job-state-${row.key}`} style={{ minWidth: 84, maxWidth: 140, flexShrink: 1, textAlign: 'right', fontFamily: font.semibold, fontSize: 13, color: row.state.tone === 'green' ? colour.doneGreen : row.state.tone === 'red' ? colour.red : colour.grey.text3 }} numberOfLines={1}>
          {row.state.text}
        </Text>
      )}
    </View>
  );
}

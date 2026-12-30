import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { fill, messages } from '@grumani/config';
import { gameOf, isPerfect } from '@grumani/core';
import type { CareView } from '@grumani/api';
import { colour, font, radius, space } from '@grumani/ui';
import { setPlaying, useCare } from '../../shared/care';
import { danceDue, danceOff, dancePlan } from '../../shared/dance';
import { useAppServices } from '../../shared/services';
import { useNavigation } from '../../shared/navigation';
import { roomOf, samOf } from './scene';
import { LeaveSheet } from './Frame';
import { Reward, rewardWords } from './Reward';
import { FeedGame } from './Feed';
import { WashGame } from './Wash';
import { BrainGame } from './Brain';
import { GymGame } from './Gym';
import { TidyGame } from './Tidy';
import { useNextStep } from '../../shared/nextStep';
import { HowTo } from './HowTo';
import type { GameProps, GameResult } from './types';

/**
 * A job's mini-game, full screen (02 section 3.2), M4b. The close top left asks "Leave the game?": before the first
 * scoring move the go is not used up; after it the score so far counts. At the end the server is told "I did the job"
 * with the score (the brain quiz is scored on the server), the reward moment plays, and "Nice" goes back to Home,
 * where Sam's surface problem has already cleared.
 */
type Kind = CareView['jobs'][number]['kind'];

export function GameScreen({ groupId, kind }: { groupId: string; kind: Kind }) {
  const nav = useNavigation();
  const { view, submit } = useCare(groupId);
  const { width: screenW, height: screenH } = useWindowDimensions();
  const [size, setSize] = useState({ w: screenW, h: screenH });
  const [leave, setLeave] = useState(false);
  // How to play comes before the first go at each game on this phone (owner, 24 Dec); nothing of the game starts, and
  // no clock runs, until "Play". After that the game opens straight away.
  const { api, store } = useAppServices();
  const [start, setStart] = useState<'checking' | 'howto' | 'playing'>('checking');
  const told = useRef(false);
  const scored = useRef(false);
  const sofar = useRef<GameResult>({});
  const [reward, setReward] = useState<null | { perfect: boolean; earned: number; before: number; capped: boolean; got: number; of: number; run: number | null; record: number | null; newRecord: boolean; firstRecord: boolean; myBest: number | null; newPersonal: boolean; note: string | null; jobsLine: string }>(null);
  const sending = useRef(false);
  const game = gameOf(kind);
  const walletBefore = useRef<number | null>(view?.wallet.points ?? null);
  // Opened before the day had loaded: the wallet before the game is the first one seen (else the reward would count
  // the whole wallet as earned).
  if (walletBefore.current === null && view) walletBefore.current = view.wallet.points;
  // The group's best before this go: "Beat N" while playing, and "New record" only when this go passed it.
  const bestBefore = useRef<number | null | undefined>(undefined);
  if (bestBefore.current === undefined && view) bestBefore.current = view.records.find((x) => x.game === game)?.best ?? null;
  // This person's own best before this go (kept for good on the server, across their groups).
  const myBefore = useRef<number | null | undefined>(undefined);
  if (myBefore.current === undefined && view) myBefore.current = view.myBests.find((x) => x.game === game)?.best ?? null;
  // Leaving the screen happens once, however many times a button is pressed (a double tap on Nice went back twice).
  const gone = useRef(false);
  const goBack = useCallback(() => {
    if (gone.current) return;
    gone.current = true;
    nav.back();
  }, [nav]);

  // What comes after the points (owner, 25 Dec). Only when nothing here waits for this person: another job of theirs or
  // a rescue comes first, and the day's last job has Day complete, which shows the step itself.
  const next = useNextStep(view);
  const free = !!view && !!reward && !reward.note && view.jobsDone < view.jobsTotal && view.day.phase !== 'rescue' && !view.jobs.some((j) => j.isMine && j.state !== 'done' && j.state !== 'rescued');
  const goNext = useCallback(() => {
    if (gone.current) return;
    gone.current = true;
    next?.go();
  }, [next]);

  // One sequence at a time: Home holds Day complete until the game and its reward are closed.
  useEffect(() => {
    setPlaying(true);
    return () => setPlaying(false);
  }, []);
  // His dance move for this job is chosen as the game starts, so its pictures are ready when the job is done (M6d).
  const dayKey = view?.day.key;
  useEffect(() => {
    if (start !== 'playing' || !dayKey) return undefined;
    dancePlan(groupId, dayKey, kind);
    return () => danceOff(groupId);
  }, [start, dayKey, groupId, kind]);

  // The server times the game from here, so a bonus run is kept only if it fits the time played (GRUMANI 4, 21 Dec).
  // The brain quiz is timed by its own round. No connection: the run is simply not kept; the round still counts.
  useEffect(() => {
    if (start === 'playing' && game !== 'brain') api.playStart(groupId, kind).catch(() => {});
  }, [api, groupId, kind, game, start]);
  const toldKey = `howto:${game}`;
  useEffect(() => {
    let alive = true;
    store
      .getItem(toldKey)
      .catch(() => null)
      .then((seen) => alive && setStart((s) => (s === 'checking' ? (seen ? 'playing' : 'howto') : s)));
    return () => {
      alive = false;
    };
  }, [store, toldKey]);
  const play = useCallback(() => {
    told.current = true;
    store.setItem(toldKey, '1').catch(() => {});
    setStart('playing');
  }, [store, toldKey]);

  const finish = useCallback(
    async (result: GameResult) => {
      if (sending.current) return;
      sending.current = true;
      setLeave(false);
      const before = walletBefore.current ?? 0;
      const r = await submit({ kind, score: result.score, quizId: result.quizId, run: result.run });
      // The job is done (also one saved with no connection): he dances for it when Home shows him again (M6d).
      if ((r.ok || r.offline) && view) danceDue(groupId, view.day.key, kind);
      if (r.ok) {
        const job = r.view.jobs.find((j) => j.kind === kind);
        const got = job?.score?.got ?? result.score?.got ?? 0;
        const of = job?.score?.of ?? result.score?.of ?? 3;
        const earned = Math.max(0, r.view.wallet.points - before);
        const record = r.view.records.find((x) => x.game === game);
        const run = job?.run ?? null;
        setReward({ perfect: job?.perfect === true, earned, before, capped: r.view.wallet.capReached && earned === 0, got, of, run, record: record?.best ?? null, newRecord: run !== null && run > 0 && record?.byMe === true && record.best === run && bestBefore.current !== null && bestBefore.current !== undefined && bestBefore.current < run, firstRecord: run !== null && run > 0 && record?.byMe === true && record.best === run && (bestBefore.current === null || bestBefore.current === undefined), myBest: r.view.myBests.find((x) => x.game === game)?.best ?? null, newPersonal: run !== null && run > 0 && myBefore.current !== null && myBefore.current !== undefined && run > myBefore.current, note: null, jobsLine: fill(messages.games.jobsToday, { done: r.view.jobsDone, total: r.view.jobsTotal }) });
      } else {
        const got = result.score?.got ?? 0;
        const of = result.score?.of ?? 3;
        setReward({ perfect: result.score ? isPerfect(result.score) : false, earned: 0, before, capped: false, got, of, run: null, record: null, newRecord: false, firstRecord: false, myBest: null, newPersonal: false, note: r.offline ? messages.today.savedOffline : r.message, jobsLine: '' });
      }
    },
    [kind, submit, game, groupId, view],
  );

  const askLeave = useCallback(() => {
    if (!sending.current) setLeave(true);
  }, []);
  // Someone else just did this job: the page only says so, and back closes it, as its OK does.
  const job = view?.jobs.find((j) => j.kind === kind);
  const nothingToLeave = start !== 'playing' || !view || (!reward && !!job && !job.canDo && !sending.current);
  // Android's back does what the close does: it asks first (02 section 8b).
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      // Forward only once the game is over: while the job is being sent and during the reward, back does nothing.
      // Nothing has started on the how-to-play page, so there is nothing to ask.
      if (nothingToLeave && !sending.current) goBack();
      else if (!reward && !sending.current) setLeave(true);
      return true;
    });
    return () => sub.remove();
  }, [reward, nothingToLeave, goBack]);

  const onScored = useCallback(() => {
    scored.current = true;
  }, []);
  const report = useCallback((r: GameResult) => {
    sofar.current = r;
  }, []);
  const onEnd = useCallback((r: GameResult) => void finish(r), [finish]);

  const sam = useMemo(() => (view ? samOf(view) : null), [view]);
  const scene = view ? roomOf(view) : null;
  const mine = view?.jobs.find((j) => j.kind === kind);

  if (!view || !sam || !scene) return <View testID="game-loading" style={{ flex: 1, backgroundColor: colour.grey.bg }} />;
  // Someone else just did it (02 section 13: "Mark just did it"), or it cannot be done now.
  if (!reward && mine && !mine.canDo && !sending.current) {
    return (
      <View testID="game-not-now" style={{ flex: 1, backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.lg }}>
        <Text style={{ fontFamily: font.semibold, fontSize: 18, color: colour.black, textAlign: 'center' }}>
          {mine.state === 'done' || mine.state === 'rescued' ? (mine.doneBy ? fill(messages.games.justDid, { who: mine.doneBy }) : messages.care.alreadyDone) : view.day.phase === 'early' ? messages.care.tooEarly : messages.care.notYours}
        </Text>
        <Pressable testID="game-not-now-ok" accessibilityRole="button" onPress={goBack} style={{ backgroundColor: colour.black, borderRadius: radius.md, paddingVertical: 14, paddingHorizontal: space.xxl }}>
          <Text style={{ fontFamily: font.bold, fontSize: 16, color: colour.white }}>{messages.moments.ok}</Text>
        </Pressable>
      </View>
    );
  }

  const props: GameProps = {
    groupId,
    kind,
    sam,
    name: view.name,
    flies: view.needs.hygiene >= 1 ? 0 : view.sam.flies,
    smell: view.needs.hygiene >= 1 ? 0 : view.sam.smellLines,
    width: size.w,
    height: size.h,
    room: scene.source,
    ceiling: scene.ceiling,
    paused: leave || !!reward,
    onScored,
    onEnd,
    report,
    onClose: askLeave,
    best: bestBefore.current ?? null,
    told: told.current,
  };
  const words = reward ? rewardWords(game, reward.perfect, reward.got, reward.of) : null;
  return (
    <View testID="game-screen" style={{ flex: 1, backgroundColor: scene.ceiling }} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {size.w > 0 ? (
        <>
          {start === 'checking' ? null : start === 'howto' ? <HowTo game={game} sam={sam} width={size.w} height={size.h} room={scene.source} ceiling={scene.ceiling} onPlay={play} onClose={goBack} /> : game === 'feed' ? <FeedGame {...props} /> : game === 'wash' ? <WashGame {...props} /> : game === 'brain' ? <BrainGame {...props} /> : game === 'gym' ? <GymGame {...props} /> : <TidyGame {...props} />}
          {reward && words ? (
            <Reward
              sam={sam}
              width={size.w}
              height={size.h}
              perfect={reward.perfect}
              earned={reward.earned}
              walletBefore={reward.before}
              title={words.title}
              scoreLine={words.scoreLine}
              hint={words.hint}
              jobsLine={reward.jobsLine}
              capped={reward.capped}
              run={reward.run}
              newRecord={reward.newRecord}
              record={reward.record}
              firstRecord={reward.firstRecord}
              myBest={reward.myBest}
              newPersonal={reward.newPersonal}
              note={reward.note}
              onNice={goBack}
              step={free && next ? next.step : null}
              onNext={goNext}
            />
          ) : null}
        </>
      ) : null}
      <LeaveSheet
        visible={leave && !reward}
        scored={scored.current}
        onKeep={() => setLeave(false)}
        onLeave={() => {
          setLeave(false);
          // Before the first scoring move the go is not used up; after it the score so far counts.
          if (!scored.current) goBack();
          else void finish(sofar.current);
        }}
      />
    </View>
  );
}

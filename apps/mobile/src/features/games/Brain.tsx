import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, Text, View } from 'react-native';
import { config, fill, messages, samLines } from '@grumani/config';
import { pronouns, systemClock } from '@grumani/core';
import { ApiRequestError, type QuizRound } from '@grumani/api';
import type { SamState } from '@grumani/avatar';
import { SAM_ASPECT } from '@grumani/avatar/skia';
import { colour, font, radius, space } from '@grumani/ui';
import { useAppServices } from '../../shared/services';
import { SamLive } from '../../shared/samLive';
import { GameFrame, TimerPill } from './Frame';
import { Word } from './Tidy';
import { useGameClock } from './clock';
import type { GameProps } from './types';

/**
 * Brain (GRUMANI 4, decided 13 Dec; Grumani-games.png 2, 2b, 2c): 3 questions, one 30-second timer for all three (time
 * left over carries to the next): 1 maths question, then 2 trivia from two different categories. The questions come
 * from the server and every answer is checked there: the phone never holds an answer. A wrong answer makes Sam
 * Confused for a few seconds (GRUMANI 8). Perfect: 3 out of 3.
 * Owner, 19 Dec: every answer has its moment (about a second, the timer waits): right, the button pops lime with a
 * ding and Sam jumps; wrong, it shakes red with a bwomp, the right one lights up, and Sam is confused. Then the next
 * question slides in.
 */
type Answer = { choice: number; correct: boolean; right: number };

export function BrainGame({ groupId, kind, sam, name, width, height, room, ceiling, paused, onScored, onEnd, report, onClose }: GameProps) {
  const { api } = useAppServices();
  const t = messages.games;
  const g = config.games;
  const [round, setRound] = useState<QuizRound | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [answers, setAnswers] = useState<(Answer | null)[]>([null, null, null]);
  const [busy, setBusy] = useState(false);
  const [confusedUntil, setConfusedUntil] = useState(0);
  const [line, setLine] = useState<string | null>(null);
  // The answer just given, shown for a moment before the next question (owner, 19 Dec).
  const [reveal, setReveal] = useState<number | null>(null);
  const [hop, setHop] = useState(0);
  const pop = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const { device } = useAppServices();
  const ended = useRef(false);
  // The server's clock decides; the phone's timer starts from the server's own start time.
  const offset = useRef(0);
  const index = answers.findIndex((a) => a === null);
  const done = index === -1;
  const clock = useGameClock(paused || !round || reveal !== null, !done && !ended.current);
  const startLeft = round ? Math.max(0, g.brainSeconds - (new Date(round.serverTime).getTime() - new Date(round.startedAt).getTime()) / 1000) : g.brainSeconds;
  const left = Math.max(0, startLeft - clock);

  useEffect(() => {
    let alive = true;
    api
      .quizStart(groupId, kind as Parameters<typeof api.quizStart>[1])
      .then((r) => {
        if (!alive) return;
        offset.current = new Date(r.serverTime).getTime() - systemClock.now().getTime();
        setRound(r);
        setAnswers(r.answers.map((a) => (a ? { choice: a.choice, correct: a.correct, right: a.right } : null)));
        if (r.answers.some(Boolean)) onScored();
      })
      .catch((e) => alive && setProblem(e instanceof ApiRequestError ? e.message : "Something went wrong. That's on us."));
    return () => {
      alive = false;
    };
  }, [api, groupId, kind]);

  useEffect(() => {
    if (round) report({ quizId: round.quizId });
  }, [round, report]);

  const finish = useCallback(() => {
    if (ended.current || !round) return;
    ended.current = true;
    setTimeout(() => onEnd({ quizId: round.quizId }), 900);
  }, [round, onEnd]);
  useEffect(() => {
    if (round && reveal === null && (done || left <= 0)) finish();
  }, [round, done, left, finish, reveal]);

  const p = pronouns(sam.base === 'f' ? 'f' : 'm');
  const pick = async (choice: number) => {
    if (!round || busy || done || left <= 0) return;
    setBusy(true);
    onScored();
    try {
      const a = await api.quizAnswer(groupId, round.quizId, index, choice);
      setReveal(index);
      setAnswers((prev) => prev.map((x, i) => (i === index ? { choice, correct: a.correct, right: a.right } : x)));
      if (a.correct) {
        device.play?.('correct');
        device.buzz?.('medium');
        setHop((h) => h + 1);
        pop.setValue(0);
        Animated.spring(pop, { toValue: 1, useNativeDriver: true, speed: 16, bounciness: 16 }).start();
      } else {
        device.play?.('wrong');
        device.buzz?.('heavy');
        shake.setValue(0);
        Animated.timing(shake, { toValue: 1, duration: 420, easing: Easing.linear, useNativeDriver: true }).start();
      }
      setTimeout(() => setReveal(null), a.correct ? 1000 : 1400);
      const pool = a.correct ? samLines.moods.happy : samLines.moods.confused;
      setLine(fill(pool[Math.floor(Math.random() * pool.length)] ?? '', { name, ...p }));
      if (!a.correct) setConfusedUntil(systemClock.now().getTime() + g.confusedSeconds * 1000);
    } catch {
      // No connection: the answer is not checked; the quiz hands in what was answered.
      finish();
    } finally {
      setBusy(false);
    }
  };

  const shownIndex = reveal ?? (done ? 2 : index);
  const q = round?.questions[shownIndex];
  const ans = answers[shownIndex];
  const confused = systemClock.now().getTime() < confusedUntil;
  const state: SamState = useMemo(() => ({ ...sam, mood: confused ? 'confused' : ans?.correct ? 'happy' : sam.mood, pose: 'quiz' as const }), [sam, confused, ans]);
  const samH = height * 0.42;

  return (
    <GameFrame testID="game-brain" room={room} ceiling={ceiling} title={t.names.brain} onClose={onClose} right={<TimerPill testID="game-timer" seconds={left} total={g.brainSeconds} />}>
      <View style={{ position: 'absolute', left: space.lg, right: space.lg, top: 70, gap: space.md }}>
        <SlideIn key={`q${shownIndex}`} style={{ backgroundColor: colour.white, borderRadius: radius.lg + 4, padding: space.lg, alignItems: 'center', gap: space.sm }}>
          {problem ? (
            <Text testID="brain-problem" style={{ fontFamily: font.semibold, fontSize: 16, color: colour.black, textAlign: 'center' }}>
              {problem}
            </Text>
          ) : q ? (
            <>
              <View style={{ backgroundColor: colour.black, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 }}>
                <Text style={{ fontFamily: font.bold, fontSize: 10, color: colour.white, letterSpacing: 0.5 }}>{(q.kind === 'maths' ? t.maths : t.trivia).toUpperCase()}</Text>
              </View>
              <Text testID="brain-question" style={{ fontFamily: font.display, fontSize: q.kind === 'maths' ? 40 : 21, color: colour.black, textAlign: 'center' }}>
                {q.text}
              </Text>
              <Text style={{ fontFamily: font.regular, fontSize: 12, color: colour.grey.text2 }}>{fill(t.questionOf, { n: shownIndex + 1, total: round!.questions.length })}</Text>
            </>
          ) : (
            <View style={{ height: 90 }} />
          )}
        </SlideIn>
        {q ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {q.choices.map((c, i) => {
              const chosen = ans?.choice === i;
              const right = ans && ans.right === i;
              const bg = right ? colour.lime : chosen && !ans?.correct ? colour.red : colour.white;
              const moving = chosen ? (ans?.correct ? { transform: [{ scale: pop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.12, 1] }) }] } : { transform: [{ translateX: shake.interpolate({ inputRange: [0, 0.15, 0.35, 0.55, 0.75, 1], outputRange: [0, -12, 10, -8, 5, 0] }) }] }) : right ? { transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [1, 1] }) }] } : null;
              return (
                <Animated.View key={`${shownIndex}-${i}`} style={moving ?? undefined}>
                  <Pressable testID={`brain-choice-${i}`} accessibilityRole="button" disabled={!!ans || busy || reveal !== null} onPress={() => void pick(i)} style={{ width: (width - space.lg * 2 - space.sm) / 2, height: 58, borderRadius: radius.lg, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.sm, borderWidth: right && ans ? 3 : 0, borderColor: colour.black }}>
                    <Text style={{ fontFamily: font.bold, fontSize: q.kind === 'maths' ? 24 : 15, color: chosen && !ans?.correct && !right ? colour.white : colour.black, textAlign: 'center' }} numberOfLines={2}>
                      {c}
                    </Text>
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>
        ) : null}
      </View>
      <View style={{ position: 'absolute', left: (width - samH * SAM_ASPECT) / 2, bottom: -samH * 0.05 }} pointerEvents="none">
        <SamLive state={state} height={samH} hop={hop} />
      </View>
      {reveal !== null && ans ? <Word key={`w${reveal}`} text={ans.correct ? t.correct : t.notQuite} good={ans.correct} x={width / 2} y={height - samH * 0.95} /> : null}
      {line ? (
        <View style={{ position: 'absolute', right: space.lg, bottom: samH * 0.62, maxWidth: width * 0.45, backgroundColor: colour.white, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm }}>
          <Text testID="brain-line" style={{ fontFamily: font.medium, fontSize: 12, color: colour.black }}>
            {line}
          </Text>
        </View>
      ) : null}
    </GameFrame>
  );
}

/** The question card sliding in from the right as each new question comes. */
function SlideIn({ style, children }: { style: object; children: ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 7 }).start();
  }, [v]);
  return <Animated.View style={[style, { opacity: v, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [80, 0] }) }] }]}>{children}</Animated.View>;
}

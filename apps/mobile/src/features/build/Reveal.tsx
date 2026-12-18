import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Canvas, Path } from '@shopify/react-native-skia';
import { config, fill, messages } from '@grumani/config';
import { SamCanvas } from '@grumani/avatar/skia';
import { Button, colour, font, InitialCircle, Page, radius, space } from '@grumani/ui';
import { systemClock, timeLeft } from '@grumani/core';
import { useAppServices } from '../../shared/services';
import { useNavigation } from '../../shared/navigation';
import { useBuild } from './useBuild';
import { stateOf } from './SamViews';
import { cardWord, say } from './words';

// eslint-disable-next-line @typescript-eslint/no-require-imports -- React Native bundles pictures through require
const ROOM = require('../../../assets/rooms/room-messy.webp') as number;

const t = messages.build;

/** Waiting for the build; with no connection, "Something went wrong." and Try again (these screens have no back). */
function Waiting({ testID, failed, retry }: { testID: string; failed?: boolean; retry?: () => void }) {
  return (
    <View testID={testID} style={{ flex: 1, backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.xl }}>
      {failed && retry ? (
        <>
          <Text style={{ fontFamily: font.bold, fontSize: 22, color: colour.black }}>{config.resilience.errorTitle}</Text>
          <Button testID={`${testID}-retry`} label={config.resilience.errorAction} onPress={retry} />
        </>
      ) : (
        <ActivityIndicator color={colour.black} />
      )}
    </View>
  );
}

function Pill({ label, dark }: { label: string; dark?: boolean }) {
  return (
    <View style={{ alignSelf: 'center', backgroundColor: dark ? colour.white : colour.limeTint, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text style={{ fontFamily: font.semibold, fontSize: 12, color: colour.black }}>{label}</Text>
    </View>
  );
}

/**
 * Birth and reveal (01 Flow 2 screen 9; Grumani-onboarding-3.png): first the Sam they built ("Your goal"), then the
 * twist (rock bottom, Day 0), then "Now can your group get [name] back on track?". Forward only (02 section 8b).
 */
export function RevealScreen({ groupId }: { groupId: string }) {
  const nav = useNavigation();
  const { api, device } = useAppServices();
  const { view, run, failed, refresh } = useBuild(groupId);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const { width, height } = useWindowDimensions();
  const leaving = useRef(false);
  // Still being built (someone opened the reveal too soon): the build decides where they belong.
  useEffect(() => {
    if (view && view.state === 'building') nav.reset({ name: 'buildEntry', groupId });
  }, [view, nav, groupId]);
  if (!view || !view.birth) return <Waiting testID="reveal" failed={failed} retry={() => void refresh()} />;
  const look = view.birth.look;
  const samHeight = Math.min(height * 0.55, width * 1.35);

  if (step === 1) {
    return (
      <Pressable testID="reveal-1" accessibilityRole="button" accessibilityLabel={say(t.revealOne, view)} accessibilityHint={t.tapToContinue} onPress={() => setStep(2)} style={{ flex: 1, backgroundColor: colour.grey.bg, paddingTop: space.xxl * 2, paddingHorizontal: space.xl, gap: space.md }}>
        <Pill label={t.yourGoal} />
        <Text style={{ textAlign: 'center', fontFamily: font.bold, fontSize: 28, color: colour.black }}>{say(t.revealOne, view)}</Text>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <SamCanvas testID="reveal-goal-sam" state={stateOf(look, 30, 'goal')} height={samHeight} />
        </View>
        {view.birth.filled.slice(0, 3).map((f) => (
          <Text key={f.card} style={{ textAlign: 'center', fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>
            {say(t.filledLine, view, { card: cardWord(f.card), option: f.option })}
          </Text>
        ))}
        <Text style={{ textAlign: 'center', fontFamily: font.regular, fontSize: 12, color: colour.grey.text3, paddingBottom: space.xl }}>{t.tapToContinue}</Text>
      </Pressable>
    );
  }

  if (step === 2) {
    return (
      <Pressable testID="reveal-2" accessibilityRole="button" accessibilityLabel={say(t.revealTwo, view)} accessibilityHint={t.tapToContinue} onPress={() => setStep(3)} style={{ flex: 1, backgroundColor: colour.black }}>
        <Image source={ROOM} resizeMode="cover" style={{ position: 'absolute', width: '100%', height: '100%' }} />
        <View style={{ paddingTop: space.xxl * 2, paddingHorizontal: space.xl, gap: space.md }}>
          <Pill label={t.day0} dark />
          <Text style={{ textAlign: 'center', fontFamily: font.bold, fontSize: 28, color: colour.white, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 6 }}>{say(t.revealTwo, view)}</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <SamCanvas testID="reveal-day0-sam" state={stateOf(look, 0, 'd0')} height={samHeight} />
        </View>
      </Pressable>
    );
  }

  const share = () => void device.share(say(t.shareBirthMessage, view, { group: view.groupName, link: view.inviteLink }));
  return (
    <Page
      testID="reveal-3"
      title={say(t.revealThree, view)}
      subtitle={say(t.lookingAfter, view)}
      footer={
        <>
          <Button
            testID="reveal-meet"
            label={say(t.meet, view)}
            onPress={() => {
              if (leaving.current) return;
              leaving.current = true;
              void run(() => api.revealSeen(groupId));
              nav.replace({ name: 'promise', groupId });
            }}
          />
          <Button testID="reveal-share" kind="secondary" label={say(t.shareBirth, view)} onPress={share} />
        </>
      }
    >
      {view.members.map((m) => (
        <View key={m.userId} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colour.grey.line }}>
          <InitialCircle letter={m.initial} />
          <Text style={{ fontFamily: font.semibold, fontSize: 16, color: colour.black }}>{m.nickname}</Text>
        </View>
      ))}
      <View style={{ alignItems: 'center', paddingTop: space.md }}>
        <SamCanvas state={stateOf(look, 0, 'd0b')} height={Math.min(260, height * 0.3)} />
      </View>
    </Page>
  );
}

const RING = 2000;
const SIZE = 118;
const STROKE = 10;
const r = (SIZE - STROKE) / 2;
const CIRCLE = `M ${SIZE / 2} ${STROKE / 2} A ${r} ${r} 0 1 1 ${SIZE / 2 - 0.01} ${STROKE / 2}`;
const HEART = 'M12 21 C12 21 3 14.5 3 8.5 C3 5.5 5.3 3.5 8 3.5 C9.8 3.5 11.2 4.5 12 5.8 C12.8 4.5 14.2 3.5 16 3.5 C18.7 3.5 21 5.5 21 8.5 C21 14.5 12 21 12 21 Z';

/**
 * The promise (01 Flow 2 screen 10; Grumani-promise.png): hold the button for about 2 seconds while a ring fills and
 * the phone buzzes harder; letting go early empties it. No skip, no points, once per person per Grumani.
 */
export function PromiseScreen({ groupId }: { groupId: string }) {
  const nav = useNavigation();
  const { api, device } = useAppServices();
  const { view, run, failed, refresh } = useBuild(groupId);
  const [progress, setProgress] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);
  const [holding, setHolding] = useState(false);
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const started = useRef(0);
  const buzzed = useRef(0);

  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  function pressIn() {
    if (done) return;
    setProblem(null);
    setHolding(true);
    started.current = systemClock.now().getTime();
    buzzed.current = 0;
    device.buzz?.('light');
    stop();
    timer.current = setInterval(() => {
      const p = Math.min(1, (systemClock.now().getTime() - started.current) / RING);
      setProgress(p);
      if (p > 0.5 && buzzed.current < 1) {
        buzzed.current = 1;
        device.buzz?.('medium');
      }
      if (p >= 1) {
        stop();
        device.buzz?.('heavy');
        setDone(true);
        setHolding(false);
        void run(() => api.promise(groupId)).then((r) => {
          // Not saved (no connection): stay here with the ring empty so they can hold again. Never pretend it saved.
          if (!r.ok) {
            setDone(false);
            setProgress(0);
            setProblem(`${config.resilience.errorTitle} ${config.resilience.errorAction}`);
            return;
          }
          setTimeout(() => {
            nav.refreshMe();
            if (nav.home) nav.home();
            else nav.reset();
          }, 1000);
        });
      }
    }, 40);
  }
  function pressOut() {
    if (done) return;
    stop();
    setHolding(false);
    setProgress(0);
  }

  if (!view || !view.birth) return <Waiting testID="promise" failed={failed} retry={() => void refresh()} />;
  return (
    <View testID="promise" style={{ flex: 1, backgroundColor: colour.grey.bg, alignItems: 'center', paddingTop: space.xxl * 2, paddingHorizontal: space.xl, gap: space.md }}>
      <Text style={{ fontFamily: font.semibold, fontSize: 12, letterSpacing: 1.2, color: colour.grey.text2 }}>{view.groupName.toLocaleUpperCase()}</Text>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <SamCanvas state={stateOf(view.birth.look, 0, 'promise')} height={300} />
      </View>
      <Text style={{ textAlign: 'center', fontFamily: font.bold, fontSize: 22, color: colour.black }}>{say(t.promiseTitle, view)}</Text>
      <Text style={{ textAlign: 'center', fontFamily: font.regular, fontSize: 16, color: colour.grey.text2 }}>{say(t.promiseLine, view)}</Text>
      <Pressable
        testID="promise-hold"
        accessibilityRole="button"
        accessibilityLabel={t.hold}
        onPressIn={pressIn}
        onPressOut={pressOut}
        style={{ width: SIZE, height: SIZE, marginTop: space.lg, alignItems: 'center', justifyContent: 'center' }}
      >
        {done ? (
          <View style={{ width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: colour.black, alignItems: 'center', justifyContent: 'center' }}>
            <Canvas style={{ width: 30, height: 30 }}>
              <Path path={HEART} color={colour.white} transform={[{ scale: 30 / 24 }]} />
            </Canvas>
          </View>
        ) : (
          <>
            <Canvas style={{ position: 'absolute', width: SIZE, height: SIZE }}>
              <Path path={CIRCLE} style="stroke" strokeWidth={STROKE} color={colour.grey.line} />
              <Path path={CIRCLE} style="stroke" strokeWidth={STROKE} strokeCap="round" color={colour.black} start={0} end={progress} />
            </Canvas>
            <View style={{ width: SIZE - STROKE * 2 - 8, height: SIZE - STROKE * 2 - 8, borderRadius: SIZE, backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center' }}>
              {holding ? <Text style={{ textAlign: 'center', fontFamily: font.bold, fontSize: 15, color: colour.black }}>{t.keepHolding}</Text> : null}
            </View>
          </>
        )}
      </Pressable>
      <Text testID="promise-label" style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2, paddingBottom: space.xxl }}>
        {problem ?? (done ? t.promised : t.hold)}
      </Text>
    </View>
  );
}

/**
 * A grumani.app/i/CODE link opened on a phone with the app (01 Flow 4 screen 1; Grumani-onboarding-invited.png).
 * Someone already in the group goes straight to where they belong (the board, the reveal or Home).
 */
export function InvitedScreen({ code }: { code: string }) {
  const nav = useNavigation();
  const { api } = useAppServices();
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof api.invite>> | null>(null);
  const [failed, setFailed] = useState(false);
  const { width } = useWindowDimensions();

  useEffect(() => {
    let stop = false;
    (async () => {
      try {
        const mine = await api.redeem({ code });
        if (stop) return;
        if (mine.result === 'joined' && mine.alreadyMember) return nav.replace({ name: 'buildEntry', groupId: mine.groupId });
        if (mine.result === 'refused' && mine.reason !== 'full' && mine.reason !== 'not_found') return nav.replace({ name: 'refused', reason: mine.reason, groupName: mine.groupName });
        const p = await api.invite(code);
        if (stop) return;
        if (p.result === 'full') return nav.replace({ name: 'refused', reason: 'full', groupName: p.groupName });
        if (p.result === 'link_changed') return nav.replace({ name: 'refused', reason: 'link_changed', groupName: null });
        if (p.result === 'group_deleted') return nav.replace({ name: 'refused', reason: 'group_deleted', groupName: null });
        if (p.result === 'not_found') return nav.replace({ name: 'refused', reason: 'not_found', groupName: null });
        setPreview(p);
      } catch {
        if (!stop) setFailed(true);
      }
    })();
    return () => {
      stop = true;
    };
  }, [api, code, nav]);

  if (failed) {
    return (
      <Page testID="invited" onBack={nav.back} title={messages.code.notFound}>
        <Button label={messages.refused.ok} onPress={nav.back} />
      </Page>
    );
  }
  if (!preview) return <Waiting testID="invited" />;
  const view = { base: preview.base, name: preview.name ?? messages.me.defaultName };
  const goJoin = () => nav.replace({ name: 'joinNickname', code, groupName: preview.groupName ?? '' });

  if (preview.result === 'born') {
    return (
      <Page testID="invited-born" onBack={nav.back} footer={<Button testID="invited-join" label={t.joinGroup} onPress={goJoin} />}>
        <View style={{ backgroundColor: colour.grey.bg, borderRadius: radius.lg + 4, alignItems: 'center', paddingVertical: space.md }}>
          <SamCanvas state={stateOf({ base: preview.base ?? 'm', tone: 3, ey: 1, ecol: 0, br: 2, no: 2, mo: 1, style: 'Quiff', hcol: 1, top: 'Hoodie', bottom: 'Joggers', shoes: 'White trainers', hat: 'None', acc: 'None' }, 0, 'born')} height={width * 0.8} />
        </View>
        <Text style={{ textAlign: 'center', fontFamily: font.bold, fontSize: 28, color: colour.black }}>{say(t.bornTitle, view)}</Text>
        <Text style={{ textAlign: 'center', fontFamily: font.regular, fontSize: 15, color: colour.grey.text2 }}>{say(t.bornLine, view, { group: preview.groupName ?? '' })}</Text>
      </Page>
    );
  }

  const time = preview.endsAt ? timeLeft(preview.endsAt, new Date(preview.serverTime)) : '';
  return (
    <Page
      testID="invited-open"
      onBack={nav.back}
      title={fill(t.invitedTitle, { nickname: preview.creatorNickname ?? '' })}
      footer={
        <>
          <Button testID="invited-build" label={t.letsBuild} onPress={goJoin} />
          <Text style={{ textAlign: 'center', fontFamily: font.regular, fontSize: 12, color: colour.grey.text2 }}>{t.agree}</Text>
        </>
      }
    >
      <View style={{ backgroundColor: colour.limeTint, borderRadius: radius.lg + 4, alignItems: 'center', paddingVertical: space.md }}>
        <SamCanvas state={stateOf({ base: preview.base ?? 'm', tone: 3, ey: 1, ecol: 0, br: 2, no: 2, mo: 1, style: 'Quiff', hcol: 1, top: 'White tee', bottom: 'Joggers', shoes: 'White trainers', hat: 'None', acc: 'None' }, 10, 'inv')} height={width * 0.75} silhouette={colour.black} />
        <View style={{ position: 'absolute', top: space.md, right: space.md, backgroundColor: colour.black, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 3 }}>
          <Text style={{ fontFamily: font.semibold, fontSize: 12, color: colour.lime }}>{t.revealedAtBirth}</Text>
        </View>
      </View>
      <Text style={{ fontFamily: font.semibold, fontSize: 15, color: colour.black }}>{fill(t.invitedLine, { k: preview.pickedCount, n: 12, time })}</Text>
      <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>{t.invitedSmall}</Text>
    </Page>
  );
}

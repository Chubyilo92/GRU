import { useEffect, useRef, useState } from 'react';
import { PanResponder, Pressable, Text, View } from 'react-native';
import { config, messages } from '@grumani/config';
import { colour, font, radius, space } from '@grumani/ui';
import { LineIcon } from '../../shared/icons';
import type { VoiceService } from '../../shared/services';
import { clock, soundBars } from './time';

/** One voice note plays at a time: starting another stops the one before. */
let stopPlaying: (() => void) | null = null;

/** A voice note in the chat: play or pause, a sound line and the length (Grumani-chat-m6a.png 3). */
export function VoiceBubble({ id, seconds, url, mine, voice }: { id: string; seconds: number; url: string | null; mine: boolean; voice?: VoiceService }) {
  const [at, setAt] = useState<number | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
      stop.current?.();
    },
    [],
  );
  const playing = at !== null;
  const ink = mine ? colour.white : colour.black;
  const bars = soundBars(id);
  const toggle = () => {
    if (playing) {
      stop.current?.();
      return;
    }
    if (!url || !voice) return;
    stopPlaying?.();
    setAt(0);
    const end = voice.play(url, ({ seconds: s, done }) => {
      if (!alive.current) return;
      if (done) finish();
      else setAt(s);
    });
    const finish = () => {
      end();
      if (stopPlaying === finish) stopPlaying = null;
      stop.current = null;
      if (alive.current) setAt(null);
    };
    stop.current = finish;
    stopPlaying = finish;
  };
  const heard = playing && seconds > 0 ? Math.min(1, (at ?? 0) / seconds) : 0;
  return (
    <View testID={`voice-${id}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minWidth: 220 }}>
      <Pressable testID={`voice-play-${id}`} accessibilityRole="button" accessibilityLabel={playing ? 'Pause' : 'Play'} accessibilityState={{ disabled: !url || !voice }} onPress={toggle} hitSlop={8} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: mine ? colour.white : colour.black, alignItems: 'center', justifyContent: 'center', opacity: url && voice ? 1 : 0.4 }}>
        <LineIcon name={playing ? 'pause' : 'play'} filled size={16} tint={mine ? colour.black : colour.white} />
      </Pressable>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 2, height: 28 }}>
        {bars.map((h, i) => (
          <View key={i} style={{ width: 2.5, height: Math.round(6 + h * 20), borderRadius: 2, backgroundColor: ink, opacity: playing && i / bars.length < heard ? 1 : mine ? 0.55 : 0.35 }} />
        ))}
      </View>
      <Text testID={`voice-length-${id}`} style={{ fontFamily: font.medium, fontSize: 12, color: ink, opacity: 0.8, minWidth: 30, textAlign: 'right' }}>
        {clock(playing ? (at ?? 0) : seconds)}
      </Text>
    </View>
  );
}

/**
 * The microphone beside the input (Doc 2 section 5; Grumani-chat-m6a.png 4): hold to record, let go to send, slide
 * away to cancel. It stops by itself at the longest length and sends. While recording, the row shows the red dot, the
 * clock and "Slide to cancel". The phone asks for the microphone only the first time someone holds it.
 */
const CANCEL_SLIDE = 70;

export function useRecorder(voice: VoiceService | undefined, onDone: (r: { uri: string; seconds: number }) => void) {
  const [seconds, setSeconds] = useState<number | null>(null);
  const state = useRef<'idle' | 'starting' | 'recording'>('idle');
  const released = useRef<'send' | 'cancel' | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const done = useRef(onDone);
  done.current = onDone;
  const alive = useRef(true);

  const end = async (how: 'send' | 'cancel') => {
    if (!voice) return;
    if (state.current === 'starting') {
      // Let go before the phone had started (or while it was still asking for the microphone): nothing is sent.
      released.current = 'cancel';
      return;
    }
    if (state.current !== 'recording') return;
    state.current = 'idle';
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    if (alive.current) setSeconds(null);
    if (how === 'cancel') {
      await voice.cancel().catch(() => {});
      return;
    }
    const r = await voice.stop().catch(() => null);
    // Shorter than a second is a slip of the finger, not a voice note.
    if (r && r.seconds >= 1) done.current({ uri: r.uri, seconds: Math.min(config.chat.voiceNoteMaxSeconds, Math.round(r.seconds)) });
  };
  const endRef = useRef(end);
  endRef.current = end;

  const begin = async () => {
    if (!voice || state.current !== 'idle') return;
    state.current = 'starting';
    released.current = null;
    const ok = await voice.start().catch(() => false);
    if (!ok) {
      state.current = 'idle';
      return;
    }
    state.current = 'recording';
    if (released.current || !alive.current) {
      released.current = null;
      state.current = 'idle';
      await voice.cancel().catch(() => {});
      return;
    }
    let s = 0;
    setSeconds(0);
    timer.current = setInterval(() => {
      s += 1;
      if (alive.current) setSeconds(s);
      if (s >= config.chat.voiceNoteMaxSeconds) void endRef.current('send');
    }, 1000);
  };
  const beginRef = useRef(begin);
  beginRef.current = begin;

  useEffect(
    () => () => {
      alive.current = false;
      void endRef.current('cancel');
    },
    [],
  );

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => void beginRef.current(),
      onPanResponderMove: (_e, g) => {
        if (g.dx < -CANCEL_SLIDE || g.dy < -CANCEL_SLIDE) void endRef.current('cancel');
      },
      onPanResponderRelease: () => void endRef.current('send'),
      onPanResponderTerminate: () => void endRef.current('cancel'),
    }),
  ).current;

  return { seconds, handlers: pan.panHandlers, begin: () => void begin(), end: (how: 'send' | 'cancel') => void end(how) };
}

export function MicButton({ recording, handlers }: { recording: boolean; handlers: object }) {
  return (
    <View testID="chat-mic" accessibilityRole="button" accessibilityLabel={messages.chat.voiceNote} {...handlers} style={{ width: recording ? 56 : 42, height: recording ? 56 : 42, borderRadius: 28, backgroundColor: recording ? colour.black : colour.white, borderWidth: recording ? 0 : 1, borderColor: colour.grey.line, alignItems: 'center', justifyContent: 'center' }}>
      <View pointerEvents="none">
        <LineIcon name="mic" size={recording ? 24 : 20} tint={recording ? colour.white : colour.black} />
      </View>
    </View>
  );
}

export function RecordingRow({ seconds }: { seconds: number }) {
  return (
    <View testID="chat-recording" style={{ flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: colour.white, borderRadius: radius.pill, borderWidth: 1, borderColor: colour.grey.line, paddingHorizontal: space.lg, height: 44 }}>
      <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colour.red, marginRight: space.sm }} />
      <Text testID="chat-recording-clock" style={{ fontFamily: font.semibold, fontSize: 16, color: colour.black }}>
        {clock(seconds)}
      </Text>
      <View style={{ flex: 1 }} />
      <Text style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2 }}>‹ {messages.chat.slideToCancel}</Text>
    </View>
  );
}

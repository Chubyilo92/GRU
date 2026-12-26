import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { config, fill, messages } from '@grumani/config';
import type { gameOf } from '@grumani/core';
import { binSvg, dirtSvg, FOODS, foodSvg, RUBBISH, rubbishSvg, spongeSvg, sudsSvg, type SamState } from '@grumani/avatar';
import { ArtSvg, SAM_ASPECT } from '@grumani/avatar/skia';
import { Button, colour, font, radius, space } from '@grumani/ui';
import { SamLive, useCurlReady } from '../../shared/samLive';
import { useStillMotion } from '../../shared/stillMotion';
import { GameFrame } from './Frame';

/**
 * How to play (owner, 24 Dec: "games should have instructions before they start"): Sam waits in his room and one card
 * shows the move being made, says it in a line, and has one button. The game does not exist until "Play" is tapped.
 */
type Game = ReturnType<typeof gameOf>;

export function HowTo({ game, sam, width, height, room, ceiling, onPlay, onClose }: { game: Game; sam: SamState; width: number; height: number; room: number; ceiling: string; onPlay: () => void; onClose: () => void }) {
  const t = messages.games;
  const words = t.howTo[game];
  const values = { n: 3, s: config.games.brainSeconds };
  const samH = height * 0.5;
  // The gym: he already holds the weights here, and his curl is drawn while the card is read.
  const gym = game === 'gym';
  useCurlReady(sam, samH, gym, 60);
  const waiting = useMemo<SamState>(() => (gym ? { ...sam, pose: 'gym' } : sam), [sam, gym]);
  return (
    <GameFrame testID="game-howto" room={room} ceiling={ceiling} title={t.names[game]} onClose={onClose}>
      {/* He stands on the floor behind the card: his feet never show against the wall (owner, 26 Dec). */}
      <View pointerEvents="none" style={{ position: 'absolute', left: (width - samH * SAM_ASPECT) / 2, top: height * 0.17 }}>
        <SamLive state={waiting} height={samH} />
      </View>
      <View style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: space.xl, backgroundColor: colour.white, borderRadius: radius.lg + 6, padding: space.lg, gap: space.lg }}>
        <Demo game={game} sam={sam} width={width - space.lg * 4} />
        <View style={{ gap: 6 }}>
          <Text testID="howto-title" style={{ fontFamily: font.display, fontSize: 24, color: colour.black, textAlign: 'center' }}>
            {fill(words.title, values)}
          </Text>
          <Text style={{ fontFamily: font.medium, fontSize: 15, lineHeight: 21, color: colour.black, textAlign: 'center' }}>{fill(words.how, values)}</Text>
          <Text style={{ fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colour.grey.text2, textAlign: 'center' }}>{t.howToThen}</Text>
        </View>
        <Button testID="howto-play" label={t.play} onPress={onPlay} />
      </View>
    </GameFrame>
  );
}

const H = 132;

/** The move, made over and over by a fingertip, with the game's own drawings. */
function Demo({ game, sam, width }: { game: Game; sam: SamState; width: number }) {
  const still = useStillMotion();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) {
      v.setValue(0.5);
      return undefined;
    }
    v.setValue(0);
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 2600, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [v, still]);
  /** A value along the loop: pairs of [moment, value]. */
  const at = (...steps: [number, number][]) => v.interpolate({ inputRange: steps.map((s) => s[0]), outputRange: steps.map((s) => s[1]) });
  const mid = width / 2;
  const finger = (x: number, y: number, tx: Animated.AnimatedInterpolation<number> | number, ty: Animated.AnimatedInterpolation<number> | number, scale: Animated.AnimatedInterpolation<number> | number = 1) => (
    <Animated.View style={{ position: 'absolute', left: x - 14, top: y - 14, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.85)', borderWidth: 2, borderColor: colour.black, transform: [{ translateX: tx }, { translateY: ty }, { scale }] }} />
  );
  let inside: ReactNode;
  if (game === 'feed') {
    const h = 190;
    const slide = at([0, -62], [0.15, -62], [0.5, 40], [1, 40]);
    inside = (
      <>
        <Animated.View style={{ position: 'absolute', left: mid - (h * SAM_ASPECT) / 2, top: -10, transform: [{ translateX: slide }] }}>
          <SamLive state={{ ...sam, mood: 'starving' }} height={h} idle={false} />
        </Animated.View>
        <Animated.View style={{ position: 'absolute', left: mid + 40 - 14, top: 0, opacity: at([0, 1], [0.66, 1], [0.7, 0], [1, 0]), transform: [{ translateY: at([0, -30], [0.7, 52], [1, 52]) }] }}>
          <ArtSvg svg={foodSvg(FOODS[0]!)} width={28} height={28} />
        </Animated.View>
        {finger(mid, H - 18, slide, 0)}
      </>
    );
  } else if (game === 'wash') {
    const rub = at([0, -34], [0.12, 30], [0.24, -30], [0.36, 30], [0.48, -30], [0.6, 30], [0.72, 44], [1, 44]);
    const h = 460;
    inside = (
      <>
        {/* His tummy, close up. */}
        <View style={{ position: 'absolute', left: mid - (h * SAM_ASPECT) / 2, top: H / 2 - h * 0.6 }}>
          <SamLive state={sam} height={h} idle={false} />
        </View>
        <Animated.View style={{ position: 'absolute', left: mid - 44, top: H / 2 - 33, opacity: at([0, 1], [0.6, 0], [0.94, 0], [1, 1]) }}>
          <ArtSvg svg={dirtSvg()} width={88} height={66} />
        </Animated.View>
        <Animated.View style={{ position: 'absolute', left: mid - 48, top: H / 2 - 35, opacity: at([0, 0], [0.3, 1], [0.62, 1], [0.8, 0], [1, 0]) }}>
          <ArtSvg svg={sudsSvg()} width={96} height={70} />
        </Animated.View>
        <Animated.View style={{ position: 'absolute', left: mid - 36, top: H / 2 - 25, transform: [{ translateX: rub }] }}>
          <ArtSvg svg={spongeSvg()} width={72} height={50} />
        </Animated.View>
        {finger(mid, H / 2 + 4, rub, 0)}
      </>
    );
  } else if (game === 'gym') {
    const bar = width - space.lg * 2;
    const zone = config.games.gymZoneWidth;
    inside = (
      <View style={{ position: 'absolute', left: space.lg, right: space.lg, top: 22, gap: 14, alignItems: 'center' }}>
        <View style={{ width: bar, height: 30, borderRadius: radius.md, backgroundColor: colour.white, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', left: bar * (0.5 - zone / 2), width: bar * zone, top: 0, bottom: 0, backgroundColor: colour.lime }} />
          <Animated.View style={{ position: 'absolute', left: 0, top: 4, bottom: 4, width: 8, borderRadius: 4, backgroundColor: colour.black, transform: [{ translateX: at([0, 0], [0.45, bar / 2 - 4], [0.62, bar / 2 - 4], [1, bar - 8]) }] }} />
        </View>
        <Animated.View style={{ width: 120, height: 44, borderRadius: radius.md, backgroundColor: colour.black, alignItems: 'center', justifyContent: 'center', transform: [{ scale: at([0, 1], [0.42, 1], [0.47, 0.93], [0.58, 1], [1, 1]) }] }}>
          <Text style={{ fontFamily: font.bold, fontSize: 15, color: colour.white }}>{messages.games.lift}</Text>
        </Animated.View>
        {finger(bar / 2 + 42, 78, 0, at([0, 14], [0.4, 0], [0.62, 0], [0.8, 14], [1, 14]), at([0, 1], [0.42, 1], [0.47, 0.8], [0.58, 1], [1, 1]))}
      </View>
    );
  } else if (game === 'brain') {
    const w = 74;
    inside = (
      <View style={{ position: 'absolute', left: 0, right: 0, top: 14, alignItems: 'center', gap: 12 }}>
        <Text style={{ fontFamily: font.display, fontSize: 26, color: colour.black }}>6 + 7</Text>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {['12', '13', '15'].map((c, i) => (
            <View key={c} style={{ width: w, height: 46, borderRadius: radius.md, backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {i === 1 ? <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: colour.lime, opacity: at([0, 0], [0.44, 0], [0.48, 1], [0.94, 1], [1, 0]) }} /> : null}
              <Text style={{ fontFamily: font.bold, fontSize: 18, color: colour.black }}>{c}</Text>
            </View>
          ))}
        </View>
        {finger(mid + 22, 82, at([0, 50], [0.4, 0], [1, 0]), at([0, 24], [0.4, 0], [1, 0]), at([0, 1], [0.4, 1], [0.46, 0.8], [0.56, 1], [1, 1]))}
      </View>
    );
  } else {
    const y0 = H - 26;
    inside = (
      <>
        <View style={{ position: 'absolute', left: mid + 34, top: 30 }}>
          <ArtSvg svg={binSvg()} width={54} height={66} />
        </View>
        <Animated.View style={{ position: 'absolute', left: mid - 60 - 20, top: y0 - 14, opacity: at([0, 1], [0.7, 1], [0.74, 0], [0.96, 0], [1, 1]), transform: [{ translateX: at([0, 0], [0.25, 10], [0.72, 121], [1, 121]) }, { translateY: at([0, 0], [0.25, -34], [0.4, -78], [0.5, -88], [0.6, -84], [0.72, -62], [1, -62]) }, { scale: at([0, 1], [0.25, 1], [0.72, 0.65], [1, 0.65]) }] }}>
          <ArtSvg svg={rubbishSvg(RUBBISH[0]!, 0)} width={40} height={28} />
        </Animated.View>
        {finger(mid - 60, y0, at([0, 0], [0.25, 10], [1, 10]), at([0, 0], [0.25, -38], [1, -38]))}
      </>
    );
  }
  return (
    <View testID="howto-demo" pointerEvents="none" style={{ height: H, borderRadius: radius.lg, backgroundColor: colour.grey.bg, overflow: 'hidden' }}>
      {inside}
    </View>
  );
}

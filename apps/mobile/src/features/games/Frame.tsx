import type { ReactNode } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { messages } from '@grumani/config';
import { colour, font, radius, Sheet, space, Button } from '@grumani/ui';

/**
 * Every game uses one frame (GRUMANI 4; Grumani-games.png): Sam in his room, the close top left, the game's name in
 * the middle, a timer or count top right, and chips under it. The close asks "Leave the game?" (02 section 8b).
 */
export function GameFrame({
  room,
  ceiling,
  title,
  right,
  chips,
  onClose,
  dim,
  children,
  testID,
}: {
  room: number;
  ceiling: string;
  title: string;
  right?: ReactNode;
  chips?: ReactNode;
  onClose: () => void;
  dim?: boolean;
  children?: ReactNode;
  testID?: string;
}) {
  return (
    <View testID={testID} style={{ flex: 1, backgroundColor: ceiling, overflow: 'hidden' }}>
      <Image source={room} resizeMode="cover" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, width: '100%', height: '100%', opacity: dim ? 0.7 : 1 }} />
      {children}
      <View style={{ position: 'absolute', left: space.lg, right: space.lg, top: space.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable testID="game-close" accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={10} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: font.semibold, fontSize: 18, color: colour.black, marginTop: -2 }}>×</Text>
        </Pressable>
        <View style={{ backgroundColor: colour.white, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 6 }}>
          <Text testID="game-title" style={{ fontFamily: font.bold, fontSize: 14, color: colour.black }}>
            {title}
          </Text>
        </View>
        <View style={{ minWidth: 34, alignItems: 'flex-end' }}>{right}</View>
      </View>
      {chips ? <View style={{ position: 'absolute', left: 0, right: 0, top: space.md + 44, flexDirection: 'row', justifyContent: 'center', gap: space.sm }}>{chips}</View> : null}
    </View>
  );
}

export function Chip({ text, tone = 'white', testID }: { text: string; tone?: 'white' | 'lime' | 'black'; testID?: string }) {
  const bg = tone === 'lime' ? colour.lime : tone === 'black' ? colour.black : colour.white;
  const fg = tone === 'black' ? colour.lime : colour.black;
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text testID={testID} style={{ fontFamily: font.bold, fontSize: 12, color: fg }}>
        {text}
      </Text>
    </View>
  );
}

/** The top-right pill: a ring that empties with the time left, and the seconds. Red in the last 10 seconds. */
export function TimerPill({ seconds, total, testID }: { seconds: number; total: number; testID?: string }) {
  const s = Math.max(0, Math.ceil(seconds));
  const late = s <= 10;
  const k = total > 0 ? Math.max(0, Math.min(1, seconds / total)) : 0;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colour.white, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 6 }}>
      <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 2.5, borderColor: late ? colour.red : colour.black, borderRightColor: k < 0.75 ? colour.grey.chip : late ? colour.red : colour.black, borderBottomColor: k < 0.5 ? colour.grey.chip : late ? colour.red : colour.black, borderLeftColor: k < 0.25 ? colour.grey.chip : late ? colour.red : colour.black }} />
      <Text testID={testID} style={{ fontFamily: font.bold, fontSize: 14, color: late ? colour.red : colour.black }}>
        0:{String(s).padStart(2, '0')}
      </Text>
    </View>
  );
}

export function CountPill({ text, testID }: { text: string; testID?: string }) {
  return (
    <View style={{ backgroundColor: colour.white, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 6 }}>
      <Text testID={testID} style={{ fontFamily: font.bold, fontSize: 14, color: colour.black }}>
        {text}
      </Text>
    </View>
  );
}

/** "Leave the game?" (02 section 3.2): before the first scoring move the go is not used up; after it, the score counts. */
export function LeaveSheet({ visible, scored, onKeep, onLeave }: { visible: boolean; scored: boolean; onKeep: () => void; onLeave: () => void }) {
  const t = messages.games;
  return (
    <Sheet visible={visible} title={t.leaveTitle} body={scored ? t.leaveCounts : t.leaveNotUsed} onDismiss={onKeep} testID="leave-sheet">
      <Button testID="leave-keep" label={t.keepPlaying} onPress={onKeep} />
      <Button testID="leave-go" kind="secondary" label={t.leave} onPress={onLeave} />
    </Sheet>
  );
}


import { Pressable, ScrollView, Text, View } from 'react-native';
import { config, messages } from '@grumani/config';
import type { CareView } from '@grumani/api';
import { SamCanvas } from '@grumani/avatar/skia';
import { Button, colour, font, InitialCircle, radius, Sheet, space } from '@grumani/ui';
import { cachedCare } from './care';
import { useMe } from './me';
import { useNavigation } from './navigation';
import { samStateOf } from './scene';

/**
 * The switcher (02 section 2), M4b: top left of Home and the Shop, Sam's face, his name and a small dot when this person has a job
 * waiting. Tapping it opens the Grumani sheet: the person's Grumanis (the Me list), then "New Grumani +200".
 */
function Face({ view, size }: { view: CareView; size: number }) {
  // His head, cut from his own drawing: the drawing is scaled so the head fills the circle.
  const h = size * 3.4;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: colour.grey.chip }}>
      <View style={{ position: 'absolute', left: (size - (h * 420) / 640) / 2, top: -h * 0.1 }}>
        <SamCanvas state={{ ...samStateOf(view), mood: undefined, id: 'face' }} height={h} />
      </View>
    </View>
  );
}

const needsMe = (v: CareView | null) => !!v && v.day.phase !== 'early' && v.jobs.some((j) => j.isMine && j.state === 'assigned');

export function SwitcherPill({ view, onPress }: { view: CareView; onPress: () => void }) {
  return (
    <Pressable testID="home-switcher" accessibilityRole="button" accessibilityLabel={view.name} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colour.white, borderRadius: radius.pill, paddingLeft: 4, paddingRight: 12, paddingVertical: 4 }}>
      <Face view={view} size={28} />
      <Text testID="home-name" style={{ fontFamily: font.bold, fontSize: 15, color: colour.black }}>
        {view.name}
      </Text>
      <Text style={{ fontFamily: font.regular, fontSize: 11, color: colour.grey.text3 }}>▾</Text>
      {needsMe(view) ? <View testID="home-switcher-dot" style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colour.red }} /> : null}
    </Pressable>
  );
}

export function SwitcherSheet({ visible, current, onClose, onPick }: { visible: boolean; current: string; onClose: () => void; /** The Shop: show that Grumani here instead of going Home. */ onPick?: (groupId: string) => void }) {
  const { me } = useMe();
  const nav = useNavigation();
  const groups = me?.groups ?? [];
  const atLimit = groups.length >= config.groups.maxGroupsPerPerson;
  // Grumanis needing this person first, then the rest in the Me order (most recent first).
  const order = [...groups].sort((a, b) => Number(needsMe(cachedCare(b.id))) - Number(needsMe(cachedCare(a.id))));
  return (
    <Sheet visible={visible} onClose={onClose} testID="switcher-sheet">
      <ScrollView style={{ maxHeight: 5 * 64 }}>
        {order.map((g) => {
          const v = cachedCare(g.id);
          return (
            <Pressable
              key={g.id}
              testID={`switcher-row-${g.name}`}
              accessibilityRole="button"
              onPress={() => {
                onClose();
                if (g.state === 'building') nav.open({ name: 'buildEntry', groupId: g.id });
                else if (onPick) onPick(g.id);
                else nav.home?.(g.id);
              }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: colour.grey.line, backgroundColor: g.id === current ? colour.grey.bg : 'transparent', borderRadius: radius.sm }}
            >
              {v ? <Face view={v} size={44} /> : <InitialCircle letter={([...g.name.trim()][0] ?? '?').toLocaleUpperCase()} size={44} />}
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: font.semibold, fontSize: 16, color: colour.black }}>{g.mascotName ?? g.name}</Text>
                <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>
                  {g.name}
                  {g.state === 'building' ? ` · ${messages.group.building}` : v ? ` · Day ${v.sam.day}` : ''}
                </Text>
              </View>
              {needsMe(v) ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colour.red }} /> : null}
            </Pressable>
          );
        })}
      </ScrollView>
      <Button
        testID="switcher-new"
        label={messages.me.newGrumani}
        disabled={atLimit}
        onPress={() => {
          onClose();
          nav.open({ name: 'createGroup' });
        }}
        right={<Text style={{ fontFamily: font.bold, fontSize: 16, color: colour.lime }}>{messages.me.bonus}</Text>}
      />
    </Sheet>
  );
}

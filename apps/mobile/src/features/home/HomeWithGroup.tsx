import { Image, Pressable, Text, View } from 'react-native';
import { messages } from '@grumani/config';
import type { Me } from '@grumani/api';
import { Button, colour, font, space } from '@grumani/ui';
import { useNavigation } from '../../shared/navigation';

// eslint-disable-next-line @typescript-eslint/no-require-imports -- React Native bundles pictures through require
const ROOM = require('../../../assets/rooms/room-messy.webp') as number;

/**
 * Home for someone in a group, until the real Home arrives in M4 (owner, 16 Dec: no more "0.1.0" placeholder).
 * The messy room fills the top half, as on the empty Home; under it the most recent group and a button that
 * opens its group sheet. No numbers, jobs or Sam yet: those are M3 and M4.
 */
export function HomeWithGroup({ group }: { group: Me['groups'][number] }) {
  const nav = useNavigation();
  return (
    <View testID="home-with-group" style={{ flex: 1, backgroundColor: colour.white }}>
      <Image testID="home-room" source={ROOM} resizeMode="cover" style={{ width: '100%', flex: 1 }} />
      <View style={{ flex: 1, marginTop: -28, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colour.white, padding: space.xl, gap: space.md }}>
        {/* The group line: tap → the Group sheet (02 section 4: members, invite, leave, delete). */}
        <Pressable testID="home-group-line" accessibilityRole="button" accessibilityLabel={group.name} onPress={() => nav.open({ name: 'group', groupId: group.id })} style={{ gap: space.xs }}>
          <Text style={{ fontFamily: font.display, fontSize: 24, color: colour.black, textAlign: 'center' }}>{group.name}</Text>
          <Text style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2, textAlign: 'center' }}>
            {group.mascotName ?? messages.me.defaultName}{group.state === 'building' ? ` · ${messages.group.building}` : ''}
          </Text>
        </Pressable>
        <Button testID="home-open-group" label={group.state === 'building' ? messages.group.continueBuilding : messages.home.openGroup} onPress={() => nav.open(group.state === 'building' ? { name: 'buildEntry', groupId: group.id } : { name: 'group', groupId: group.id })} />
      </View>
    </View>
  );
}

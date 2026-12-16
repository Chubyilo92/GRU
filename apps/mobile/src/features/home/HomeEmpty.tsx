import { Image, Text, View } from 'react-native';
import { messages } from '@grumani/config';
import { Button, colour, font, space } from '@grumani/ui';
import { useNavigation } from '../../shared/navigation';

// eslint-disable-next-line @typescript-eslint/no-require-imports -- React Native bundles pictures through require
const ROOM = require('../../../assets/rooms/room-messy.webp') as number;

/**
 * Home with no Grumani at all (Grumani-sheets.png screen 1; 02 section 13): the messy, empty room fills the top half (owner, 16 Dec: messed up, not clean),
 * then "No Grumani yet", "Start a Grumani +200" and "Have a link? Open it to join." The room is the design's
 * own picture (design/screens/room_messy.png); the live, drawn room arrives in M6.
 */
export function HomeEmpty() {
  const nav = useNavigation();
  const t = messages.home;
  return (
    <View testID="home-empty" style={{ flex: 1, backgroundColor: colour.white }}>
      <Image testID="home-empty-room" source={ROOM} resizeMode="cover" style={{ width: '100%', flex: 1 }} />
      <View style={{ flex: 1, marginTop: -28, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colour.white, padding: space.xl, gap: space.lg }}>
        <Text style={{ fontFamily: font.display, fontSize: 24, color: colour.black, textAlign: 'center' }}>{t.noGrumani}</Text>
        <Button
          testID="home-start"
          label={t.start}
          onPress={() => nav.open({ name: 'createGroup' })}
          right={<Text style={{ fontFamily: font.bold, fontSize: 16, color: colour.lime }}>{messages.me.bonus}</Text>}
        />
        <Text style={{ fontFamily: font.medium, fontSize: 14, color: colour.black, textAlign: 'center' }}>{t.haveLink}</Text>
      </View>
    </View>
  );
}

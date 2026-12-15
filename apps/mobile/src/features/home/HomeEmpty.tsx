import { Text, View } from 'react-native';
import { messages } from '@grumani/config';
import { Button, colour, font, Logo, space } from '@grumani/ui';
import { useNavigation } from '../../shared/navigation';

/**
 * Home with no Grumani at all (Grumani-sheets.png screen 1; 02 section 13): "No Grumani yet", "Start a Grumani +200"
 * and "Have a link? Open it to join." The empty room picture arrives with the room (M6b); Home itself is M4b.
 */
export function HomeEmpty() {
  const nav = useNavigation();
  const t = messages.home;
  return (
    <View testID="home-empty" style={{ flex: 1, backgroundColor: colour.white }}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colour.grey.bg }}>
        <Logo size={36} />
      </View>
      <View style={{ flex: 1, padding: space.xl, gap: space.lg, alignItems: 'stretch' }}>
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

import { Text, View } from 'react-native';
import { messages } from '@grumani/config';
import { Button, colour, font, Logo, space } from '@grumani/ui';

/**
 * The app's first screen (design/screens/Grumani-arrival.png screen 1; 01 section 3b.1): two equal buttons, the age
 * line (01 section 1.2), and two small links for people who backed up before or built on the web.
 * Any button counts as "By continuing you confirm you're 13 or older". If the store's age signal says the person
 * is under 13, the buttons are not offered (TECH-COMPLIANCE 4b).
 */
export function StartScreen({
  tooYoung,
  onStartNew,
  onInvited,
  onRestore,
  onWebCode,
}: {
  tooYoung?: boolean;
  onStartNew: () => void;
  onInvited: () => void;
  onRestore: () => void;
  onWebCode: () => void;
}) {
  const t = messages.start;
  return (
    <View testID="start-screen" style={{ flex: 1, backgroundColor: colour.white, paddingHorizontal: space.xl, paddingTop: space.xxl * 2, paddingBottom: space.xl }}>
      <View style={{ alignItems: 'center', gap: space.lg }}>
        <Logo size={52} />
        <Text style={{ fontFamily: font.bold, fontSize: 24, color: colour.black, textAlign: 'center' }}>{t.headline}</Text>
        <Text style={{ fontFamily: font.regular, fontSize: 15, color: colour.grey.text2, textAlign: 'center' }}>{t.line}</Text>
      </View>
      <View style={{ flex: 1 }} />
      {tooYoung ? (
        <Text testID="start-too-young" style={{ fontFamily: font.medium, fontSize: 16, color: colour.black, textAlign: 'center', marginBottom: space.xl }}>
          {t.tooYoung}
        </Text>
      ) : (
        <View style={{ gap: space.md }}>
          <Button testID="start-new" label={t.startNew} onPress={onStartNew} />
          <Button testID="start-invited" label={t.invited} kind="secondary" onPress={onInvited} />
          <Text style={{ fontFamily: font.regular, fontSize: 12, color: colour.grey.text2, textAlign: 'center' }}>{t.ageLine}</Text>
          <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2, textAlign: 'center', marginTop: space.sm }}>
            {t.backedUpPrefix}{' '}
            <Text testID="start-restore" accessibilityRole="link" onPress={onRestore} style={{ fontFamily: font.semibold, color: colour.black }}>
              {t.backedUpLink}
            </Text>
          </Text>
          <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2, textAlign: 'center' }}>
            {t.webPrefix}{' '}
            <Text testID="start-web-code" accessibilityRole="link" onPress={onWebCode} style={{ fontFamily: font.semibold, color: colour.black }}>
              {t.webLink}
            </Text>
          </Text>
        </View>
      )}
    </View>
  );
}

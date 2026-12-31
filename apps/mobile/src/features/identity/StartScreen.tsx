import { useState } from 'react';
import { Image, Text, View } from 'react-native';
import { config, messages } from '@grumani/config';
import { SamFallback } from '@grumani/avatar/skia';
import { Button, colour, font, Logo, space } from '@grumani/ui';
import { useAppServices } from '../../shared/services';

// eslint-disable-next-line @typescript-eslint/no-require-imports -- React Native bundles pictures through require
const ROOM = require('../../../assets/rooms/room-day0.webp') as number;
const LOGO_SPACE = 64 + 52 + 12; // top gap, the logo, a gap
const SAM_FLOOR = 34; // feet stay above the card's rounded edge

/**
 * The app's first screen. Look: Grumani-onboarding-1.png screen 1 (the rock-bottom room fills the top, a white card
 * below); buttons: Grumani-arrival.png screen 1 and 01 section 3b.1 (two equal buttons and two small links).
 * Owner, 16 Dec (option A of three): both the boy and the girl Grumani stand in the rock-bottom room, at day 0; the logo sits on a white pill so it reads on the busy room. Sam is drawn only from the bundled
 * day-0 pictures (renderSam's own output), never redrawn.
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
  const { device } = useAppServices();
  // The Grumanis fill the room above the card on any phone: measured, never cut off by the card or the logo.
  const [roomHeight, setRoomHeight] = useState(0);
  const samHeight = Math.max(120, Math.min(260, roomHeight - LOGO_SPACE - SAM_FLOOR));
  return (
    <View testID="start-screen" style={{ flex: 1, backgroundColor: colour.white }}>
      <View testID="start-room-area" style={{ flex: 1, overflow: 'hidden' }} onLayout={(e) => setRoomHeight(e.nativeEvent.layout.height)}>
        <Image testID="start-room" source={ROOM} resizeMode="cover" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} />
        <View style={{ alignSelf: 'center', marginTop: 64, backgroundColor: colour.white, borderRadius: 20, paddingHorizontal: space.lg, paddingVertical: space.xs }}>
          <Logo size={36} />
        </View>
        {roomHeight > 0 ? (
          <View testID="start-sams" style={{ position: 'absolute', left: 0, right: 0, bottom: SAM_FLOOR, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end' }}>
            <SamFallback testID="start-sam-boy" base="m" day={0} height={samHeight} />
            <View style={{ marginLeft: -samHeight * 0.15 }}>
              <SamFallback testID="start-sam-girl" base="f" day={0} height={samHeight} />
            </View>
          </View>
        ) : null}
      </View>
      <View style={{ marginTop: -28, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colour.white, paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: space.xl, gap: space.md }}>
        <Text style={{ fontFamily: font.display, fontSize: 28, lineHeight: 32, color: colour.black }}>{t.headline}</Text>
        <Text style={{ fontFamily: font.regular, fontSize: 15, color: colour.grey.text2 }}>{t.line}</Text>
        {tooYoung ? (
          <Text testID="start-too-young" style={{ fontFamily: font.medium, fontSize: 16, color: colour.black, textAlign: 'center', marginVertical: space.lg }}>
            {t.tooYoung}
          </Text>
        ) : (
          <View style={{ gap: space.md, marginTop: space.xs }}>
            <Button testID="start-new" label={t.startNew} onPress={onStartNew} />
            <Button testID="start-invited" label={t.invited} kind="secondary" onPress={onInvited} />
            {/* "Terms" and "Privacy Policy" open the pages (owner, 30 Dec; GRUMANI 12: "both linked"). */}
            <Text testID="start-age-line" style={{ fontFamily: font.regular, fontSize: 12, color: colour.grey.text2, textAlign: 'center' }}>
              {t.ageLine.split(/(Terms|Privacy Policy)/).map((part, i) =>
                part === 'Terms' || part === 'Privacy Policy' ? (
                  <Text key={i} testID={part === 'Terms' ? 'start-terms' : 'start-privacy'} accessibilityRole="link" onPress={() => void device.openPage?.(part === 'Terms' ? config.links.terms : config.links.privacy)} style={{ fontFamily: font.semibold, color: colour.black, textDecorationLine: 'underline' }}>
                    {part}
                  </Text>
                ) : (
                  part
                ),
              )}
            </Text>
            <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2, textAlign: 'center' }}>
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
    </View>
  );
}

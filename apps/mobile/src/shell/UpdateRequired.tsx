import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { config, fill, messages } from '@grumani/config';
import { mustUpdate } from '@grumani/core';
import { Button, colour, font, Logo, space } from '@grumani/ui';
import { useAppServices } from '../shared/services';

/**
 * The forced update (M7; Grumani-new-screens.png screen 2): when the server says this app version is too old, this
 * covers everything, with one button and no way to dismiss. The number lives on the server, so a wrong one is undone
 * there without a new build; if the server cannot be asked, nobody is held back.
 */
export function UpdateRequired() {
  const { api, device } = useAppServices();
  const [old, setOld] = useState(false);
  useEffect(() => {
    let on = true;
    void Promise.resolve()
      .then(() => api.health())
      .then((h) => on && setOld(mustUpdate(device.appVersion, h.minAppVersion)))
      .catch(() => {});
    return () => {
      on = false;
    };
  }, [api, device.appVersion]);
  if (!old) return null;
  const t = messages.update;
  return (
    <View testID="update-required" accessibilityViewIsModal style={[StyleSheet.absoluteFill, { backgroundColor: colour.white, paddingHorizontal: space.xl, paddingBottom: space.xxl, zIndex: 100 }]}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg }}>
        <Logo />
        <Text style={{ fontFamily: font.display, fontSize: 28, color: colour.black, textAlign: 'center' }}>{t.title}</Text>
        <Text style={{ fontFamily: font.regular, fontSize: 16, lineHeight: 22, color: colour.grey.text2, textAlign: 'center' }}>{fill(t.line, { name: messages.me.defaultName, him: 'them' })}</Text>
      </View>
      <Button testID="update-button" label={t.button} onPress={() => void device.openLink?.(Platform.OS === 'android' ? config.links.storeAndroid : config.links.storeIos)} />
    </View>
  );
}

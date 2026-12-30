import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { config, fill, messages } from '@grumani/config';
import { Button, colour, font, Sheet, space } from '@grumani/ui';
import { useMe } from '../../shared/me';
import { useNavigation } from '../../shared/navigation';
import { useAppServices } from '../../shared/services';
import { refreshShops } from '../../shared/shop';
import { storeLinks, StoreMessage, useStore, useStorePrices, type StoreProblem } from '../../shared/store';

/**
 * The Grumani+ sheet (02 section 7; Grumani-shop.png 9), an information sheet with × top right. Everything Apple
 * (guideline 3.1.2) and Google Play ask of a subscription is here: its name, its length, the full price, what you get,
 * how it renews and is cancelled, Terms, Privacy Policy and Restore purchases.
 */
export function PlusSheet() {
  const nav = useNavigation();
  const { device } = useAppServices();
  const { refresh } = useMe();
  const store = useStore();
  const { plusMonthly: price } = useStorePrices();
  const [busy, setBusy] = useState<'subscribe' | 'restore' | null>(null);
  const [says, setSays] = useState<StoreProblem | null>(null);
  const t = messages.plus;

  const go = async (what: 'subscribe' | 'restore') => {
    if (busy) return;
    setBusy(what);
    setSays(null);
    const end = await store[what]().catch(() => 'failed' as const);
    setBusy(null);
    refresh();
    refreshShops();
    if (end === 'done') {
      device.play?.('fanfare');
      device.buzz?.('heavy');
      nav.back();
    } else if (end !== 'cancelled') setSays(end);
  };

  return (
    <Sheet visible title={t.title} onClose={nav.back} testID="plus-sheet">
      {says ? (
        <StoreMessage what={says} onOk={() => (says === 'failed' || says === 'nothing' ? setSays(null) : nav.back())} onRetry={() => setSays(null)} />
      ) : (
        <>
          {price ? (
            <Text testID="plus-price" style={{ fontFamily: font.bold, fontSize: 20, color: colour.black, marginTop: -space.sm }}>
              {fill(t.perMonth, { price })}
            </Text>
          ) : null}
          {[t.line1, t.line2].map((line) => (
            <View key={line} style={{ flexDirection: 'row', gap: space.md }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colour.black, marginTop: 7 }} />
              <Text style={{ flex: 1, fontFamily: font.semibold, fontSize: 15, lineHeight: 21, color: colour.black }}>{line}</Text>
            </View>
          ))}
          <Button testID="plus-subscribe" label={price ? fill(t.subscribe, { price }) : t.subscribe.split(' · ')[0]!} busy={busy === 'subscribe'} disabled={busy === 'restore' || !price} onPress={() => void go('subscribe')} />
          <Text style={{ fontFamily: font.regular, fontSize: 12, lineHeight: 17, color: colour.grey.text2, textAlign: 'center' }}>{Platform.OS === 'android' ? t.renewAndroid : t.renewIos}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: space.lg }}>
            <Link testID="plus-terms" label={t.terms} onPress={() => void device.openPage?.(storeLinks.terms)} />
            <Link testID="plus-privacy" label={t.privacy} onPress={() => void device.openPage?.(config.links.privacy)} />
            <Link testID="plus-restore" label={t.restore} onPress={() => void go('restore')} />
          </View>
        </>
      )}
    </Sheet>
  );
}

function Link({ label, onPress, testID }: { label: string; onPress: () => void; testID: string }) {
  return (
    <Text testID={testID} accessibilityRole="link" onPress={onPress} style={{ fontFamily: font.semibold, fontSize: 13, color: colour.black, textDecorationLine: 'underline', paddingVertical: 6 }}>
      {label}
    </Text>
  );
}

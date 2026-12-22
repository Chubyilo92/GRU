import { ScrollView, Text, View } from 'react-native';
import { coinSvg } from '@grumani/avatar';
import { ArtSvg } from '@grumani/avatar/skia';
import { config, fill, jobWords, messages } from '@grumani/config';
import type { WalletView } from '@grumani/api';
import { Button, colour, DefaultSkeleton, font, radius, SectionLabel, Sheet, space } from '@grumani/ui';
import { useNavigation } from '../../shared/navigation';
import { useAppServices } from '../../shared/services';
import { useScreenData } from '../../shared/useScreenData';

/**
 * The wallet (02 section 7; Grumani-me.png 3), an information sheet with × top right, M5: the person's points, the
 * group pot, today's progress to the daily 100 and the last 20 movements.
 */
type Movement = WalletView['movements'][number];

export function movementWords(m: Movement): string {
  const t = messages.wallet;
  if (m.job && m.kind === 'job') return jobWords[m.job];
  if (m.job && m.kind === 'perfect_job') return fill(t.perfect, { job: jobWords[m.job] });
  if (m.item && m.kind === 'purchase') return m.item;
  if (m.item && m.kind === 'chip_in') return fill(t.chipFor, { item: m.item });
  return t.kinds[m.kind];
}

const isWallet = (raw: unknown): WalletView | null => {
  const w = raw as WalletView | null;
  return w && typeof w === 'object' && Array.isArray(w.movements) ? w : null;
};

export function WalletSheet({ groupId }: { groupId: string }) {
  const nav = useNavigation();
  const { api, store } = useAppServices();
  const { data, state, refresh } = useScreenData<WalletView>({ key: `wallet:${groupId}`, store, fetcher: () => api.wallet(groupId), validate: isWallet, isEmpty: () => false });
  const t = messages.wallet;
  return (
    <Sheet visible title={t.title} onClose={nav.back} testID="wallet-sheet">
      {!data ? (
        state === 'error' ? (
          <Button testID="wallet-retry" label={`${config.resilience.errorTitle} ${config.resilience.errorAction}`} kind="secondary" onPress={refresh} />
        ) : (
          <DefaultSkeleton />
        )
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Tile testID="wallet-points" label={t.yourPoints} points={data.points} />
            <Tile testID="wallet-pot" label={t.groupPot} points={data.pot.points} />
          </View>
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: font.semibold, fontSize: 14, color: colour.black }}>{t.today}</Text>
              <Text testID="wallet-today" style={{ fontFamily: font.semibold, fontSize: 13, color: colour.grey.text2 }}>
                {fill(t.todayOf, { n: data.today, max: data.dailyMax })}
              </Text>
            </View>
            <View style={{ height: 9, borderRadius: 5, backgroundColor: colour.grey.line, overflow: 'hidden' }}>
              <View style={{ height: 9, borderRadius: 5, backgroundColor: colour.black, width: `${Math.min(100, (data.today / data.dailyMax) * 100)}%` }} />
            </View>
          </View>
          <SectionLabel label={t.movements.toUpperCase()} />
          <ScrollView testID="wallet-movements" style={{ maxHeight: 340 }}>
            {data.movements.length === 0 ? <Text style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2 }}>{t.none}</Text> : null}
            {data.movements.map((m, i) => (
              <View key={`${m.at}-${i}`} testID={`movement-${i}`} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colour.grey.line }}>
                <Text style={{ flex: 1, fontFamily: font.semibold, fontSize: 14, color: colour.black }} numberOfLines={1}>
                  {movementWords(m)}
                </Text>
                <Text style={{ fontFamily: font.semibold, fontSize: 14, color: m.points > 0 ? colour.doneGreen : colour.black }}>{m.points > 0 ? `+${m.points}` : m.points}</Text>
              </View>
            ))}
          </ScrollView>
        </>
      )}
    </Sheet>
  );
}

function Tile({ label, points, testID }: { label: string; points: number; testID: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 2, backgroundColor: colour.grey.bg, borderRadius: radius.lg, paddingVertical: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <ArtSvg svg={coinSvg()} width={18} height={18} />
        <Text testID={testID} style={{ fontFamily: font.bold, fontSize: 21, color: colour.black }}>
          {points.toLocaleString('en-GB')}
        </Text>
      </View>
      <Text style={{ fontFamily: font.regular, fontSize: 12, color: colour.grey.text2 }}>{label}</Text>
    </View>
  );
}

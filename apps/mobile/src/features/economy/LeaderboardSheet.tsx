import { ScrollView, Text, View } from 'react-native';
import { coinSvg } from '@grumani/avatar';
import { ArtSvg } from '@grumani/avatar/skia';
import { config, messages } from '@grumani/config';
import type { Leaderboard } from '@grumani/api';
import { Button, colour, DefaultSkeleton, font, InitialCircle, radius, Sheet, space } from '@grumani/ui';
import { LineIcon } from '../../shared/icons';
import { useMe } from '../../shared/me';
import { useNavigation } from '../../shared/navigation';
import { useAppServices } from '../../shared/services';
import { useScreenData } from '../../shared/useScreenData';

/**
 * The leaderboard (02 section 4b; Grumani-leaderboard.png), an information sheet with × top right, M5: the group's
 * members by lifetime points, a crown on number 1 and the person's own row outlined. Opening it clears the trophy's dot.
 */
const isBoard = (raw: unknown): Leaderboard | null => {
  const b = raw as Leaderboard | null;
  return b && typeof b === 'object' && Array.isArray(b.rows) ? b : null;
};

export function LeaderboardSheet({ groupId }: { groupId: string }) {
  const nav = useNavigation();
  const { me } = useMe();
  const { api, store } = useAppServices();
  const { data, state, refresh } = useScreenData<Leaderboard>({ key: `leaderboard:${groupId}`, store, fetcher: () => api.leaderboard(groupId), validate: isBoard, isEmpty: () => false });
  const t = messages.leaderboard;
  const atLimit = (me?.groups.length ?? 0) >= config.groups.maxGroupsPerPerson;
  return (
    <Sheet visible title={t.title} onClose={nav.back} testID="leaderboard-sheet">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: -space.sm }}>
        <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>{t.subtitle}</Text>
        <Text testID="leaderboard-group" style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>
          {data?.groupName}
        </Text>
      </View>
      {!data ? (
        state === 'error' ? (
          <Button testID="leaderboard-retry" label={`${config.resilience.errorTitle} ${config.resilience.errorAction}`} kind="secondary" onPress={refresh} />
        ) : (
          <DefaultSkeleton />
        )
      ) : (
        <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ gap: 4 }}>
          {data.rows.map((r, i) => (
            <View key={r.userId} testID={`leader-${i + 1}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: 10, borderRadius: radius.lg, borderWidth: 2, borderColor: r.isMe ? colour.lime : 'transparent', backgroundColor: r.isMe ? colour.white : colour.grey.bg }}>
              <View style={{ width: 26, alignItems: 'center' }}>{i === 0 ? <LineIcon testID="leader-crown" name="crown" size={18} /> : <Text style={{ fontFamily: font.bold, fontSize: 16, color: colour.black }}>{i + 1}</Text>}</View>
              <InitialCircle letter={([...(r.isMe ? messages.today.you : r.nickname)][0] ?? '?').toLocaleUpperCase()} size={40} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: font.semibold, fontSize: 16, color: colour.black }} numberOfLines={1}>
                  {r.isMe ? messages.today.you : r.nickname}
                </Text>
                {/* Owner, 29 Dec: someone who is away says so here too, in the Group sheet's own word. */}
                {r.away ? (
                  <Text testID={`leader-away-${i + 1}`} style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>
                    {messages.group.away}
                  </Text>
                ) : null}
              </View>
              <ArtSvg svg={coinSvg()} width={16} height={16} />
              <Text style={{ fontFamily: font.bold, fontSize: 16, color: colour.black }}>{r.lifetime.toLocaleString('en-GB')}</Text>
            </View>
          ))}
        </ScrollView>
      )}
      <Text style={{ fontFamily: font.regular, fontSize: 15, lineHeight: 20, color: colour.grey.text2, textAlign: 'center', paddingHorizontal: space.xl }}>
        {t.offer}
        <Text style={{ fontFamily: font.bold, color: colour.black }}>{t.offerPoints}</Text>.
      </Text>
      <Button testID="leaderboard-new" label={`+ ${messages.me.newGrumani}`} disabled={atLimit} onPress={() => nav.replace({ name: 'createGroup' })} right={<Text style={{ fontFamily: font.bold, fontSize: 16, color: atLimit ? colour.grey.text3 : colour.lime }}>{messages.me.bonus}</Text>} />
    </Sheet>
  );
}

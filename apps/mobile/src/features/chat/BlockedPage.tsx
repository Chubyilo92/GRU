import { Text, View } from 'react-native';
import { messages } from '@grumani/config';
import type { ApiClient } from '@grumani/api';
import { Button, colour, font, InitialCircle, Page, ScreenFrame, space } from '@grumani/ui';
import { useNavigation } from '../../shared/navigation';
import { useAppServices } from '../../shared/services';
import { useScreenData } from '../../shared/useScreenData';

type Blocks = Awaited<ReturnType<ApiClient['blocks']>>;
const isBlocks = (raw: unknown): Blocks | null => (raw && typeof raw === 'object' && Array.isArray((raw as Blocks).blocked) ? (raw as Blocks) : null);

/** Blocked people (Me → Settings; 02 section 17): a full page, ‹ back top left, rows with an Unblock button. */
export function BlockedPage() {
  const { api, store, crash } = useAppServices();
  const nav = useNavigation();
  const t = messages.chat;
  const { state, data, offline, refresh } = useScreenData<Blocks>({ key: 'blocks', store, fetcher: () => api.blocks(), validate: isBlocks, isEmpty: (b) => b.blocked.length === 0 });
  return (
    <Page testID="blocked-page" headerTitle={t.blockedTitle} onBack={nav.back}>
      <View style={{ minHeight: 240 }}>
        <ScreenFrame name="blocked" state={state} offline={offline} emptyText={t.noneBlocked} onRetry={refresh} onCrash={(e) => crash.report(e, { screen: 'blocked' })}>
          {(data?.blocked ?? []).map((p) => (
            <View key={p.userId} testID={`blocked-${p.nickname ?? p.userId}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: colour.grey.line }}>
              <InitialCircle letter={([...(p.nickname ?? '?').trim()][0] ?? '?').toLocaleUpperCase()} />
              <Text style={{ flex: 1, fontFamily: font.semibold, fontSize: 16, color: colour.black }}>{p.nickname ?? ''}</Text>
              <Button testID={`unblock-${p.nickname ?? p.userId}`} kind="secondary" label={t.unblock} onPress={() => void api.block(p.userId, false).then(refresh, refresh)} />
            </View>
          ))}
        </ScreenFrame>
      </View>
    </Page>
  );
}

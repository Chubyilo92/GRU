import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigation } from '../shared/navigation';
import { View } from 'react-native';
import { TabBar } from '@grumani/ui';
import { isIcon, LineIcon } from '../shared/icons';
import { ScreenHost } from './ScreenHost';
import { useCachedCare } from '../shared/care';
import { usePhoneBack, visitTab } from '../shared/phoneBack';
import { useShopNews } from '../shared/shopNews';
import { useChats, useChatsPoll } from '../shared/chats';
import { needsMe } from '../shared/switcher';
import { screens as defaultScreens, useShownGroup, type ScreenDefinition } from './screens';
import { journeyRouter } from './journeyRouter';
import { useServices } from '../shared/services';
import { trackTab } from './tracking';

const tabIcon = (key: string, tint: string) => (isIcon(key) ? <LineIcon testID={`tab-icon-${key}`} name={key} size={26} weight={1.9} tint={tint} /> : null);

/** Tab bar always visible (it sits outside every screen's error boundary), one screen per tab. */
export function TabShell({ screens = defaultScreens }: { screens?: readonly ScreenDefinition[] }) {
  // The tabs visited: Android's back goes to the one before, and leaves the app only from Home (owner, 26 Dec).
  const [visited, setVisited] = useState<string[]>([screens[0]?.key ?? 'home']);
  const active = visited[visited.length - 1]!;
  const setActive = useCallback((tab: string) => setVisited((v) => visitTab(v, tab)), []);
  usePhoneBack(visited.length > 1, () => setVisited((v) => (v.length > 1 ? v.slice(0, -1) : v)));
  const current = screens.find((s) => s.key === active) ?? screens[0];
  // M6b: a tab being opened is on the events list (not the first one, which is the app opening).
  const { analytics } = useServices();
  const firstTab = useRef(true);
  useEffect(() => {
    if (firstTab.current) firstTab.current = false;
    else trackTab(analytics, active);
  }, [active, analytics]);
  // nav.home() (after the promise) shows the Home tab.
  const { homeSignal, shopSignal, chatSignal } = useNavigation();
  useEffect(() => {
    if (homeSignal) setActive(screens[0]?.key ?? 'home');
  }, [homeSignal, screens, setActive]);
  // Decorate's "Get more" opens the Shop tab.
  useEffect(() => {
    if (shopSignal) setActive('shop');
  }, [shopSignal, setActive]);
  useEffect(() => {
    if (chatSignal) setActive('chat');
  }, [chatSignal, setActive]);
  // Dots sit on the tab they are about (owner, 24 Dec): Home while this person's job is not done, Shop while today's
  // new things have not been looked at. Both are about the Grumani being shown.
  const shown = useShownGroup()?.id;
  const shopNews = useShopNews(shown);
  const jobWaits = needsMe(useCachedCare(shown));
  // The Chat tab's dot (M6a): red while any chat has unread messages or a vote waits for this person.
  useChatsPoll();
  const chatDot = useChats().chats?.dot === true;
  // The journey router has exactly one entry today and draws nothing extra (ARCHITECTURE-RULES 8.3).
  journeyRouter.current();
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>{current ? <ScreenHost key={current.key} definition={current} /> : null}</View>
      <TabBar tabs={screens.map(({ key, label }) => ({ key, label }))} active={active} onSelect={setActive} icon={tabIcon} dots={[...(jobWaits ? ['home'] : []), ...(chatDot ? ['chat'] : []), ...(shopNews ? ['shop'] : [])]} />
    </View>
  );
}

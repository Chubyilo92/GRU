import { useEffect, useState } from 'react';
import { useNavigation } from '../shared/navigation';
import { View } from 'react-native';
import { TabBar } from '@grumani/ui';
import { isIcon, LineIcon } from '../shared/icons';
import { ScreenHost } from './ScreenHost';
import { useCachedCare } from '../shared/care';
import { useShopNews } from '../shared/shopNews';
import { needsMe } from '../shared/switcher';
import { screens as defaultScreens, useShownGroup, type ScreenDefinition } from './screens';
import { journeyRouter } from './journeyRouter';

const tabIcon = (key: string, tint: string) => (isIcon(key) ? <LineIcon testID={`tab-icon-${key}`} name={key} size={26} weight={1.9} tint={tint} /> : null);

/** Tab bar always visible (it sits outside every screen's error boundary), one screen per tab. */
export function TabShell({ screens = defaultScreens }: { screens?: readonly ScreenDefinition[] }) {
  const [active, setActive] = useState(screens[0]?.key ?? 'home');
  const current = screens.find((s) => s.key === active) ?? screens[0];
  // nav.home() (after the promise) shows the Home tab.
  const { homeSignal, shopSignal, chatSignal } = useNavigation();
  useEffect(() => {
    if (homeSignal) setActive(screens[0]?.key ?? 'home');
  }, [homeSignal, screens]);
  // Decorate's "Get more" opens the Shop tab.
  useEffect(() => {
    if (shopSignal) setActive('shop');
  }, [shopSignal]);
  useEffect(() => {
    if (chatSignal) setActive('chat');
  }, [chatSignal]);
  // Dots sit on the tab they are about (owner, 24 Dec): Home while this person's job is not done, Shop while today's
  // new things have not been looked at. Both are about the Grumani being shown.
  const shown = useShownGroup()?.id;
  const shopNews = useShopNews(shown);
  const jobWaits = needsMe(useCachedCare(shown));
  // The journey router has exactly one entry today and draws nothing extra (ARCHITECTURE-RULES 8.3).
  journeyRouter.current();
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>{current ? <ScreenHost key={current.key} definition={current} /> : null}</View>
      <TabBar tabs={screens.map(({ key, label }) => ({ key, label }))} active={active} onSelect={setActive} icon={tabIcon} dots={[...(jobWaits ? ['home'] : []), ...(shopNews ? ['shop'] : [])]} />
    </View>
  );
}

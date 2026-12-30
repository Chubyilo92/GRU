import { createContext, useContext, type ReactNode } from 'react';
import type { JoinRefusalReason } from '@grumani/api';
import type { CardId, RoomSpot, ShopSection } from '@grumani/config';

/**
 * Where a screen can go, by name. Features ask for a route; the shell decides which feature draws it, so two
 * features never import each other (ARCHITECTURE-RULES 2). Pages have ‹ back; sheets have × or Cancel (02 section 8b).
 */
export type Route =
  | { name: 'createGroup' }
  | { name: 'enterCode'; variant: 'page' | 'sheet' }
  | { name: 'joinNickname'; code: string; groupName: string }
  | { name: 'refused'; reason: JoinRefusalReason; groupName: string | null }
  | { name: 'group'; groupId: string }
  | { name: 'settings' }
  | { name: 'restore' }
  | { name: 'communityRules' }
  // M3: building him together (01 Flows 2 and 4), the reveal and the promise.
  /** Decides where a person belongs in a group's build right now (parts, board, reveal, promise or the group). */
  | { name: 'buildEntry'; groupId: string }
  | { name: 'buildWho'; groupId: string }
  | { name: 'buildParts'; groupId: string }
  | { name: 'buildOption'; groupId: string; card: CardId }
  | { name: 'buildName'; groupId: string }
  | { name: 'buildInvite'; groupId: string }
  | { name: 'buildBoard'; groupId: string }
  | { name: 'reveal'; groupId: string }
  | { name: 'promise'; groupId: string }
  /** A grumani.app/i/CODE link opened on this phone (01 Flow 4 screen 1). */
  | { name: 'invite'; code: string }
  // M4b: a job's mini-game, full screen (02 section 3.2).
  | { name: 'game'; groupId: string; kind: 'meal' | 'breakfast' | 'lunch' | 'dinner' | 'shower' | 'morning_shower' | 'night_shower' | 'brain' | 'gym' | 'tidy' | 'brain_2' | 'gym_2' | 'tidy_2' }
  // M5: the information sheets of the economy (02 sections 4b and 7).
  | { name: 'wallet'; groupId: string }
  | { name: 'leaderboard'; groupId: string }
  | { name: 'plus' }
  // M6a: blocked people (Me → Settings).
  | { name: 'blocked' }
  // M7: Contact us (Me → Settings).
  | { name: 'contact' };

/** Where the Shop tab opens: Decorate's "Get more" goes to one spot of the Room section. */
export interface ShopPlace {
  section: ShopSection;
  spot?: RoomSpot;
}

export interface Navigation {
  open(route: Route): void;
  /** Swap the top page or sheet for this route (a sheet must not stay open under the page it leads to). */
  replace(route: Route): void;
  /** Close the top page or sheet. */
  back(): void;
  /** Replace everything open with this route (or nothing). */
  reset(route?: Route): void;
  /** Reload the person's groups and one-time notices. */
  refreshMe(): void;
  /** Back to the very first screen (after deleting the account). */
  signedOut(): void;
  /** Close everything and show the Home tab (after the promise: "it opens the Home screen"). */
  /** Home, showing this Grumani when given one (otherwise the one used last). */
  home?(groupId?: string): void;
  /** Shows this Grumani on every tab without leaving the one that is open (the switcher on the Shop tab). */
  choose?(groupId: string): void;
  /** The Shop tab, at a place in it. `takeShopPlace` hands that place over once. */
  shop?(place?: ShopPlace): void;
  /** The Chat tab. */
  chat?(): void;
  chatSignal?: number;
  shopSignal?: number;
  takeShopPlace?(): ShopPlace | null;
  /** The Grumani Home shows, when one was chosen (Me → a Grumani). */
  homeGroupId?: string | null;
  /** Goes up each time home() is called; the tab bar listens to it. */
  homeSignal?: number;
}

const noop = () => {};
const fallback: Navigation = { open: noop, replace: noop, back: noop, reset: noop, refreshMe: noop, signedOut: noop };
const NavigationContext = createContext<Navigation>(fallback);

export function NavigationProvider({ value, children }: { value: Navigation; children: ReactNode }) {
  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

export function useNavigation(): Navigation {
  return useContext(NavigationContext);
}

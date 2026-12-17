import { createContext, useContext, type ReactNode } from 'react';
import type { JoinRefusalReason } from '@grumani/api';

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
  | { name: 'communityRules' };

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

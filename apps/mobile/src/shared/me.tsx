import { createContext, useContext, type ReactNode } from 'react';
import type { Me } from '@grumani/api';

/** The person's account as the server last told us (groups, backup, one-time notices). Shared by Home, Me and the shell. */
export interface MeState {
  me: Me | null;
  loading: boolean;
  failed: boolean;
  refresh(): void;
}

const MeContext = createContext<MeState>({ me: null, loading: false, failed: false, refresh: () => {} });

export function MeProvider({ value, children }: { value: MeState; children: ReactNode }) {
  return <MeContext.Provider value={value}>{children}</MeContext.Provider>;
}

export function useMe(): MeState {
  return useContext(MeContext);
}

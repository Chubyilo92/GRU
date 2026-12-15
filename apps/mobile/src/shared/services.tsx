import { createContext, useContext, type ReactNode } from 'react';
import type { AnalyticsAdapter, CrashAdapter, KeyValueStore } from '@grumani/adapters';

/**
 * What every screen may use: adapters only, never a vendor SDK (ARCHITECTURE-RULES 1 and 3).
 * The shell fills this with the real adapters; tests fill it with fakes.
 */
export interface Services {
  analytics: AnalyticsAdapter;
  crash: CrashAdapter;
  store: KeyValueStore;
}

const ServicesContext = createContext<Services | null>(null);

export function ServicesProvider({ services, children }: { services: Services; children: ReactNode }) {
  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>;
}

export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('useServices: no ServicesProvider above this screen');
  return services;
}

import { createContext, useContext, type ReactNode } from 'react';
import type { AgeSignalsAdapter, AnalyticsAdapter, CrashAdapter, IdentityAdapter, KeyValueStore } from '@grumani/adapters';
import type { ApiClient } from '@grumani/api';

/** Small things a screen needs from the phone itself (kept here so tests can fake them). */
export interface DeviceServices {
  /** The phone's time zone, for example "Europe/London". */
  timezone(): string;
  /** Opens the phone's share sheet. */
  share(message: string): Promise<void>;
  /** The app version shown in Settings. */
  appVersion: string;
}

/**
 * What every screen may use: adapters only, never a vendor SDK (ARCHITECTURE-RULES 1 and 3).
 * The shell fills this with the real adapters; tests fill it with fakes.
 */
export interface Services {
  analytics: AnalyticsAdapter;
  crash: CrashAdapter;
  store: KeyValueStore;
  /** M2: the typed /v1 client (signed in as this phone's account). Optional so older tests keep working. */
  api?: ApiClient;
  identity?: IdentityAdapter;
  ageSignals?: AgeSignalsAdapter;
  device?: DeviceServices;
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

/** For M2 screens: the services they cannot work without. Throws (caught by the screen's error boundary) if missing. */
export function useAppServices(): Required<Pick<Services, 'api' | 'identity' | 'device'>> & Services {
  const services = useServices();
  if (!services.api || !services.identity || !services.device) throw new Error('useAppServices: api, identity and device services are required');
  return services as Required<Pick<Services, 'api' | 'identity' | 'device'>> & Services;
}

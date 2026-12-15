import { Platform } from 'react-native';
import * as AgeRange from 'expo-age-range';
import { config } from '@grumani/config';
import { createAgeSignalsAdapter, type AgeSignalsAdapter, type ExpoAgeRangeLike } from '@grumani/adapters';

/** Wires expo-age-range 58 (Apple Declared Age Range, Google Play Age Signals) into the adapter. */
export const ageSignals: AgeSignalsAdapter = createAgeSignalsAdapter(
  AgeRange as unknown as ExpoAgeRangeLike,
  Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web',
  config.identity.minAgeFromStoreSignal,
);

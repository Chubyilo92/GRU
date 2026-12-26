/** Jest only: react-native-gesture-handler's touch layer is native. The buttons are tapped through accessibility. */
import type { ReactNode } from 'react';
import { View } from 'react-native';

export const GestureHandlerRootView = View;
export const GestureDetector = ({ children }: { children: ReactNode }) => <>{children}</>;
export const useTapGesture = (config: object): object => config;

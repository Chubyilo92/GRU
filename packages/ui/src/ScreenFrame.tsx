import { Component, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { config } from '@grumani/config';
import { colour, font, radius, space } from './tokens';

/**
 * ARCHITECTURE-RULES 9: every screen sits in this frame. It always shows something useful:
 * loading (a skeleton, never a lone spinner), empty (a line saying what to do),
 * error ("Something went wrong. Try again."), and offline (a thin grey bar over saved data).
 * Every screen has its own error boundary, so one screen failing never takes the tab bar down.
 */
export type ScreenState = 'loading' | 'empty' | 'error' | 'ready';

export interface ScreenFrameProps {
  /** Screen name, sent with a crash (never any personal data). */
  name: string;
  state: ScreenState;
  /** Thin grey "No connection" bar; the content (saved data) stays visible. */
  offline?: boolean;
  /** One line saying what to do when there is nothing yet. */
  emptyText: string;
  /** Grey shapes in the screen's layout. A default is drawn when a screen has none yet. */
  skeleton?: ReactNode;
  onRetry?: () => void;
  /** Called when this screen's code throws (wired to the crash adapter). */
  onCrash?: (error: unknown, screenName: string) => void;
  children?: ReactNode;
}

export function DefaultSkeleton() {
  return (
    <View testID="screen-skeleton" style={{ padding: space.lg, gap: space.md }}>
      <View style={{ height: 28, width: '55%', backgroundColor: colour.grey.chip, borderRadius: radius.sm }} />
      <View style={{ height: 96, backgroundColor: colour.grey.soft, borderRadius: radius.md }} />
      <View style={{ height: 56, backgroundColor: colour.grey.soft, borderRadius: radius.md }} />
      <View style={{ height: 56, backgroundColor: colour.grey.soft, borderRadius: radius.md }} />
    </View>
  );
}

function ErrorState({ onRetry }: { onRetry?: () => void }) {
  return (
    <View testID="screen-error" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.lg }}>
      <Text style={{ fontFamily: font.semibold, fontSize: 18, color: colour.black, textAlign: 'center' }}>
        {config.resilience.errorTitle}
      </Text>
      <Pressable
        testID="screen-retry"
        accessibilityRole="button"
        onPress={onRetry}
        style={{ backgroundColor: colour.black, borderRadius: radius.pill, paddingHorizontal: space.xl, paddingVertical: space.md }}
      >
        <Text style={{ fontFamily: font.semibold, fontSize: 15, color: colour.white }}>{config.resilience.errorAction}</Text>
      </Pressable>
    </View>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <View testID="screen-empty" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl }}>
      <Text style={{ fontFamily: font.regular, fontSize: 16, color: colour.grey.text2, textAlign: 'center' }}>{text}</Text>
    </View>
  );
}

function OfflineBar() {
  return (
    <View testID="screen-offline-bar" style={{ backgroundColor: colour.grey.chip, paddingVertical: 4, alignItems: 'center' }}>
      <Text style={{ fontFamily: font.medium, fontSize: 12, color: colour.grey.text2 }}>{config.resilience.offlineBar}</Text>
    </View>
  );
}

interface BoundaryProps {
  name: string;
  onCrash?: (error: unknown, screenName: string) => void;
  onRetry?: () => void;
  children?: ReactNode;
}

/** One error boundary per screen: if this screen's code fails, only this screen shows the error state. */
export class ScreenBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    try {
      this.props.onCrash?.(error, this.props.name);
    } catch {
      // reporting must never break the screen (fail open)
    }
  }

  private retry = () => {
    this.setState({ failed: false });
    this.props.onRetry?.();
  };

  render() {
    if (this.state.failed) return <ErrorState onRetry={this.retry} />;
    return this.props.children;
  }
}

export function ScreenFrame({ name, state, offline, emptyText, skeleton, onRetry, onCrash, children }: ScreenFrameProps) {
  let body: ReactNode;
  if (state === 'loading') body = skeleton ?? <DefaultSkeleton />;
  else if (state === 'empty') body = <EmptyState text={emptyText} />;
  else if (state === 'error') body = <ErrorState onRetry={onRetry} />;
  else body = <View testID="screen-ready" style={{ flex: 1 }}>{children}</View>;

  return (
    <View testID={`screen-${name}`} style={{ flex: 1, backgroundColor: colour.white }}>
      {offline ? <OfflineBar /> : null}
      <ScreenBoundary name={name} onCrash={onCrash} onRetry={onRetry}>
        {body}
      </ScreenBoundary>
    </View>
  );
}

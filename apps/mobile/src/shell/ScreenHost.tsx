import { ScreenFrame } from '@grumani/ui';
import { useScreenData } from '../shared/useScreenData';
import { useServices } from '../shared/services';
import type { ScreenDefinition } from './screens';

/** Puts one screen into the frame with saved-data-first loading. Every screen goes through here (ARCHITECTURE-RULES 9). */
export function ScreenHost({ definition }: { definition: ScreenDefinition }) {
  const { store, crash } = useServices();
  const { state, data, offline, refresh } = useScreenData({ key: definition.key, store, fetcher: definition.load });
  const { Component } = definition;
  return (
    <ScreenFrame
      name={definition.key}
      state={state}
      offline={offline}
      emptyText={definition.emptyText}
      onRetry={refresh}
      onCrash={(error, screen) => crash.report(error, { screen })}
    >
      {data != null ? <Component data={data} /> : null}
    </ScreenFrame>
  );
}

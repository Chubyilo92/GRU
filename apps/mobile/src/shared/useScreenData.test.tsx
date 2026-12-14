import { Text } from 'react-native';
import { act, render, screen, waitFor } from '@testing-library/react-native';
import { createMemoryStore } from '@grumani/adapters';
import { useScreenData, type UseScreenDataOptions } from './useScreenData';

function Probe({ id, ...options }: Omit<UseScreenDataOptions<{ n: number }>, 'key'> & { id: string }) {
  const { state, data, offline } = useScreenData({ ...options, key: id });
  return <Text testID="probe">{`${state}|${data ? data.n : 'none'}|${offline ? 'offline' : 'online'}`}</Text>;
}
const text = () => screen.getByTestId('probe').props.children as string;

describe('saved data first, refresh behind it', () => {
  it('first ever open shows the skeleton state, then the fresh data, and saves it', async () => {
    const store = createMemoryStore();
    await render(<Probe id="a" store={store} fetcher={async () => ({ n: 1 })} />);
    await waitFor(() => expect(text()).toBe('ready|1|online'));
    expect(JSON.parse(store.data.get('screen:a') ?? 'null')).toEqual({ n: 1 });
  });

  it('with saved data it paints that at once, and the server being down only adds the offline bar', async () => {
    const store = createMemoryStore({ 'screen:b': JSON.stringify({ n: 7 }) });
    await render(<Probe id="b" store={store} fetcher={() => Promise.reject(new Error('down'))} />);
    await waitFor(() => expect(text()).toBe('ready|7|offline'));
  });

  it('with nothing saved and a failing server it shows the error state', async () => {
    await render(<Probe id="c" store={createMemoryStore()} fetcher={() => Promise.reject(new Error('down'))} />);
    await waitFor(() => expect(text()).toBe('error|none|online'));
  });

  it('a server that never answers ends in a state after the timeout (no endless blank)', async () => {
    jest.useFakeTimers();
    try {
      await render(<Probe id="d" store={createMemoryStore()} fetcher={() => new Promise(() => {})} timeoutMs={8000} />);
      await act(async () => {
        jest.advanceTimersByTime(8001);
      });
      await waitFor(() => expect(text()).toBe('error|none|online'));
    } finally {
      jest.useRealTimers();
    }
  });

  it('an empty answer with nothing saved shows the empty state; garbage saved data is ignored', async () => {
    await render(<Probe id="e" store={createMemoryStore({ 'screen:e': '{not json' })} fetcher={async () => null} />);
    await waitFor(() => expect(text()).toBe('empty|none|online'));
  });

  it('an answer that fails validation counts as a failed request, and saved data stays', async () => {
    const store = createMemoryStore({ 'screen:f': JSON.stringify({ n: 3 }) });
    const validate = (raw: unknown) => {
      if (typeof (raw as { n?: unknown }).n !== 'number') throw new Error('bad shape');
      return raw as { n: number };
    };
    await render(<Probe id="f" store={store} validate={validate} fetcher={async () => ({ n: 'rubbish' }) as never} />);
    await waitFor(() => expect(text()).toBe('ready|3|offline'));
  });
});

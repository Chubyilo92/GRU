import { Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ScreenFrame, type ScreenState } from './ScreenFrame';

const base = { name: 'home', emptyText: 'Nothing here yet.' };

describe('ScreenFrame draws one of four states, never a blank', () => {
  it('loading shows grey skeleton shapes, not a lone spinner', async () => {
    await render(<ScreenFrame {...base} state="loading" />);
    expect(screen.getByTestId('screen-skeleton')).toBeTruthy();
    expect(screen.queryByTestId('screen-ready')).toBeNull();
  });

  it('empty shows the line that says what to do', async () => {
    await render(<ScreenFrame {...base} state="empty" />);
    expect(screen.getByText('Nothing here yet.')).toBeTruthy();
  });

  it('error says "Something went wrong." and offers "Try again."', async () => {
    const onRetry = jest.fn();
    await render(<ScreenFrame {...base} state="error" onRetry={onRetry} />);
    expect(screen.getByText('Something went wrong.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Try again.'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('offline puts a thin "No connection" bar over the saved content, which stays visible', async () => {
    await render(
      <ScreenFrame {...base} state="ready" offline>
        <Text>Saved Home</Text>
      </ScreenFrame>,
    );
    expect(screen.getByTestId('screen-offline-bar')).toBeTruthy();
    expect(screen.getByText('No connection')).toBeTruthy();
    expect(screen.getByText('Saved Home')).toBeTruthy();
  });

  it('there is no offline bar when online', async () => {
    await render(
      <ScreenFrame {...base} state="ready">
        <Text>Home</Text>
      </ScreenFrame>,
    );
    expect(screen.queryByTestId('screen-offline-bar')).toBeNull();
  });

  it.each<ScreenState>(['loading', 'empty', 'error', 'ready'])('state %s always renders something', async (state) => {
    const { toJSON } = await render(
      <ScreenFrame {...base} state={state}>
        <Text>content</Text>
      </ScreenFrame>,
    );
    expect(toJSON()).not.toBeNull();
  });
});

describe('every screen has its own error boundary', () => {
  function Boom(): never {
    throw new Error('screen code failed');
  }

  it('shows the error state, reports the screen name, and offers Try again', async () => {
    const onCrash = jest.fn();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await render(
      <ScreenFrame {...base} name="shop" state="ready" onCrash={onCrash}>
        <Boom />
      </ScreenFrame>,
    );
    expect(screen.getByText('Something went wrong.')).toBeTruthy();
    expect(onCrash).toHaveBeenCalledWith(expect.any(Error), 'shop');
  });

  it('a failing crash reporter never breaks the screen (fail open)', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await render(
      <ScreenFrame
        {...base}
        state="ready"
        onCrash={() => {
          throw new Error('reporter down');
        }}
      >
        <Boom />
      </ScreenFrame>,
    );
    expect(screen.getByText('Something went wrong.')).toBeTruthy();
  });
});

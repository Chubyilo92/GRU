import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { createFakeAnalytics, createFakeCrash, createMemoryStore } from '@grumani/adapters';
import { ServicesProvider } from '../shared/services';
import { TabShell } from './TabShell';

/** M1a: the Sam test screen opens from the Me tab's development buttons, and ‹ back returns, with the tab bar still there. */
it('Me > Sam test opens the test screen and back closes it', async () => {
  await render(
    <ServicesProvider services={{ analytics: createFakeAnalytics(), crash: createFakeCrash(), store: createMemoryStore() }}>
      <TabShell />
    </ServicesProvider>,
  );
  await fireEvent.press(screen.getByTestId('tab-me'));
  await waitFor(() => expect(screen.getByTestId('dev-sam-test')).toBeTruthy());
  await fireEvent.press(screen.getByTestId('dev-sam-test'));
  expect(screen.getByTestId('sam-test')).toBeTruthy();
  expect(screen.getByTestId('sam-test-canvas')).toBeTruthy();
  expect(screen.getByTestId('tab-bar')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('sam-test-back'));
  expect(screen.queryByTestId('sam-test')).toBeNull();
  expect(screen.getByTestId('dev-sam-test')).toBeTruthy();
});

/** M1b: the item test screen opens the same way and shows the first items with Sam drawn. */
it('Me > Item test opens the item screen and back closes it', async () => {
  await render(
    <ServicesProvider services={{ analytics: createFakeAnalytics(), crash: createFakeCrash(), store: createMemoryStore() }}>
      <TabShell />
    </ServicesProvider>,
  );
  await fireEvent.press(screen.getByTestId('tab-me'));
  await waitFor(() => expect(screen.getByTestId('dev-item-test')).toBeTruthy());
  await fireEvent.press(screen.getByTestId('dev-item-test'));
  expect(screen.getByTestId('item-test')).toBeTruthy();
  expect(screen.getByTestId('item-top-white-tee')).toBeTruthy();
  expect(screen.getByTestId('tab-bar')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('item-test-back'));
  expect(screen.queryByTestId('item-test')).toBeNull();
});

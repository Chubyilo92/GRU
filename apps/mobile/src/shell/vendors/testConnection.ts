import Storage from 'expo-sqlite/kv-store';

/**
 * Test builds only: "no connection" for the phone check. The test phone reaches its server through a cable, so airplane
 * mode does not cut it off. grumani://test/offline makes every call fail as with no connection, also after the app is
 * closed and opened again, until grumani://test/online. Never read in a store build.
 */
const KEY = 'test:offline';
const on = () => process.env.EXPO_PUBLIC_TEST_TOOLS === 'true';

export function readConnectionLink(link: string): boolean {
  const m = on() ? link.match(/^grumani:\/\/test\/(offline|online)(?:[/?#]|$)/) : null;
  if (!m) return false;
  Storage.setItemSync(KEY, m[1] === 'offline' ? '1' : '');
  return true;
}

export function cutOff(): boolean {
  return on() && Storage.getItemSync(KEY) === '1';
}

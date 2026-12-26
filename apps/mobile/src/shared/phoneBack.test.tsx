import { visitTab } from './phoneBack';

const walk = (...tabs: string[]) => tabs.reduce<string[]>((v, t) => visitTab(v, t), ['home']);

describe('the tabs Android back goes through (owner, 26 Dec)', () => {
  it('goes back to the tab before, Home at the bottom, each other tab once', () => {
    expect(walk()).toEqual(['home']);
    expect(walk('home')).toEqual(['home']);
    expect(walk('shop')).toEqual(['home', 'shop']);
    expect(walk('shop', 'shop')).toEqual(['home', 'shop']);
    expect(walk('shop', 'me')).toEqual(['home', 'shop', 'me']);
    // Me, then a Grumani: Home on top; back returns to Me.
    expect(walk('me', 'home')).toEqual(['home', 'me', 'home']);
    expect(walk('shop', 'home', 'shop')).toEqual(['home', 'shop']);
  });
  it('however long the visit, never more than six presses to leave, and always from Home', () => {
    const tabs = ['home', 'chat', 'journey', 'shop', 'me'];
    let v = ['home'];
    for (let i = 0; i < 500; i++) {
      v = visitTab(v, tabs[(i * 7 + (i % 3)) % 5]!);
      expect(v.length).toBeLessThanOrEqual(6);
      expect(v[0]).toBe('home');
      expect(v.every((t, k) => k === 0 || t !== v[k - 1])).toBe(true);
    }
  });
});

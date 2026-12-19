import { isStillLink, isStillMotion, setStillMotion } from './stillMotion';

describe('still pictures for the Android phone check', () => {
  it('reads only its own link', () => {
    expect(isStillLink('grumani://test/still')).toBe(true);
    expect(isStillLink('grumani://test/stillness')).toBe(false);
    expect(isStillLink('grumani://i/ABCDEFGH')).toBe(false);
    expect(isStillLink('https://grumani.app/test/still')).toBe(false);
  });
  it('switches on and off', () => {
    expect(isStillMotion()).toBe(false);
    setStillMotion(true);
    expect(isStillMotion()).toBe(true);
    setStillMotion(false);
    expect(isStillMotion()).toBe(false);
  });
});

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { communityRules } from './communityRules';
import { fill, messages } from './messages';

describe('text the app shows', () => {
  it('the Community rules in the app are the ones in content/community-rules.md', () => {
    const md = readFileSync(resolve(__dirname, '../../../content/community-rules.md'), 'utf8');
    expect(md.split('\n').slice(4).join('\n').trim()).toBe(communityRules);
  });

  it('fills placeholders and leaves unknown ones visible', () => {
    expect(fill(messages.notices.noLongerIn, { group: 'The Lads' })).toBe("You're no longer in The Lads");
    expect(fill('{a} {b}', { a: 1 })).toBe('1 {b}');
  });
});

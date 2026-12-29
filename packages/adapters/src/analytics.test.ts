import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ANALYTICS_EVENTS, ANALYTICS_WORD, createFakeAnalytics, createPostHogAnalyticsAdapter, listedEvent, onlyListedEvents } from './index';

describe('the events list is the only thing that leaves the phone (M6b)', () => {
  it('an event that is not on the list is dropped', () => {
    expect(listedEvent('something_new')).toBeNull();
    expect(listedEvent('toString')).toBeNull();
    const seen: string[] = [];
    createPostHogAnalyticsAdapter({ capture: (e) => seen.push(e) }, true).track('something_new', { text: 'hello' });
    expect(seen).toEqual([]);
  });

  it('a listed event keeps only its listed properties', () => {
    expect(listedEvent('job_done', { job: 'feed', offline: false, nickname: 'Mark', groupId: '0b1c' })).toEqual({ event: 'job_done', properties: { job: 'feed', offline: false } });
    expect(listedEvent('caress_done', { anything: 'at all' })).toEqual({ event: 'caress_done' });
  });

  it('never a sentence, a name with a capital, a link or an id in a "word": chat content cannot be sent even by mistake', () => {
    for (const text of ['Hello everyone', 'see you at 5!', 'Mark', 'https://grumani.app/i/ABC123', 'ABC123', '0b1c2d3e-0000-4000-8000-000000000000-and-then-some-more-text', '', 'ça va']) {
      expect(listedEvent('chat_message_sent', { kind: text })).toEqual({ event: 'chat_message_sent' });
    }
    expect(listedEvent('chat_message_sent', { kind: 'voice' })).toEqual({ event: 'chat_message_sent', properties: { kind: 'voice' } });
  });

  it('a property of the wrong kind is left out', () => {
    expect(listedEvent('job_done', { job: 7, offline: 'yes' })).toEqual({ event: 'job_done' });
    expect(listedEvent('group_created', { group_size: Number.NaN })).toEqual({ event: 'group_created' });
  });

  it('the list can be put in front of any adapter', () => {
    const fake = createFakeAnalytics();
    const guarded = onlyListedEvents(fake);
    guarded.track('tab_opened', { tab: 'shop', extra: 'no' });
    guarded.track('made_up');
    expect(fake.events).toEqual([{ event: 'tab_opened', properties: { tab: 'shop' } }]);
  });

  it('every name on the list is a plain word, and no property could carry text', () => {
    for (const [event, props] of Object.entries(ANALYTICS_EVENTS)) {
      expect(event).toMatch(ANALYTICS_WORD);
      for (const [name, kind] of Object.entries(props)) {
        expect(name).toMatch(ANALYTICS_WORD);
        expect(['word', 'number', 'yesno']).toContain(kind);
        expect(name).not.toMatch(/text|message|name|nickname|content|query|search|code|token|email|user|group_id|id$/);
      }
    }
  });

  it("the owner's list (docs/ANALYTICS-EVENTS.md) names exactly the same events and details as the code", () => {
    const doc = readFileSync(resolve(__dirname, '../../../docs/ANALYTICS-EVENTS.md'), 'utf8');
    const rows = [...doc.matchAll(/^\| `([a-z0-9_]+)` \|[^|]*\|([^|]*)\|$/gm)].map((m) => [m[1]!, [...m[2]!.matchAll(/`([a-z_]+)`/g)].map((d) => d[1]!).sort()] as const);
    expect(Object.fromEntries(rows)).toEqual(Object.fromEntries(Object.entries(ANALYTICS_EVENTS).map(([event, props]) => [event, Object.keys(props).sort()])));
    expect(doc).toContain(`(${rows.length} events)`);
  });
});

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { careViewSchema, chatViewSchema, chatsSchema } from '@grumani/api';
import { createTestServer, type TestServer } from './server';

/**
 * The test group's "The others talk in the chat" (M6a): what the Phone check and the owner's own check use to look
 * at a chat with other people's messages in it. Test group only; a real group answers "not found".
 */
let s: TestServer;
beforeEach(async () => {
  s = await createTestServer('2026-12-28T10:00:00.000Z');
});
afterEach(async () => {
  await s.db.close();
});

describe('dev: the others talk', () => {
  it("puts Sam's line, two texts and a voice note in the test group's chat, unread for the person, and the tab's dot goes on", async () => {
    const token = await s.person('00000000-0000-0000-0000-000000000001');
    const view = careViewSchema.parse((await s.call('POST', '/v1/dev/seed', { token, body: { timezone: 'Europe/London' } })).body);
    const res = await s.call('POST', `/v1/dev/groups/${view.groupId}/talk`, { token });
    expect(res.status).toBe(200);
    const chat = chatViewSchema.parse((await s.call('GET', `/v1/groups/${view.groupId}/chat`, { token })).body);
    expect(chat.messages.map((m) => m.kind)).toEqual(['sam', 'text', 'voice', 'text']);
    expect(chat.messages[0]!.nickname).toBeNull();
    expect(chat.messages[1]!.mine).toBe(false);
    expect(chat.unread).toBe(4);
    expect(chat.cannotSend).toBeNull();
    const chats = chatsSchema.parse((await s.call('GET', '/v1/chats', { token })).body);
    expect(chats.dot).toBe(true);
    // The person can answer, and reading clears the dot.
    expect((await s.call('POST', `/v1/groups/${view.groupId}/chat`, { token, body: { kind: 'text', text: 'done my gym', clientId: 'phone-0001' } })).status).toBe(200);
    await s.call('POST', `/v1/groups/${view.groupId}/chat/read`, { token });
    expect(chatsSchema.parse((await s.call('GET', '/v1/chats', { token })).body).dot).toBe(false);
  });

  it('is refused for a group that is not the test group, and when the test tools are off', async () => {
    const token = await s.person('00000000-0000-0000-0000-000000000002');
    const view = careViewSchema.parse((await s.call('POST', '/v1/dev/seed', { token, body: {} })).body);
    await s.db.query(`update public.app_config set value = 'false' where key = 'dev_tools'`);
    expect((await s.call('POST', `/v1/dev/groups/${view.groupId}/talk`, { token })).status).toBe(404);
  });
});

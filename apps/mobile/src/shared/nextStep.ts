import { useMemo } from 'react';
import { fill, messages } from '@grumani/config';
import { pronouns } from '@grumani/core';
import type { CareView } from '@grumani/api';
import { useMe } from './me';
import { useNavigation } from './navigation';
import { useChatOpened, useShopDue } from './shopNews';
import { chatLine, chatRow, useChats } from './chats';

/**
 * What to do next once your own job is done (owner, 25 Dec: never "All done. See you tomorrow"). One step at a time, in
 * this order, and what was already done today is skipped: caress him, look in the shop (only when it is open; a look before the caress does not count, owner 29 Dec), then the
 * chat (or, alone in the group, invite someone). Plain words that can be read every day; the jokes are Sam's.
 * The same step shows on the points after a game, on Day complete and on Home's card.
 */
export interface NextStep {
  type: 'caress' | 'shop' | 'chat' | 'invite';
  title: string;
  sub: string;
  label: string;
}

export function nextStep(view: CareView, on: { /** His shop is open and was not opened today since the caress. */ shopDue?: boolean; alone?: boolean; chatOpened?: boolean; /** M6a: the unread count or the last message, once there are messages. */ chatLine?: string | null } = {}): NextStep {
  const t = messages.next;
  const words = { name: view.name, ...pronouns(view.base) };
  if (!view.caress.doneByMe) return { type: 'caress', title: fill(t.caress, words), sub: fill(t.caressSub, words), label: messages.today.caress };
  if (on.shopDue) return { type: 'shop', title: fill(t.shop, words), sub: messages.shop.newItems, label: t.shopGo };
  if (on.alone) return { type: 'invite', title: fill(t.invite, words), sub: fill(t.inviteSub, words), label: t.inviteGo };
  const jobs = { done: view.jobsDone, total: view.jobsTotal };
  // Everything is done and the chat was opened: what changes tomorrow, and the chat stays one tap away.
  if (on.chatOpened && view.sam.tomorrow)
    return { type: 'chat', title: fill(t.tomorrow, { change: view.sam.tomorrow }), sub: fill(jobs.done === jobs.total ? t.chatSub : t.tomorrowIf, jobs), label: t.chatGo };
  return { type: 'chat', title: t.chat, sub: on.chatLine ?? fill(t.chatSub, jobs), label: t.chatGo };
}

/** The step for this Grumani now, and the way there. The caress happens on Home, so `go` for it leads Home. */
export function useNextStep(view: CareView | null): { step: NextStep; go: () => void } | null {
  const nav = useNavigation();
  const { me } = useMe();
  const groupId = view?.groupId;
  const shopDue = useShopDue(groupId);
  const chatOpened = useChatOpened(groupId);
  const line = chatLine(chatRow(useChats().chats, groupId));
  const alone = me?.groups.find((g) => g.id === groupId)?.memberCount === 1;
  return useMemo(() => {
    if (!view) return null;
    const step = nextStep(view, { shopDue, alone, chatOpened, chatLine: line });
    const go = () => {
      if (step.type === 'shop') nav.shop?.();
      else if (step.type === 'chat') nav.chat?.();
      else if (step.type === 'invite') nav.open({ name: 'group', groupId: view.groupId });
      else nav.home?.(view.groupId);
    };
    return { step, go };
  }, [view, shopDue, alone, chatOpened, line, nav]);
}

import { Pressable, ScrollView, Text, View } from 'react-native';
import { config, messages } from '@grumani/config';
import { chatListOrder, systemClock } from '@grumani/core';
import type { Chats, GroupSummary } from '@grumani/api';
import { colour, font, InitialCircle, radius, space } from '@grumani/ui';
import { cachedCare } from '../../shared/care';
import { LineIcon } from '../../shared/icons';
import { useNavigation } from '../../shared/navigation';
import { useAppServices } from '../../shared/services';
import { Face } from '../../shared/switcher';
import { listTime } from './time';

/**
 * The chat list, the Chat tab's first screen (Doc 2 section 5; Grumani-chats.png 2): one row per Grumani with Sam's
 * face as he looks now, the group's name, the last message, its time and the unread count. Rows that need you come
 * first (an open vote, unread messages), then the latest. One still being built says "Chat opens at birth" and opens
 * the live board. Under the list: "Got another group chat?" with New Grumani +200.
 */
export function ChatList({ groups, chats, onOpen }: { groups: readonly GroupSummary[]; chats: Chats | null; onOpen: (groupId: string) => void }) {
  const nav = useNavigation();
  const { device } = useAppServices();
  const t = messages.chat;
  const now = systemClock.now();
  const born = groups.filter((g) => g.state !== 'building');
  const rows = chatListOrder(born.map((g) => ({ g, ...(chats?.chats.find((c) => c.groupId === g.id) ?? { groupId: g.id, unread: 0, voteWaiting: false, lastAt: new Date(0).toISOString(), last: null }) })));
  const building = groups.filter((g) => g.state === 'building');
  const atLimit = groups.length >= config.groups.maxGroupsPerPerson;
  return (
    <ScrollView testID="chat-list" style={{ flex: 1, backgroundColor: colour.white }} contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: space.xl }}>
      <Text accessibilityRole="header" style={{ fontFamily: font.display, fontSize: 30, color: colour.black, marginTop: space.md, marginBottom: space.sm, marginLeft: 4 }}>
        {t.listTitle}
      </Text>
      {rows.map(({ g, unread, lastAt, last }) => {
        const care = cachedCare(g.id);
        return (
          <Pressable key={g.id} testID={`chat-row-${g.name}`} accessibilityRole="button" onPress={() => onOpen(g.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: colour.grey.line }}>
            {care ? <Face view={care} size={50} /> : <InitialCircle letter={([...g.name.trim()][0] ?? '?').toLocaleUpperCase()} size={50} />}
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 16, color: colour.black }}>
                {g.name}
              </Text>
              <Text testID={`chat-row-last-${g.name}`} numberOfLines={1} style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2 }}>
                {last ?? ''}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <Text style={{ fontFamily: font.regular, fontSize: 12, color: colour.grey.text2 }}>{new Date(lastAt).getTime() > 0 ? listTime(lastAt, now, device.timezone()) : ''}</Text>
              {unread > 0 ? (
                <View testID={`chat-row-unread-${g.name}`} style={{ minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colour.lime, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
                  <Text style={{ fontFamily: font.bold, fontSize: 11, color: colour.black }}>{unread > 99 ? '99+' : unread}</Text>
                </View>
              ) : null}
            </View>
          </Pressable>
        );
      })}
      {building.map((g) => (
        <Pressable key={g.id} testID={`chat-row-${g.name}`} accessibilityRole="button" onPress={() => nav.open({ name: 'buildEntry', groupId: g.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: colour.grey.line }}>
          <View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: colour.limeTint, alignItems: 'center', justifyContent: 'center' }}>
            <LineIcon name="clock" size={22} />
          </View>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 16, color: colour.black }}>
              {g.name}
            </Text>
            <Text numberOfLines={1} style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2 }}>
              {t.opensAtBirth}
            </Text>
          </View>
        </Pressable>
      ))}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, paddingVertical: space.lg }}>
        <Text style={{ flex: 1, fontFamily: font.bold, fontSize: 16, color: colour.black }}>{t.another}</Text>
        <Pressable testID="chat-list-new" accessibilityRole="button" disabled={atLimit} onPress={() => nav.open({ name: 'createGroup' })} style={{ flexDirection: 'row', gap: 5, backgroundColor: atLimit ? colour.grey.chip : colour.black, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 9 }}>
          <Text style={{ fontFamily: font.semibold, fontSize: 13, color: atLimit ? colour.grey.text3 : colour.white }}>{messages.me.newGrumani.replace(/^\+\s*/, '')}</Text>
          <Text style={{ fontFamily: font.bold, fontSize: 13, color: atLimit ? colour.grey.text3 : colour.lime }}>{messages.me.bonus}</Text>
        </Pressable>
      </View>
      <Text style={{ fontFamily: font.regular, fontSize: 12, color: colour.grey.text2, textAlign: 'center', marginTop: space.sm }}>{t.disappear}</Text>
    </ScrollView>
  );
}

/** The Chat tab of a Grumani nobody has seen yet (Grumani-chat-more.png 7): one line, and the privacy line under it. */
export function ChatBeforeBirth({ name }: { name: string }) {
  const t = messages.chat;
  return (
    <View testID="chat-before-birth" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.md, backgroundColor: colour.grey.bg }}>
      <Text style={{ fontFamily: font.display, fontSize: 24, color: colour.black, textAlign: 'center' }}>{t.opensWhenBorn.replace('{name}', name)}</Text>
      <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: colour.limeTint, alignItems: 'center', justifyContent: 'center', marginTop: space.lg }}>
        <LineIcon name="lock" size={22} />
      </View>
      <Text style={{ fontFamily: font.bold, fontSize: 15, color: colour.black, textAlign: 'center' }}>{t.privacyTitle}</Text>
      <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2, textAlign: 'center' }}>{t.privacyShort}</Text>
    </View>
  );
}

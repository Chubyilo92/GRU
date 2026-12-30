import { useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { config, fill, messages } from '@grumani/config';
import type { ChatMessage, GroupSummary } from '@grumani/api';
import { Button, colour, font, InitialCircle, radius, Sheet, space } from '@grumani/ui';
import { useCachedCare } from '../../shared/care';
import { LineIcon } from '../../shared/icons';
import { useNavigation } from '../../shared/navigation';
import { usePhoneBack } from '../../shared/phoneBack';
import { useAppServices } from '../../shared/services';
import { useChatSeen } from '../../shared/shopNews';
import { Face } from '../../shared/switcher';
import { GifBubble, GifSheet } from './GifSheet';
import { banDate, sayable } from './time';
import { newClientId, useChat } from './useChat';
import { MicButton, RecordingRow, useRecorder, VoiceBubble } from './Voice';

/** Kept outside "screen:": once seen, the first-time sheet never comes back (decided 14 Dec). */
export const PRIVACY_SEEN_KEY = 'chat:privacy-seen';

type Shown = ChatMessage & { waiting?: boolean };

/**
 * Inside a chat (Doc 2 section 5; Grumani-chats.png 3, -chat-m6a.png, -chat-more.png, -chat-privacy.png).
 * Header: back to the list (when there is one), Sam's face, the group's name and "Sam · Day 6 · 5 members", Invite.
 * Messages from people and from Sam; text, emoji, GIFs and voice notes; long-press: Report, Block.
 * `cards` are the vote cards, drawn by their own features and handed in by the shell.
 */
export function ChatScreen({ group, onBack, cards }: { group: GroupSummary; /** Back to the chat list; missing when this person has one Grumani. */ onBack?: () => void; cards?: ReactNode }) {
  const { api, device, store } = useAppServices();
  const nav = useNavigation();
  const t = messages.chat;
  // The keyboard is measured from the top of the screen, the chat starts below the safe area (as packages/ui Page).
  const topInset = useContext(SafeAreaInsetsContext)?.top ?? 0;
  const care = useCachedCare(group.id);
  const name = care?.name ?? group.mascotName ?? messages.me.defaultName;
  const chat = useChat(group.id);
  const { view } = chat;
  useChatSeen(group.id, care?.now ?? null);
  

  const [text, setText] = useState('');
  const [gifs, setGifs] = useState(false);
  const [menu, setMenu] = useState<Shown | null>(null);
  const [reported, setReported] = useState<{ id: string; after: string | null }[]>([]);
  const [privacy, setPrivacy] = useState(false);
  const [busy, setBusy] = useState(false);
  // Android's back closes what is open on top first (the long-press menu), then goes back to the list.
  usePhoneBack(!!menu || !!onBack, () => (menu ? setMenu(null) : onBack?.()));
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  // New messages bring the chat to its end only while the person is there: reading further up is left alone.
  const atEnd = useRef(true);

  // The first time this person opens any chat: the one-time sheet.
  useEffect(() => {
    let alive = true;
    void store
      .getItem(PRIVACY_SEEN_KEY)
      .catch(() => 'unknown')
      .then((seen) => alive && !seen && setPrivacy(true));
    return () => {
      alive = false;
    };
  }, [store]);
  const closePrivacy = () => {
    setPrivacy(false);
    void store.setItem(PRIVACY_SEEN_KEY, '1').catch(() => {});
  };

  const sendText = () => {
    setMenu(null);
    atEnd.current = true;
    const say = text.trim();
    if (!sayable(say)) return;
    setText('');
    void chat.send({ kind: 'text', text: say });
  };

  /** A recording goes to its place first, then the message is sent. It needs a connection. */
  const [voiceFailed, setVoiceFailed] = useState(false);
  const sendVoice = async (r: { uri: string; seconds: number }) => {
    if (!device.voice) return;
    setVoiceFailed(false);
    try {
      const place = await api.chatVoice(group.id);
      await device.voice.upload(r.uri, place.uploadUrl);
      await chat.send({ kind: 'voice', path: place.path, seconds: r.seconds, clientId: newClientId() });
    } catch {
      setVoiceFailed(true);
    }
  };
  const recorder = useRecorder(device.voice, (r) => void sendVoice(r));
  const recording = recorder.seconds !== null;

  const invite = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const g = await api.group(group.id);
      await device.share(fill(messages.group.shareMessage, { code: g.inviteCode, link: g.inviteLink }));
    } catch {
      // The Group sheet has the same button; nothing is broken here.
      nav.open({ name: 'group', groupId: group.id });
    } finally {
      setBusy(false);
    }
  };

  const report = async (m: Shown) => {
    setMenu(null);
    const list = chat.messages;
    const i = list.findIndex((x) => x.id === m.id);
    try {
      await chat.report(m.id);
      setReported((r) => [...r, { id: m.id, after: i > 0 ? list[i - 1]!.id : null }]);
    } catch {
      void chat.refresh();
    }
  };
  const block = async (m: Shown) => {
    setMenu(null);
    if (m.from) await chat.block(m.from).catch(() => {});
  };

  const count = group.memberCount === 1 ? t.oneMember : fill(t.members, { n: group.memberCount });
  const sub = [name, care ? fill(t.day, { day: care.sam.day }) : null, count].filter(Boolean).join(' · ');
  const cannot = view?.cannotSend ?? null;
  const note = chat.offline ? t.offline : voiceFailed ? `${config.resilience.errorTitle} ${config.resilience.errorAction}` : chat.said;
  const reportedLine = (key: string) => (
    <View key={key} testID="chat-reported" style={{ alignSelf: 'center', backgroundColor: colour.grey.chip, borderRadius: radius.md, paddingHorizontal: space.lg, paddingVertical: 6, marginVertical: 4 }}>
      <Text style={{ fontFamily: font.regular, fontSize: 12, color: colour.grey.text2 }}>{t.reported}</Text>
    </View>
  );

  return (
    <KeyboardAvoidingView testID="chat-screen" behavior="padding" keyboardVerticalOffset={topInset} style={{ flex: 1, backgroundColor: colour.grey.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm, backgroundColor: colour.white, borderBottomWidth: 1, borderBottomColor: colour.grey.line }}>
        {onBack ? (
          <Pressable testID="chat-back" accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} hitSlop={12} style={{ paddingVertical: 6, paddingRight: 2 }}>
            <LineIcon name="back" size={22} weight={2} />
          </Pressable>
        ) : null}
        <Pressable testID="chat-header" accessibilityRole="button" accessibilityLabel={group.name} onPress={() => nav.open({ name: 'group', groupId: group.id })} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          {care ? <Face view={care} size={36} /> : <InitialCircle letter={([...group.name.trim()][0] ?? '?').toLocaleUpperCase()} size={36} />}
          <View style={{ flex: 1 }}>
            <Text testID="chat-name" numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 16, color: colour.black }}>
              {group.name}
            </Text>
            <Text testID="chat-sub" numberOfLines={1} style={{ fontFamily: font.regular, fontSize: 12, color: colour.grey.text2 }}>
              {sub}
            </Text>
          </View>
        </Pressable>
        <Pressable testID="chat-invite" accessibilityRole="button" disabled={busy} onPress={() => void invite()} style={{ backgroundColor: colour.black, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8 }}>
          <Text style={{ fontFamily: font.semibold, fontSize: 13, color: colour.white }}>{t.invite}</Text>
        </Pressable>
      </View>

      <ScrollView ref={scroll} testID="chat-messages" keyboardShouldPersistTaps="handled" onScrollBeginDrag={() => setMenu(null)} scrollEventThrottle={64} onScroll={(e) => {
          const n = e.nativeEvent;
          atEnd.current = n.contentOffset.y + n.layoutMeasurement.height >= n.contentSize.height - 120;
        }} onContentSizeChange={() => atEnd.current && scroll.current?.scrollToEnd({ animated: false })} contentContainerStyle={{ padding: space.md, gap: 4, flexGrow: 1 }}>
        <Text testID="chat-disappear" style={{ fontFamily: font.regular, fontSize: 12, color: colour.grey.text2, textAlign: 'center', marginBottom: space.sm }}>
          {t.disappear}
        </Text>
        {chat.more ? (
          <Pressable testID="chat-earlier" accessibilityRole="button" disabled={chat.loadingOlder} onPress={() => void chat.loadOlder()} style={{ alignSelf: 'center', paddingVertical: 6, paddingHorizontal: space.lg }}>
            <Text style={{ fontFamily: font.semibold, fontSize: 13, color: colour.black }}>{t.earlier}</Text>
          </Pressable>
        ) : null}
        {!view && chat.messages.length === 0 ? (
          chat.failed ? (
            <View testID="chat-failed" style={{ alignItems: 'center', gap: space.md, marginTop: space.xxl }}>
              <Text style={{ fontFamily: font.regular, fontSize: 15, color: colour.grey.text2 }}>{config.resilience.errorTitle}</Text>
              <Button testID="chat-retry" label={config.resilience.errorAction.replace(/\.$/, '')} onPress={() => void chat.refresh()} />
            </View>
          ) : (
            <View testID="chat-loading" style={{ gap: space.md }}>
              {[220, 160, 240].map((w, i) => (
                <View key={i} style={{ width: w, height: 44, borderRadius: radius.lg, backgroundColor: colour.grey.line, alignSelf: i === 2 ? 'flex-end' : 'flex-start' }} />
              ))}
            </View>
          )
        ) : null}
        {reported.filter((r) => r.after === null).map((r) => reportedLine(`r-${r.id}`))}
        {chat.messages.map((m, i) => {
          const before = chat.messages[i - 1];
          const key = (x: Shown) => (x.kind === 'sam' ? 'sam' : x.from);
          const named = !m.mine && (!before || before.mine || key(before) !== key(m));
          // The creator bonus card (02 section 5): the line, and New Grumani +200 under it.
          if (m.kind === 'card')
            return (
              <View key={m.id} testID={`chat-card-${m.id}`} style={{ alignSelf: 'center', alignItems: 'center', gap: space.sm, backgroundColor: colour.white, borderRadius: radius.lg, paddingVertical: space.md, paddingHorizontal: space.lg, marginVertical: space.sm, maxWidth: '88%' }}>
                <Text style={{ fontFamily: font.semibold, fontSize: 14, lineHeight: 19, color: colour.black, textAlign: 'center' }}>{m.text ?? ''}</Text>
                <Pressable testID="chat-card-new" accessibilityRole="button" onPress={() => nav.open({ name: 'createGroup' })} style={{ flexDirection: 'row', gap: 5, backgroundColor: colour.black, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 9 }}>
                  <Text style={{ fontFamily: font.semibold, fontSize: 13, color: colour.white }}>{messages.me.newGrumani.replace(/^\+\s*/, '')}</Text>
                  <Text style={{ fontFamily: font.bold, fontSize: 13, color: colour.lime }}>{messages.me.bonus}</Text>
                </Pressable>
              </View>
            );
          // 02 section 5: a message of yours the review removed is one line, that only you are sent.
          if (m.removed)
            return (
              <View key={m.id} testID="chat-removed" style={{ alignSelf: 'center', backgroundColor: colour.grey.chip, borderRadius: radius.md, paddingHorizontal: space.lg, paddingVertical: 6, marginVertical: 4 }}>
                <Text style={{ fontFamily: font.regular, fontSize: 12, color: colour.grey.text2, textAlign: 'center' }}>{t.removed}</Text>
              </View>
            );
          return (
            <View key={m.id}>
              <Bubble m={m} name={name} showName={named} voice={device.voice} onPress={() => setMenu(null)} onLongPress={m.mine || m.kind === 'sam' || m.waiting || !m.from ? undefined : () => setMenu(m)} chosen={menu?.id === m.id} />
              {menu?.id === m.id ? (
                <View testID="chat-menu" style={{ alignSelf: 'flex-start', marginTop: 6, marginLeft: space.sm, minWidth: 190, backgroundColor: colour.white, borderRadius: radius.md, borderWidth: 1, borderColor: colour.grey.line, overflow: 'hidden' }}>
                  <Pressable testID="chat-report" accessibilityRole="button" onPress={() => void report(m)} style={{ paddingVertical: 12, paddingHorizontal: space.lg, borderBottomWidth: 1, borderBottomColor: colour.grey.line }}>
                    <Text style={{ fontFamily: font.semibold, fontSize: 15, color: colour.black }}>{t.report}</Text>
                  </Pressable>
                  <Pressable testID="chat-block" accessibilityRole="button" onPress={() => void block(m)} style={{ paddingVertical: 12, paddingHorizontal: space.lg }}>
                    <Text style={{ fontFamily: font.semibold, fontSize: 15, color: colour.black }}>{fill(t.block, { name: m.nickname ?? '' })}</Text>
                  </Pressable>
                </View>
              ) : null}
              {reported.filter((r) => r.after === m.id).map((r) => reportedLine(`r-${r.id}`))}
            </View>
          );
        })}
        {cards}
      </ScrollView>

      {note ? (
        <Text testID="chat-note" style={{ fontFamily: font.regular, fontSize: 12, color: colour.grey.text2, textAlign: 'center', paddingHorizontal: space.lg, paddingTop: 4 }}>
          {note}
        </Text>
      ) : null}
      {cannot ? (
        <View testID={`chat-cannot-${cannot}`} style={{ margin: space.md, backgroundColor: colour.grey.chip, borderRadius: radius.lg, paddingVertical: space.md, paddingHorizontal: space.lg }}>
          <Text style={{ fontFamily: font.semibold, fontSize: 14, color: colour.grey.text2, textAlign: 'center' }}>
            {cannot === 'solo' ? t.solo : fill(t.banned, { date: view?.bannedUntil ? banDate(view.bannedUntil, device.timezone()) : '', name })}
          </Text>
        </View>
      ) : (
        <View testID="chat-input-row" style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md }}>
          {recording ? (
            <RecordingRow seconds={recorder.seconds ?? 0} />
          ) : (
            <>
              {view?.gifsEnabled !== false ? (
                <Pressable testID="chat-gif" accessibilityRole="button" accessibilityLabel={t.gifTitle} onPress={() => setGifs(true)} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colour.white, borderWidth: 1, borderColor: colour.grey.line, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontFamily: font.bold, fontSize: 12, color: colour.black }}>{t.gifButton}</Text>
                </Pressable>
              ) : null}
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: colour.white, borderRadius: 22, borderWidth: 1, borderColor: colour.grey.line, paddingLeft: space.lg, paddingRight: 6, minHeight: 44 }}>
                <TextInput ref={input} testID="chat-input" value={text} onChangeText={setText} placeholder={t.placeholder} placeholderTextColor={colour.grey.text3} maxLength={config.chat.textMaxLength} multiline submitBehavior="submit" onSubmitEditing={sendText} returnKeyType="send" style={{ flex: 1, maxHeight: 110, paddingVertical: 10, fontFamily: font.regular, fontSize: 16, color: colour.black }} />
                {/* The phone's own keyboard has the emoji: the face opens it. */}
                <Pressable testID="chat-emoji" accessibilityRole="button" accessibilityLabel="Emoji" onPress={() => input.current?.focus()} hitSlop={6} style={{ paddingHorizontal: 6 }}>
                  <Text style={{ fontSize: 20 }}>😊</Text>
                </Pressable>
              </View>
            </>
          )}
          {sayable(text) && !recording ? (
            <Pressable testID="chat-send" accessibilityRole="button" accessibilityLabel="Send" onPress={sendText} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colour.black, alignItems: 'center', justifyContent: 'center' }}>
              <LineIcon name="send" size={20} weight={2.2} tint={colour.white} />
            </Pressable>
          ) : device.voice ? (
            <MicButton recording={recording} handlers={recorder.handlers} />
          ) : null}
        </View>
      )}

      {gifs ? (
      <GifSheet
        visible
        onClose={() => setGifs(false)}
        onPick={(g) => {
          setGifs(false);
          void chat.send({ kind: 'gif', gifId: g.id, preview: g.preview });
        }}
      />
      ) : null}

      {/* The first time in the chat (Grumani-chat-privacy.png 5): × or Got it, never shown again. */}
      {privacy ? (
      <Sheet visible onClose={closePrivacy} testID="chat-privacy">
        <View style={{ marginTop: -42, width: 60, height: 60, borderRadius: 18, backgroundColor: colour.limeTint, alignItems: 'center', justifyContent: 'center' }}>
          <LineIcon name="lock" size={28} />
        </View>
        <Text accessibilityRole="header" style={{ fontFamily: font.display, fontSize: 26, lineHeight: 30, color: colour.black }}>
          {t.privacyTitle}
        </Text>
        <Text style={{ fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: colour.grey.text2 }}>{t.privacyBody}</Text>
        <Button testID="chat-privacy-ok" label={t.gotIt} onPress={closePrivacy} />
      </Sheet>
      ) : null}
    </KeyboardAvoidingView>
  );
}

function Bubble({ m, name, showName, voice, onPress, onLongPress, chosen }: { onPress: () => void; m: Shown; name: string; showName: boolean; voice: ReturnType<typeof useAppServices>['device']['voice']; onLongPress?: () => void; chosen: boolean }) {
  const mine = m.mine;
  const who = m.kind === 'sam' ? name : m.nickname;
  const plain = m.kind === 'gif' && m.gif;
  return (
    <View style={{ alignItems: mine ? 'flex-end' : 'flex-start', marginTop: showName ? space.sm : 0 }}>
      {showName && who ? (
        <Text testID={`chat-from-${m.id}`} style={{ fontFamily: font.semibold, fontSize: 11, color: colour.grey.text2, marginLeft: space.md, marginBottom: 3 }}>
          {who}
        </Text>
      ) : null}
      <Pressable
        testID={`chat-message-${m.id}`}
        accessibilityLabel={m.text ?? (m.kind === 'gif' ? 'GIF' : m.kind === 'voice' ? messages.chat.voiceNote : '')}
        onPress={onPress}
        onLongPress={onLongPress}
        delayLongPress={350}
        style={{
          maxWidth: '82%',
          opacity: m.waiting ? 0.55 : 1,
          borderRadius: radius.lg,
          borderWidth: chosen ? 2 : 0,
          borderColor: colour.lime,
          ...(plain ? {} : { backgroundColor: mine ? colour.black : colour.white, paddingHorizontal: space.md + 2, paddingVertical: 10 }),
        }}
      >
        {m.kind === 'gif' && m.gif ? (
          <GifBubble id={m.id} preview={m.gif.preview} />
        ) : m.kind === 'voice' && m.voice ? (
          <VoiceBubble id={m.id} seconds={m.voice.seconds} url={m.voice.url} mine={mine} voice={voice} />
        ) : (
          <Text testID={`chat-text-${m.id}`} style={{ fontFamily: font.regular, fontSize: 15, lineHeight: 20, color: mine ? colour.white : colour.black }}>
            {m.text ?? ''}
          </Text>
        )}
      </Pressable>
    </View>
  );
}

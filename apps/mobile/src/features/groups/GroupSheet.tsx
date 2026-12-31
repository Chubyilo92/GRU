import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { config, fill, messages } from '@grumani/config';
import { checkGroupName, deleteConfirmationMatches, nextCreator } from '@grumani/core';
import type { GroupDetail, MemberView } from '@grumani/api';
import { Button, colour, Field, font, InitialCircle, Notice, Row, ScreenFrame, SectionLabel, Sheet, space, Tag } from '@grumani/ui';
import { useAppServices } from '../../shared/services';
import { useNavigation } from '../../shared/navigation';
import { useScreenData } from '../../shared/useScreenData';

type Ask = null | { kind: 'member'; member: MemberView } | { kind: 'reportName'; target: 'nickname' | 'group_name' | 'grumani_name'; name: string; member?: MemberView } | { kind: 'remove'; member: MemberView } | { kind: 'reset' } | { kind: 'timezone' } | { kind: 'rename' } | { kind: 'leave' } | { kind: 'delete' };

/** "Europe/London" -> "London" (the drawn row shows the city). */
export function cityOf(timezone: string): string {
  return (timezone.split('/').pop() ?? timezone).replace(/_/g, ' ');
}

function isGroupDetail(raw: unknown): GroupDetail | null {
  const g = raw as GroupDetail | null;
  return g && typeof g === 'object' && typeof g.id === 'string' && Array.isArray(g.members) ? g : null;
}

/**
 * The Group sheet (Grumani-invite.png screens 2 to 4; 02 section 4): members, "Invite to the group" under them,
 * and the group's settings. Creator-only actions are shown to the creator only. Mute chat (M6a) and Group type
 * (M3) join this sheet with their milestones.
 */
export function GroupSheet({ groupId }: { groupId: string }) {
  const { api, device, store, crash } = useAppServices();
  const nav = useNavigation();
  const { state, data, offline, refresh } = useScreenData<GroupDetail>({ key: `group:${groupId}`, store, fetcher: () => api.group(groupId), validate: isGroupDetail });

  return (
    <Sheet visible onClose={nav.back} testID="group-sheet">
      <View style={{ minHeight: 320, maxHeight: 640 }}>
        <ScreenFrame name="group" state={state} offline={offline} emptyText={messages.code.notFound} onRetry={refresh} onCrash={(e) => crash.report(e, { screen: 'group' })}>
          {data ? <GroupBody group={data} onChanged={refresh} api={api} share={device.share} timezone={device.timezone} /> : null}
        </ScreenFrame>
      </View>
    </Sheet>
  );
}

function GroupBody({
  group,
  onChanged,
  api,
  share,
  timezone,
}: {
  group: GroupDetail;
  onChanged: () => void;
  api: ReturnType<typeof useAppServices>['api'];
  share: (m: string) => Promise<void>;
  timezone: () => string;
}) {
  const nav = useNavigation();
  const t = messages.group;
  const [ask, setAsk] = useState<Ask>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  // A name was reported from this sheet: the same line the chat shows.
  const [reported, setReported] = useState(false);
  // Mute chat (02 section 4): a switch; each person mutes this group's chat pushes for themselves.
  const [muted, setMuted] = useState<boolean | null>(null);
  useEffect(() => {
    if (group.state === 'building') return undefined;
    let alive = true;
    void Promise.resolve()
      .then(() => api.chat(group.id))
      .then((c) => alive && setMuted(c.muted))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [api, group.id, group.state]);
  const mute = (on: boolean) => {
    const was = muted;
    setMuted(on);
    void Promise.resolve()
      .then(() => api.chatMute(group.id, on))
      .then((c) => setMuted(c.muted))
      .catch(() => setMuted(was));
  };
  const creator = group.role === 'creator';
  const full = group.memberCount >= group.maxMembers;

  const heirName = (() => {
    const heir = nextCreator(
      group.members.map((m) => ({ userId: m.userId, role: m.role, state: m.state, joinedAt: '' })),
      group.members.find((m) => m.isMe)?.userId ?? '',
    );
    return group.members.find((m) => m.userId === heir)?.nickname ?? null;
  })();

  async function act(work: () => Promise<unknown>, after?: () => void) {
    setBusy(true);
    setProblem(null);
    try {
      await work();
      setAsk(null);
      setTyped('');
      if (after) after();
      else onChanged();
    } catch {
      setProblem(`${config.resilience.errorTitle} That's on us.`);
    } finally {
      setBusy(false);
    }
  }

  const close = () => {
    setAsk(null);
    setTyped('');
    setProblem(null);
  };

  return (
    <ScrollView testID="group-body" contentContainerStyle={{ gap: space.sm, paddingBottom: space.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm, paddingRight: 40 }}>
        {/* Hold a name to report it (Community rules). The creator renames instead, in the settings below. */}
        <Text testID="group-name" onLongPress={creator ? undefined : () => setAsk({ kind: 'reportName', target: 'group_name', name: group.name })} style={{ flex: 1, fontFamily: font.bold, fontSize: 22, color: colour.black }}>
          {group.name}
        </Text>
        <Text testID="group-count" style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>
          {fill(t.ofMax, { n: group.memberCount, size: Math.max(group.groupSize, group.memberCount) })}
        </Text>
      </View>
      <Text testID="group-mascot" onLongPress={group.mascotName ? () => setAsk({ kind: 'reportName', target: 'grumani_name', name: group.mascotName ?? '' }) : undefined} style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2 }}>
        {group.mascotName ?? messages.me.defaultName}{group.state === 'building' ? ` · ${t.building}` : ''}
      </Text>
      {reported ? (
        <Text testID="group-reported" style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>
          {messages.chat.reported}
        </Text>
      ) : null}

      {group.state === 'building' ? (
        <View style={{ marginTop: space.sm }}>
          <Button testID="group-continue-building" label={t.continueBuilding} onPress={() => nav.replace({ name: 'buildEntry', groupId: group.id })} />
        </View>
      ) : null}

      <SectionLabel label={t.members} />
      {group.members.map((m) => (
        <View key={m.userId} testID={`member-${m.nickname}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: 14, backgroundColor: m.isMe ? colour.white : colour.grey.bg, borderWidth: m.isMe ? 2 : 0, borderColor: colour.lime }}>
          <InitialCircle letter={m.isMe ? 'Y' : m.initial} />
          <Text onLongPress={m.isMe ? undefined : () => setAsk({ kind: 'member', member: m })} style={{ fontFamily: font.semibold, fontSize: 16, color: colour.black }}>{m.isMe ? t.you : m.nickname}</Text>
          {m.role === 'creator' ? <Tag label={t.creator} tone="lime" /> : null}
          <View style={{ flex: 1 }} />
          {m.state === 'away' ? <Tag label={t.away} /> : null}
          {!m.isMe ? (
            <Pressable testID={`member-more-${m.nickname}`} accessibilityRole="button" accessibilityLabel={`More for ${m.nickname}`} onPress={() => setAsk({ kind: 'member', member: m })} hitSlop={12}>
              <Text style={{ fontFamily: font.bold, fontSize: 18, color: colour.grey.text3 }}>···</Text>
            </Pressable>
          ) : null}
        </View>
      ))}

      <View style={{ marginTop: space.sm }}>
        <Button testID="group-invite" label={t.invite} disabled={full} onPress={() => void share(fill(t.shareMessage, { code: group.inviteCode, link: group.inviteLink }))} />
      </View>
      <View testID="group-code-box" style={{ alignItems: 'center', gap: 4, paddingVertical: space.md, borderRadius: 14, backgroundColor: colour.grey.bg }}>
        <Text style={{ fontFamily: font.semibold, fontSize: 12, color: colour.grey.text2, letterSpacing: 1 }}>{t.codeLabel.toUpperCase()}</Text>
        <Text testID="group-code" selectable style={{ fontFamily: font.bold, fontSize: 28, letterSpacing: 6, color: colour.black }}>
          {group.inviteCode}
        </Text>
        <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2, textAlign: 'center', paddingHorizontal: space.md }}>{t.codeHint}</Text>
      </View>

      <SectionLabel label={t.settings} />
      {muted !== null ? (
        <View testID="group-mute" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colour.grey.line }}>
          <Text style={{ fontFamily: font.medium, fontSize: 16, color: colour.black }}>{messages.chat.mute}</Text>
          <Switch testID="group-mute-switch" accessibilityLabel={messages.chat.mute} value={muted} onValueChange={mute} trackColor={{ false: colour.grey.border, true: colour.black }} thumbColor={colour.white} ios_backgroundColor={colour.grey.border} />
        </View>
      ) : null}
      <Row testID="group-reset" label={t.resetRow} value={creator ? undefined : t.creatorOnly} onPress={creator ? () => setAsk({ kind: 'reset' }) : undefined} />
      <Row
        testID="group-timezone"
        label={t.timezoneRow}
        value={cityOf(group.timezone)}
        onPress={creator && !group.timezoneChanged && timezone() !== group.timezone ? () => setAsk({ kind: 'timezone' }) : undefined}
      />
      {creator ? <Row testID="group-rename" label={t.nameRow} value={group.name} onPress={() => setAsk({ kind: 'rename' })} /> : null}
      <Row testID="group-leave" label={t.leave} danger chevron={false} onPress={() => setAsk({ kind: 'leave' })} />
      {creator ? <Row testID="group-delete" label={t.deleteRow} danger chevron={false} onPress={() => setAsk({ kind: 'delete' })} /> : null}

      {/* 02 section 4, member actions: "Remove from group" (creator only), "Block" (everyone); a name can be reported. */}
      <Sheet visible={ask?.kind === 'member'} title={ask?.kind === 'member' ? ask.member.nickname : ''} onDismiss={close} testID="member-sheet">
        {problem ? <Notice text={problem} /> : null}
        {creator ? <Button testID="member-remove" kind="danger" disabled={busy} label={t.removeFromGroup} onPress={() => ask?.kind === 'member' && setAsk({ kind: 'remove', member: ask.member })} /> : null}
        <Button testID="member-block" kind="secondary" disabled={busy} label={ask?.kind === 'member' ? fill(messages.chat.block, { name: ask.member.nickname }) : ''} onPress={() => ask?.kind === 'member' && void act(() => api.block(ask.member.userId, true))} />
        <Button testID="member-report-name" kind="secondary" disabled={busy} label={t.reportName} onPress={() => ask?.kind === 'member' && setAsk({ kind: 'reportName', target: 'nickname', name: ask.member.nickname, member: ask.member })} />
        <Button testID="member-cancel" kind="secondary" label={t.cancel} onPress={close} />
      </Sheet>

      <Sheet visible={ask?.kind === 'reportName'} title={t.reportNameTitle} body={ask?.kind === 'reportName' ? `"${ask.name}"` : ''} onDismiss={close} testID="report-name-sheet">
        {problem ? <Notice text={problem} /> : null}
        <Button testID="report-name-confirm" disabled={busy} label={messages.chat.report} onPress={() => ask?.kind === 'reportName' && void act(() => api.reportName(group.id, ask.target, ask.member?.userId), () => setReported(true))} />
        <Button testID="report-name-cancel" kind="secondary" label={t.cancel} onPress={close} />
      </Sheet>

      {/* Decision sheets: Cancel or Not now, no × (02 section 8b). */}
      <Sheet visible={ask?.kind === 'remove'} title={ask?.kind === 'remove' ? fill(t.removeTitle, { nickname: ask.member.nickname }) : ''} body={ask?.kind === 'remove' ? fill(t.removeBody, { nickname: ask.member.nickname }) : ''} onDismiss={close} testID="remove-sheet">
        {problem ? <Notice text={problem} /> : null}
        <Button testID="remove-confirm" kind="danger" disabled={busy} label={ask?.kind === 'remove' ? fill(t.removeButton, { nickname: ask.member.nickname }) : ''} onPress={() => ask?.kind === 'remove' && void act(() => api.removeMember(group.id, ask.member.userId))} />
        <Button testID="remove-cancel" kind="secondary" label={t.cancel} onPress={close} />
      </Sheet>

      <Sheet visible={ask?.kind === 'reset'} title={t.resetTitle} body={t.resetBody} onDismiss={close} testID="reset-sheet">
        {problem ? <Notice text={problem} /> : null}
        <Button
          testID="reset-confirm"
          disabled={busy}
          label={t.resetButton}
          onPress={() =>
            void act(async () => {
              const fresh = await api.resetInvite(group.id);
              onChanged();
              await share(fill(t.shareMessage, { code: fresh.inviteCode, link: fresh.inviteLink }));
            }, () => undefined)
          }
        />
        <Button testID="reset-cancel" kind="secondary" label={t.cancel} onPress={close} />
      </Sheet>

      <Sheet visible={ask?.kind === 'timezone'} title={t.timezoneTitle} body={t.timezoneBody} onDismiss={close} testID="timezone-sheet">
        {problem ? <Notice text={problem} /> : null}
        <Button testID="timezone-confirm" disabled={busy} label={t.timezoneButton} onPress={() => void act(() => api.setTimezone(group.id, timezone()))} />
        <Button testID="timezone-cancel" kind="secondary" label={t.notNow} onPress={close} />
      </Sheet>

      <Sheet visible={ask?.kind === 'rename'} title={t.nameRow} onDismiss={close} testID="rename-sheet">
        <Field testID="rename-input" value={typed} onChangeText={setTyped} placeholder={group.name} maxLength={config.identity.groupNameMaxLength} autoCapitalize="words" />
        {problem ? <Notice text={problem} /> : null}
        <Button testID="rename-confirm" disabled={busy || !checkGroupName(typed).ok} label={t.renameSave} onPress={() => void act(() => api.rename(group.id, typed))} />
        <Button testID="rename-cancel" kind="secondary" label={t.cancel} onPress={close} />
      </Sheet>

      <Sheet visible={ask?.kind === 'leave'} title={fill(t.leaveTitle, { group: group.name })} body={creator && heirName ? fill(t.leaveCreatorBody, { nickname: heirName }) : undefined} onDismiss={close} testID="leave-sheet">
        {problem ? <Notice text={problem} /> : null}
        <Button testID="leave-confirm" disabled={busy} label={t.leaveButton} onPress={() => void act(() => api.leave(group.id), () => {
          nav.refreshMe();
          nav.reset();
        })} />
        <Button testID="leave-cancel" kind="secondary" label={t.cancel} onPress={close} />
      </Sheet>

      <Sheet visible={ask?.kind === 'delete'} title={fill(t.deleteTitle, { group: group.name })} body={t.deleteBody} onDismiss={close} testID="delete-group-sheet">
        <Field testID="delete-group-input" value={typed} onChangeText={setTyped} placeholder={group.name} />
        {problem ? <Notice text={problem} /> : null}
        <Button testID="delete-group-confirm" disabled={busy || !deleteConfirmationMatches(typed, group.name)} label={t.deleteButton} onPress={() => void act(() => api.deleteGroup(group.id, typed), () => {
          nav.refreshMe();
          nav.reset();
        })} />
        <Button testID="delete-group-cancel" kind="secondary" label={t.cancel} onPress={close} />
      </Sheet>
    </ScrollView>
  );
}

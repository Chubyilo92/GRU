import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { config, fill, messages } from '@grumani/config';
import { checkNickname } from '@grumani/core';
import type { JoinRefusalReason, RedeemResponse } from '@grumani/api';
import { SamFallback } from '@grumani/avatar/skia';
import { Button, colour, Field, font, Notice, Page, radius, Sheet, space, Tag } from '@grumani/ui';
import { useAppServices } from '../../shared/services';
import { useNavigation } from '../../shared/navigation';

function useRedeem(fromSheet = false) {
  const { api } = useAppServices();
  const nav = useNavigation();
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  /** Act on the server's answer. Returns true when the screen should stay open. */
  function follow(result: RedeemResponse, code: string): boolean {
    switch (result.result) {
      case 'preview':
        // From the Me sheet the page replaces the sheet: a sheet left open would sit over the page and take its typing.
        if (fromSheet) nav.replace({ name: 'joinNickname', code, groupName: result.groupName });
        else nav.open({ name: 'joinNickname', code, groupName: result.groupName });
        return true;
      case 'joined':
        nav.refreshMe();
        // Building him comes first: the parts (or the board, the reveal or Home), never the invite (M3).
        nav.reset({ name: 'buildEntry', groupId: result.groupId });
        return false;
      case 'merged':
        nav.refreshMe();
        if (result.leftOut.length > 0) nav.reset({ name: 'refused', reason: 'too_many_groups', groupName: result.leftOut[0] ?? null });
        else nav.reset(result.groupIds[0] ? { name: 'buildEntry', groupId: result.groupIds[0] } : undefined);
        return false;
      case 'refused':
        if (result.reason === 'not_found') {
          setProblem(messages.code.notFound);
          return true;
        }
        nav.reset({ name: 'refused', reason: result.reason, groupName: result.groupName });
        return false;
      case 'nickname_taken':
        setProblem(fill(messages.nickname.taken, { nickname: result.nickname }));
        return true;
      case 'too_many_guesses':
        setProblem(messages.code.slowDown);
        return true;
      case 'invalid':
        setProblem(messages.code.notFound);
        return true;
    }
  }

  async function redeem(code: string, nickname?: string) {
    setBusy(true);
    setProblem(null);
    try {
      follow(await api.redeem({ code, nickname }), code);
    } catch {
      setProblem(`${config.resilience.errorTitle} That's on us.`);
    } finally {
      setBusy(false);
    }
  }

  return { redeem, problem, busy };
}

function CodeBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <TextInput
      testID="code-input"
      value={value}
      onChangeText={(v) => onChange(v.toUpperCase())}
      autoCapitalize="characters"
      autoCorrect={false}
      maxLength={12}
      placeholder={messages.code.placeholder}
      placeholderTextColor={colour.grey.border}
      style={{ borderWidth: 1, borderColor: colour.grey.line, borderRadius: radius.md, paddingVertical: 18, textAlign: 'center', fontFamily: font.bold, fontSize: 24, letterSpacing: value ? 6 : 0, color: colour.black }}
    />
  );
}

/**
 * One code box for both kinds of code (DECISIONS M2): an 8-character invite code joins a group; a 5-character
 * personal code brings web parts to this phone. As a full page from the start screen ("Your code",
 * Grumani-arrival.png screen 2) or as a sheet from Me ("Enter a code", screen 4).
 */
export function EnterCodeScreen({ variant }: { variant: 'page' | 'sheet' }) {
  const nav = useNavigation();
  const [code, setCode] = useState('');
  const { redeem, problem, busy } = useRedeem(variant === 'sheet');
  const t = messages.code;
  const body = (
    <>
      <CodeBox value={code} onChange={setCode} />
      {problem ? <Notice testID="code-problem" text={problem} /> : null}
      <Button testID="code-continue" label={t.continue} disabled={busy || code.trim().length < 5} onPress={() => void redeem(code)} />
    </>
  );
  if (variant === 'sheet') {
    return (
      <Sheet visible title={t.sheetTitle} body={t.sheetLine} onClose={nav.back} testID="enter-code-sheet">
        {body}
      </Sheet>
    );
  }
  return (
    <Page testID="enter-code-page" title={t.pageTitle} subtitle={t.pageLine} onBack={nav.back}>
      {body}
    </Page>
  );
}

/** "What's your nickname?" (01 Flow 4 screen 2) before joining with an invite code. */
export function JoinNicknameScreen({ code }: { code: string; groupName: string }) {
  const nav = useNavigation();
  const [nickname, setNickname] = useState('');
  const { redeem, problem, busy } = useRedeem();
  const t = messages.nickname;
  return (
    <Page
      testID="join-nickname"
      title={t.title}
      onBack={nav.back}
      footer={<Button testID="join-continue" label={t.continue} disabled={busy || !checkNickname(nickname).ok} onPress={() => void redeem(code, nickname)} />}
    >
      <Field testID="join-nickname-input" label={t.label} placeholder={t.placeholder} hint={t.hint} value={nickname} onChangeText={setNickname} maxLength={config.identity.nicknameMaxLength} autoCapitalize="words" error={problem} />
    </Page>
  );
}

/**
 * Every dead end ends on "Start your own" (01 section 3c), except 10 groups, which is the drawn sheet
 * (Grumani-sheets.png screen 2).
 */
export function RefusedScreen({ reason, groupName }: { reason: JoinRefusalReason; groupName: string | null }) {
  const nav = useNavigation();
  const t = messages.refused;
  const group = groupName ?? '';
  if (reason === 'too_many_groups') {
    return (
      <Sheet visible title={t.tooManyTitle} body={fill(t.tooManyLine, { group })} onClose={() => nav.reset()} testID="too-many-sheet" />
    );
  }
  const line =
    reason === 'full' ? fill(t.fullLine, { group }) : reason === 'link_changed' ? t.linkChanged : reason === 'group_deleted' ? t.deleted : reason === 'removed' ? t.removed : messages.code.notFound;
  return (
    <Page testID="refused-screen" title={reason === 'full' ? t.fullTitle : undefined} onBack={() => nav.reset()} footer={<Button testID="refused-start-own" label={t.startOwn} onPress={() => nav.reset({ name: 'createGroup' })} />}>
      <Text testID="refused-line" style={{ fontFamily: font.regular, fontSize: 16, color: colour.black }}>
        {line}
      </Text>
      {reason === 'full' ? (
        <View style={{ backgroundColor: colour.lime, borderRadius: radius.lg, alignItems: 'center', paddingTop: space.lg, gap: space.sm, overflow: 'hidden' }}>
          <Tag label={t.fullTag} />
          <SamFallback base="m" day={30} height={260} />
        </View>
      ) : null}
    </Page>
  );
}

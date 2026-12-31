import { useState } from 'react';
import { config, fill, messages } from '@grumani/config';
import { checkGroupName, checkNickname } from '@grumani/core';
import type { Notice } from '@grumani/api';
import { Button, Field, Notice as Problem, Sheet } from '@grumani/ui';
import { useAppServices } from '../../shared/services';

/**
 * M7: a name of theirs broke the rules and the review reset it; they give a new one here (GRUMANI 12). There is no
 * way round it (no skip): the plain stand-in name stays until they do, and the sheet comes back next time.
 */
function NameResetSheet({ notice, onSeen }: { notice: Notice; onSeen: () => void }) {
  const { api } = useAppServices();
  const t = messages.notices;
  const nickname = notice.what !== 'group_name';
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const ok = nickname ? checkNickname(typed).ok : checkGroupName(typed).ok;
  const save = async () => {
    if (!notice.groupId) return onSeen();
    setBusy(true);
    setProblem(null);
    try {
      if (nickname) await api.newNickname(notice.groupId, typed);
      else await api.rename(notice.groupId, typed);
      onSeen();
    } catch (e) {
      const code = (e as { code?: string } | null)?.code;
      // Already given (on another phone), or no longer theirs to give: nothing left to ask.
      if (code === 'not_asked' || code === 'not_allowed' || code === 'not_found') return onSeen();
      setProblem(code === 'nickname_taken' ? t.nicknameTaken : `${config.resilience.errorTitle} ${config.resilience.errorAction}`);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet visible title={nickname ? t.nicknameResetTitle : t.groupNameResetTitle} body={nickname ? fill(t.nicknameResetLine, { group: notice.groupName ?? '' }) : t.groupNameResetLine} testID="notice-name_reset">
      <Field testID="notice-name-input" value={typed} onChangeText={setTyped} maxLength={nickname ? config.identity.nicknameMaxLength : config.identity.groupNameMaxLength} autoCapitalize="words" />
      {problem ? <Problem text={problem} /> : null}
      <Button testID="notice-name-save" disabled={busy || !ok} label={t.save} onPress={() => void save()} />
    </Sheet>
  );
}

/** One-time sheets (Grumani-sheets.png screens 3 and 4, Grumani-arrival.png screen 6): information sheets with ×. */
export function NoticeSheet({ notice, onSeen }: { notice: Notice; onSeen: () => void }) {
  const t = messages.notices;
  const group = notice.groupName ?? '';
  if (notice.kind === 'name_reset') return <NameResetSheet notice={notice} onSeen={onSeen} />;
  const [title, body] =
    notice.kind === 'no_longer_in'
      ? [fill(t.noLongerIn, { group }), t.noLongerInLine]
      : notice.kind === 'now_in_charge'
        ? [fill(t.nowInCharge, { group }), t.nowInChargeLine]
        : [t.leftOutTitle, fill(t.leftOutLine, { names: notice.leftOut.join(' and ') })];
  return (
    <Sheet visible title={title} body={body} onClose={onSeen} testID={`notice-${notice.kind}`}>
      {notice.kind === 'no_longer_in' ? null : <Button testID="notice-ok" label={t.ok} onPress={onSeen} />}
    </Sheet>
  );
}

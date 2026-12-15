import { fill, messages } from '@grumani/config';
import type { Notice } from '@grumani/api';
import { Button, Sheet } from '@grumani/ui';

/** One-time sheets (Grumani-sheets.png screens 3 and 4, Grumani-arrival.png screen 6): information sheets with ×. */
export function NoticeSheet({ notice, onSeen }: { notice: Notice; onSeen: () => void }) {
  const t = messages.notices;
  const group = notice.groupName ?? '';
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

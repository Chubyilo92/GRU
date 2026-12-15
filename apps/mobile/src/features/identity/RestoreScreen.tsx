import { useState } from 'react';
import { messages } from '@grumani/config';
import type { BackupProvider } from '@grumani/adapters';
import { Button, Notice, Page } from '@grumani/ui';
import { useAppServices } from '../../shared/services';
import { useNavigation } from '../../shared/navigation';

/**
 * "Sign in to your backup" (Grumani-arrival.png screen 5; 01 section 3b.4). This phone's fresh account is merged
 * into the backed-up one: the server keeps the 10 groups used most recently and says which were left out.
 */
export function RestoreScreen({ onDone }: { onDone?: () => void }) {
  const { api, identity } = useAppServices();
  const nav = useNavigation();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const t = messages.restore;

  async function restore(provider: BackupProvider) {
    setBusy(true);
    setFailed(false);
    try {
      // Ask for the ticket while still signed in as the fresh account, then sign in to the backup and merge.
      await identity.start();
      const ticket = await api.mergeTicket().catch(() => null);
      const result = await identity.signInToBackup(provider);
      if (result === 'cancelled') return;
      if (result !== 'ok') {
        setFailed(true);
        return;
      }
      if (ticket) await api.merge(ticket.ticket).catch(() => null);
      nav.refreshMe();
      if (onDone) onDone();
      else nav.reset();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page testID="restore-screen" title={t.title} subtitle={t.line} onBack={nav.back}>
      <Button testID="restore-apple" label={t.apple} disabled={busy} onPress={() => void restore('apple')} />
      <Button testID="restore-google" label={t.google} kind="secondary" disabled={busy} onPress={() => void restore('google')} />
      {failed ? <Notice testID="restore-failed" text={messages.settings.restoreFailed} /> : null}
    </Page>
  );
}

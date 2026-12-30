import { useState } from 'react';
import { Platform, View } from 'react-native';
import { AppleAuthenticationButton, AppleAuthenticationButtonStyle, AppleAuthenticationButtonType } from 'expo-apple-authentication';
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
      {/* On an iPhone this is Apple's own button, drawn by the system (owner, 30 Dec: official buttons; Apple's design rules for Sign in with Apple). */}
      {Platform.OS === 'ios' ? (
        <View pointerEvents={busy ? 'none' : 'auto'} style={{ opacity: busy ? 0.5 : 1 }}>
          <AppleAuthenticationButton testID="restore-apple" buttonType={AppleAuthenticationButtonType.CONTINUE} buttonStyle={AppleAuthenticationButtonStyle.BLACK} cornerRadius={14} style={{ height: 52 }} onPress={() => void restore('apple')} />
        </View>
      ) : (
        <Button testID="restore-apple" label={t.apple} disabled={busy} onPress={() => void restore('apple')} />
      )}
      <Button testID="restore-google" label={t.google} kind="secondary" disabled={busy} onPress={() => void restore('google')} />
      {failed ? <Notice testID="restore-failed" text={messages.settings.restoreFailed} /> : null}
    </Page>
  );
}

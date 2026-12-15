import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { communityRules, fill, messages } from '@grumani/config';
import { Button, colour, font, Notice, Page, Row, Sheet, space } from '@grumani/ui';
import { useAppServices } from '../../shared/services';
import { useNavigation } from '../../shared/navigation';
import { useMe } from '../../shared/me';

/**
 * Settings (Grumani-me.png screens 2 and 4; 02 section 8). M2 builds the rows that belong to identity: back up,
 * Community rules, delete account and the app version. The other drawn rows (notifications, blocked people,
 * Grumani+, restore purchases, Contact us, Terms, Privacy Policy) arrive with the milestones that build them.
 */
export function SettingsScreen() {
  const { api, identity, device, store } = useAppServices();
  const nav = useNavigation();
  const { me, refresh } = useMe();
  const t = messages.settings;
  const [busy, setBusy] = useState(false);
  const [backupFailed, setBackupFailed] = useState(false);
  const [askDelete, setAskDelete] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);

  const provider = identity.platformBackup;
  const backedUp = me?.backupProvider;
  const backupValue = backedUp === 'apple' ? `${t.backedUpApple} ✓` : backedUp === 'google' ? `${t.backedUpGoogle} ✓` : t.notYet;

  async function backUp() {
    setBusy(true);
    setBackupFailed(false);
    try {
      const result = await identity.backUp(provider);
      if (result.status === 'cancelled') return;
      if (result.status === 'linked') {
        await api.backup({ provider, appleAuthorizationCode: result.appleAuthorizationCode, appleRefreshToken: result.appleRefreshToken });
        refresh();
        return;
      }
      if (result.status === 'already_used') {
        // That Apple or Google account already holds a backup: sign in to it and bring this phone's groups along.
        const ticket = await api.mergeTicket();
        const signedIn = await identity.signInToBackup(provider);
        if (signedIn === 'ok') {
          await api.merge(ticket.ticket);
          refresh();
          return;
        }
        if (signedIn === 'cancelled') return;
      }
      setBackupFailed(true);
    } catch {
      setBackupFailed(true);
    } finally {
      setBusy(false);
    }
  }

  async function deleteAccount() {
    setBusy(true);
    setDeleteFailed(false);
    try {
      await api.deleteAccount();
      await identity.signOut();
      const keys = await store.keys('');
      await Promise.all(keys.filter((k) => !k.startsWith('crash:')).map((k) => store.removeItem(k)));
      setAskDelete(false);
      nav.signedOut();
    } catch {
      setDeleteFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page testID="settings-screen" onBack={nav.back}>
      <Text style={{ fontFamily: font.semibold, fontSize: 18, color: colour.black, textAlign: 'center', marginTop: -space.xxl }}>{t.title}</Text>
      <View style={{ marginTop: space.md }}>
        <Row testID="settings-backup" label={t.backup} value={backupValue} onPress={backedUp || busy ? undefined : () => void backUp()} />
        <Row testID="settings-community" label={t.communityRules} onPress={() => nav.open({ name: 'communityRules' })} />
        <Row testID="settings-delete" label={t.deleteAccount} onPress={() => setAskDelete(true)} chevron={false} />
      </View>
      {backupFailed ? <Notice testID="backup-failed" text={t.backupFailed} /> : null}
      <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text3, textAlign: 'center', marginTop: space.lg }}>
        {fill(t.version, { version: device.appVersion })}
      </Text>

      {/* Decision sheet: Cancel, no ×; not red, so it does not look like a button to press (Grumani-me.png screen 4). */}
      <Sheet visible={askDelete} title={t.deleteTitle} body={t.deleteBody} onDismiss={() => setAskDelete(false)} testID="delete-sheet">
        {deleteFailed ? <Notice testID="delete-failed" text={t.deleteFailed} /> : null}
        <Button testID="delete-confirm" label={t.deleteButton} kind="secondary" disabled={busy} onPress={() => void deleteAccount()} />
        <Button testID="delete-cancel" label={t.cancel} onPress={() => setAskDelete(false)} />
      </Sheet>
    </Page>
  );
}

/** Community rules as an information sheet with × (02 section 8b). */
export function CommunityRulesSheet({ onClose }: { onClose: () => void }) {
  const blocks = communityRules.split(/\n\n+/);
  return (
    <Sheet visible title={messages.settings.communityRules} onClose={onClose} testID="community-rules">
      <ScrollView style={{ maxHeight: 520 }} contentContainerStyle={{ gap: space.md }}>
        {blocks.map((block, i) => (
          <Text key={i} style={{ fontFamily: font.regular, fontSize: 15, color: colour.black, lineHeight: 21 }}>
            {block.split(/(\*\*[^*]+\*\*)/).map((part, j) =>
              part.startsWith('**') ? (
                <Text key={j} style={{ fontFamily: font.bold }}>
                  {part.slice(2, -2)}
                </Text>
              ) : (
                part
              ),
            )}
          </Text>
        ))}
      </ScrollView>
    </Sheet>
  );
}

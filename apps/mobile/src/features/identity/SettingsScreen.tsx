import { useState } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import { communityRules, config, fill, messages } from '@grumani/config';
import { Button, colour, font, Notice, Page, Row, Sheet, space } from '@grumani/ui';
import { forgetWaiting } from '../../shared/waiting';
import { useAppServices } from '../../shared/services';
import { useNotify } from '../../shared/notify';
import { useNavigation } from '../../shared/navigation';
import { useMe } from '../../shared/me';
import { storeLinks, StoreSheet, useStore, type StoreProblem } from '../../shared/store';

/**
 * Settings (Grumani-me.png screens 2 and 4; 02 section 8). M2 builds the rows that belong to identity: back up,
 * Community rules, delete account and the app version; M5 adds Manage Grumani+, Restore purchases, Terms and Privacy
 * Policy. The other drawn rows (notifications, blocked people, Contact us) arrive with the milestones that build them.
 */
export function SettingsScreen() {
  const { api, identity, device, store, purchases } = useAppServices();
  const { restore } = useStore();
  const nav = useNavigation();
  const { me, refresh } = useMe();
  const t = messages.settings;
  // Notifications (02 section 8): on or off; the phone's own settings are the only place to change a no.
  const notify = useNotify();
  const [busy, setBusy] = useState(false);
  const [backupFailed, setBackupFailed] = useState(false);
  const [askDelete, setAskDelete] = useState<false | 'first' | 'sure'>(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [storeSays, setStoreSays] = useState<StoreProblem | null>(null);
  const [restoring, setRestoring] = useState(false);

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
          const hadPlus = me?.plus?.active === true;
          await api.merge(ticket.ticket);
          // Grumani+ bought as this phone's old account moves to the backup too: the store hands it to who is signed in.
          if (hadPlus && purchases) {
            await purchases.identify((await api.me()).userId);
            await purchases.restore();
            await api.storeSync().catch(() => null);
          }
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

  async function restorePurchases() {
    if (restoring) return;
    setRestoring(true);
    setStoreSays(null);
    const end = await restore();
    setRestoring(false);
    refresh();
    if (end !== 'done' && end !== 'cancelled') setStoreSays(end);
  }

  const plus = me?.plus;
  const endsOn = plus?.active && !plus.willRenew && plus.until ? new Date(plus.until).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : null;

  async function deleteAccount() {
    setBusy(true);
    setDeleteFailed(false);
    try {
      await api.deleteAccount();
      await identity.signOut();
      const keys = await store.keys('');
      await Promise.all(keys.filter((k) => !k.startsWith('crash:')).map((k) => store.removeItem(k)));
      forgetWaiting();
      setAskDelete(false);
      nav.signedOut();
    } catch {
      setDeleteFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page testID="settings-screen" headerTitle={t.title} tinted onBack={nav.back}>
      <View style={{ backgroundColor: colour.white, borderRadius: 16, paddingHorizontal: space.lg }}>
        <Row testID="settings-backup" label={t.backup} value={backupValue} onPress={backedUp || busy ? undefined : () => void backUp()} />
        <Row testID="settings-plus" label={messages.plus.manage} value={!plus?.active ? messages.plus.notSubscribed : endsOn ? fill(messages.plus.endsOn, { date: endsOn }) : messages.plus.subscribed} onPress={() => void device.openLink?.(storeLinks.manage)} />
        <Row testID="settings-restore" label={messages.plus.restore} value={restoring ? '…' : undefined} onPress={() => void restorePurchases()} />
        <Row testID="settings-contact" label={messages.contact.title} onPress={() => nav.open({ name: 'contact' })} />
        <Row testID="settings-terms" label={t.terms} onPress={() => void device.openPage?.(storeLinks.terms)} />
        <Row testID="settings-privacy" label={messages.plus.privacy} onPress={() => void device.openPage?.(config.links.privacy)} />
        <Row testID="settings-community" label={t.communityRules} onPress={() => nav.open({ name: 'communityRules' })} />
        {notify.status ? <Row testID="settings-notifications" label={messages.notify.row} value={notify.status === 'granted' ? messages.notify.on : messages.notify.off} onPress={notify.status === 'granted' ? () => void device.notify?.openSettings() : () => void notify.turnOn()} /> : null}
        <Row testID="settings-blocked" label={messages.chat.blockedTitle} onPress={() => nav.open({ name: 'blocked' })} />
        <Row testID="settings-delete" label={t.deleteAccount} onPress={() => setAskDelete('first')} chevron={false} />
      </View>
      {backupFailed ? <Notice testID="backup-failed" text={t.backupFailed} /> : null}
      <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text3, textAlign: 'center', marginTop: space.lg }}>
        {fill(t.version, { version: device.appVersion })}
      </Text>

      <StoreSheet what={storeSays} onOk={() => setStoreSays(null)} onRetry={() => void restorePurchases()} />

      {/* Decision sheet: Cancel, no ×; not red, so it does not look like a button to press (Grumani-me.png screen 4). */}
      <Sheet visible={askDelete === 'first'} title={t.deleteTitle} body={`${t.deleteBody} ${fill(t.deleteBilling, { store: Platform.OS === 'android' ? 'Google Play' : 'the App Store' })}`} onDismiss={() => setAskDelete(false)} testID="delete-sheet">
        <Button testID="delete-confirm" label={t.deleteButton} kind="secondary" onPress={() => setAskDelete('sure')} />
        <Button testID="delete-cancel" label={t.cancel} onPress={() => setAskDelete(false)} />
      </Sheet>
      {/* It asks twice (M7 brief): nothing is deleted until this second yes. */}
      <Sheet visible={askDelete === 'sure'} title={t.deleteSureTitle} body={t.deleteSureBody} onDismiss={() => setAskDelete(false)} testID="delete-sure-sheet">
        {deleteFailed ? <Notice testID="delete-failed" text={t.deleteFailed} /> : null}
        <Button testID="delete-sure-confirm" label={t.deleteSureButton} kind="secondary" disabled={busy} onPress={() => void deleteAccount()} />
        <Button testID="delete-sure-cancel" label={t.cancel} onPress={() => setAskDelete(false)} />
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

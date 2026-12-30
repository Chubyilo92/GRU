import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { config, messages } from '@grumani/config';
import { Button, colour, Field, font, Notice, Page, SectionLabel, space } from '@grumani/ui';
import { useNavigation } from '../../shared/navigation';
import { useAppServices } from '../../shared/services';

/**
 * Contact us (Me → Settings; 02 section 8; Grumani-new-screens.png screen 6): a full page, back arrow top left, a
 * message box and an email only if they want a reply. A failed send keeps what was typed (error message 32).
 */
export function ContactPage() {
  const { api } = useAppServices();
  const nav = useNavigation();
  const t = messages.contact;
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<'typing' | 'failed' | 'bad_email' | 'slow' | 'sent'>('typing');
  const send = async () => {
    setBusy(true);
    try {
      await api.contact(message, email.trim() || undefined);
      setState('sent');
    } catch (e) {
      const code = (e as { code?: string } | null)?.code;
      setState(code === 'email' ? 'bad_email' : code === 'slow_down' ? 'slow' : 'failed');
    } finally {
      setBusy(false);
    }
  };
  if (state === 'sent')
    return (
      <Page testID="contact-page" headerTitle={t.title} tinted onBack={nav.back} footer={<Button testID="contact-done" label={t.done} onPress={nav.back} />}>
        <Text testID="contact-sent" style={{ fontFamily: font.semibold, fontSize: 17, color: colour.black, textAlign: 'center', marginTop: space.xxl }}>
          {t.sent}
        </Text>
      </Page>
    );
  return (
    <Page testID="contact-page" headerTitle={t.title} tinted onBack={nav.back} footer={<Button testID="contact-send" label={t.send} disabled={busy || !message.trim()} onPress={() => void send()} />}>
      <View style={{ gap: space.sm }}>
        <SectionLabel label={t.messageLabel} />
        {/* A tall white box, as drawn (Grumani-new-screens.png screen 6). */}
        <TextInput testID="contact-message" value={message} onChangeText={setMessage} placeholder={t.messagePlaceholder} placeholderTextColor={colour.grey.text3} multiline maxLength={config.chat.contactMaxLength} textAlignVertical="top" style={{ height: 150, backgroundColor: colour.white, borderWidth: 1, borderColor: colour.grey.line, borderRadius: 12, paddingHorizontal: space.lg, paddingTop: 14, paddingBottom: 14, fontFamily: font.regular, fontSize: 16, letterSpacing: 0, color: colour.black }} />
        <SectionLabel label={t.emailLabel} />
        <Field testID="contact-email" value={email} onChangeText={setEmail} placeholder={t.emailPlaceholder} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} hint={t.emailHint} error={state === 'bad_email' ? t.badEmail : null} />
        {state === 'failed' ? <Notice testID="contact-failed" text={t.failed} /> : null}
        {state === 'slow' ? <Notice testID="contact-slow" text={t.slow} /> : null}
      </View>
    </Page>
  );
}

import { useContext, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, TextInput, View, type TextInputProps } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { colour, font, radius, space } from './tokens';

/**
 * The building blocks the drawn screens repeat (design/screens/Grumani-me.png, -invite.png, -sheets.png,
 * -arrival.png, -onboarding-1.png): black pill buttons, outline buttons, full pages with ‹ back, sheets that slide
 * up with × or Cancel (02 section 8b), fields, grey initial circles for people, small tags.
 */

type ButtonKind = 'primary' | 'secondary' | 'danger';

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled,
  testID,
  right,
  busy,
}: {
  label: string;
  onPress?: () => void;
  kind?: ButtonKind;
  disabled?: boolean;
  /** Waiting for the server: a spinner in place of the words, in the button's own colours; presses are ignored. */
  busy?: boolean;
  testID?: string;
  /** Something on the right of the label (for example "+200"). */
  right?: ReactNode;
}) {
  const background = disabled && !busy ? colour.grey.chip : kind === 'primary' ? colour.black : kind === 'danger' ? colour.red : colour.white;
  const text = disabled && !busy ? colour.grey.text3 : kind === 'secondary' ? colour.black : colour.white;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled), busy: Boolean(busy) }}
      disabled={disabled || busy}
      onPress={onPress}
      style={{
        backgroundColor: background,
        borderRadius: radius.md,
        borderWidth: kind === 'secondary' ? 1 : 0,
        borderColor: colour.grey.border,
        paddingVertical: 14,
        paddingHorizontal: space.lg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: right ? 'space-between' : 'center',
      }}
    >
      {busy ? <ActivityIndicator testID={testID ? `${testID}-busy` : undefined} color={text} style={{ height: 22 }} /> : <Text style={{ fontFamily: font.semibold, fontSize: 16, color: text }}>{label}</Text>}
      {busy ? null : right}
    </Pressable>
  );
}

export function TextLink({ label, onPress, testID, bold }: { label: string; onPress?: () => void; testID?: string; bold?: boolean }) {
  return (
    <Text testID={testID} accessibilityRole="link" onPress={onPress} style={{ fontFamily: bold ? font.semibold : font.regular, fontSize: 14, color: colour.black }}>
      {label}
    </Text>
  );
}

/** A full page: ‹ back top left (02 section 8b), a title, then the content. */
export function Page({
  title,
  subtitle,
  headerTitle,
  tinted,
  onBack,
  children,
  testID,
  footer,
}: {
  title?: string;
  subtitle?: string;
  /** A short title centred beside the back arrow (Settings, Grumani-me.png screen 2). */
  headerTitle?: string;
  /** Light grey page for lists drawn as white cards. */
  tinted?: boolean;
  onBack?: () => void;
  children?: ReactNode;
  testID?: string;
  footer?: ReactNode;
}) {
  // The page sits below the safe area, but the keyboard is measured from the top of the screen: without this offset
  // the page lifts too little and the keyboard covers Next / Continue (seen on the iPhone simulator, 17 Dec 2026).
  const topInset = useContext(SafeAreaInsetsContext)?.top ?? 0;
  return (
    <KeyboardAvoidingView testID={testID} behavior="padding" keyboardVerticalOffset={topInset} style={{ flex: 1, backgroundColor: tinted ? colour.grey.bg : colour.white }}>
      {onBack || headerTitle ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52 }}>
          {onBack ? (
            <Pressable testID="page-back" accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={{ paddingHorizontal: space.lg, paddingVertical: space.md, zIndex: 1 }}>
              <Text style={{ fontFamily: font.regular, fontSize: 26, lineHeight: 28, color: colour.black }}>‹</Text>
            </Pressable>
          ) : null}
          {headerTitle ? (
            <Text accessibilityRole="header" style={{ position: 'absolute', left: 0, right: 0, textAlign: 'center', fontFamily: font.semibold, fontSize: 18, color: colour.black }}>
              {headerTitle}
            </Text>
          ) : null}
        </View>
      ) : null}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xl, gap: space.md }}>
        {title ? <Text style={{ fontFamily: font.bold, fontSize: 28, color: colour.black }}>{title}</Text> : null}
        {subtitle ? <Text style={{ fontFamily: font.regular, fontSize: 15, color: colour.grey.text2 }}>{subtitle}</Text> : null}
        {children}
      </ScrollView>
      {footer ? <View style={{ paddingHorizontal: space.xl, paddingBottom: space.xl, gap: space.sm }}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );
}

/**
 * A sheet over the current screen. Information sheets have × top right (`onClose`); decision sheets pass no
 * `onClose` and end with Cancel or "Not now" (02 section 8b). Swiping down (the system back on Android) closes it.
 */
export function Sheet({
  visible,
  title,
  body,
  onClose,
  onDismiss,
  children,
  testID,
}: {
  visible: boolean;
  title?: string;
  body?: string;
  onClose?: () => void;
  /** Swipe down / system back. Defaults to onClose. */
  onDismiss?: () => void;
  children?: ReactNode;
  testID?: string;
}) {
  const dismiss = onDismiss ?? onClose;
  // A sheet is its own window: it must lift itself above the keyboard and keep clear of the phone's bottom bar.
  const bottomInset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={dismiss} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(17,17,17,0.35)' }}>
        <Pressable style={{ flex: 1 }} accessibilityLabel="Close" onPress={dismiss} />
        <View testID={testID} style={{ backgroundColor: colour.white, borderTopLeftRadius: radius.lg + 8, borderTopRightRadius: radius.lg + 8, padding: space.xl, paddingBottom: space.xl + bottomInset, gap: space.md, maxHeight: '92%' }}>
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colour.grey.border, marginTop: -space.sm }} />
          {title || onClose ? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
              <Text style={{ flex: 1, fontFamily: font.bold, fontSize: 22, color: colour.black }}>{title}</Text>
              {onClose ? (
                <Pressable testID="sheet-close" accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colour.grey.chip, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontFamily: font.semibold, fontSize: 16, color: colour.black }}>×</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
          {body ? <Text style={{ fontFamily: font.regular, fontSize: 15, color: colour.grey.text2 }}>{body}</Text> : null}
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Field({ label, hint, error, ...input }: TextInputProps & { label?: string; hint?: string; error?: string | null }) {
  return (
    <View style={{ gap: space.xs }}>
      {label ? <Text style={{ fontFamily: font.semibold, fontSize: 13, color: colour.black }}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colour.grey.text3}
        {...input}
        style={{ borderWidth: 1, borderColor: error ? colour.red : colour.grey.line, borderRadius: radius.md, paddingHorizontal: space.lg, paddingVertical: 14, fontFamily: font.regular, fontSize: 16, letterSpacing: 0, color: colour.black }}
      />
      {error ? <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.red }}>{error}</Text> : hint ? <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>{hint}</Text> : null}
    </View>
  );
}

/** People are a grey circle with the first letter of the nickname (CLAUDE.md). */
export function InitialCircle({ letter, size = 40 }: { letter: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colour.grey.chip, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: font.semibold, fontSize: size * 0.42, color: colour.black }}>{letter}</Text>
    </View>
  );
}

export function Tag({ label, tone = 'grey' }: { label: string; tone?: 'grey' | 'lime' }) {
  return (
    <View style={{ backgroundColor: tone === 'lime' ? colour.limeTint : colour.grey.chip, borderRadius: radius.sm, paddingHorizontal: 6, paddingVertical: 2 }}>
      <Text style={{ fontFamily: font.semibold, fontSize: 11, color: colour.black }}>{label}</Text>
    </View>
  );
}

/** A settings-style row: label on the left, value and › on the right. */
export function Row({ label, value, onPress, testID, danger, chevron = true }: { label: string; value?: string; onPress?: () => void; testID?: string; danger?: boolean; chevron?: boolean }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} disabled={!onPress} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: colour.grey.line, gap: space.sm }}>
      <Text style={{ flex: 1, fontFamily: font.medium, fontSize: 16, color: danger ? colour.red : colour.black }}>{label}</Text>
      {value ? <Text style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2 }}>{value}</Text> : null}
      {onPress && chevron ? <Text style={{ fontFamily: font.regular, fontSize: 18, color: colour.grey.text3 }}>›</Text> : null}
    </Pressable>
  );
}

export function SectionLabel({ label }: { label: string }) {
  return <Text style={{ fontFamily: font.semibold, fontSize: 12, letterSpacing: 0.6, color: colour.grey.text2, marginTop: space.md }}>{label}</Text>;
}

/** A thin line of text that says why something did not work (docs/ERROR-MESSAGES.md). */
export function Notice({ text, testID }: { text: string; testID?: string }) {
  return (
    <Text testID={testID} style={{ fontFamily: font.regular, fontSize: 14, color: colour.red }}>
      {text}
    </Text>
  );
}

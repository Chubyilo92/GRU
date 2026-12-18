import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { config, fill, messages } from '@grumani/config';
import { checkGroupSize, checkNickname, partAllowance } from '@grumani/core';
import { ApiRequestError } from '@grumani/api';
import { Button, colour, Field, font, Notice, Page, radius, space } from '@grumani/ui';
import { useAppServices } from '../../shared/services';
import { useNavigation } from '../../shared/navigation';
import { useMe } from '../../shared/me';

/** The live line under the stepper (01 Flow 2 screen 2), from the sharing rule in packages/core. */
export function splitLine(n: number): string {
  const t = messages.yourGroup;
  const { base, extraFor } = partAllowance(n);
  if (n === 1) return t.splitOne;
  if (extraFor === 0) return fill(t.splitEven, { b: base, s: base === 1 ? '' : 's' });
  return fill(t.splitUneven, { r: extraFor, b1: base + 1, rest: n - extraFor, b: base });
}

/**
 * "Who's building the Grumani?" (Grumani-onboarding-1.png screen 2; 01 Flow 2 screen 2). Your nickname, the group name
 * (optional) and how many of you (1 to 12, starts at 5). Next creates the group (the 8 hours start) and goes on to
 * "Who is your Grumani?" (M3).
 */
export function CreateGroupScreen() {
  const { api, device } = useAppServices();
  const nav = useNavigation();
  const { me } = useMe();
  const t = messages.yourGroup;
  const [nickname, setNickname] = useState(me?.nickname ?? '');
  const [groupName, setGroupName] = useState('');
  const [size, setSize] = useState<number>(config.identity.defaultGroupSize);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const nicknameOk = checkNickname(nickname).ok;

  async function next() {
    if (!nicknameOk || !checkGroupSize(size)) return;
    setBusy(true);
    setProblem(null);
    try {
      const group = await api.createGroup({ nickname, groupName, groupSize: size, timezone: device.timezone() });
      nav.refreshMe();
      // Building him comes first (owner, 17 Dec): "Who is your Grumani?", then the parts, before any invite.
      nav.reset({ name: 'buildWho', groupId: group.id });
    } catch (e) {
      if (e instanceof ApiRequestError && e.code === 'too_many_groups') setProblem(messages.refused.tooManyStartTitle);
      else if (e instanceof ApiRequestError && e.status === 429) setProblem(messages.code.slowDown);
      else setProblem(`${config.resilience.errorTitle} That's on us.`);
    } finally {
      setBusy(false);
    }
  }

  const step = (delta: number) => setSize((n) => Math.max(config.groups.minMembers, Math.min(config.groups.maxMembers, n + delta)));

  return (
    <Page
      testID="create-group"
      title={t.title}
      subtitle={t.subtitle}
      onBack={nav.back}
      footer={<Button testID="create-next" label={t.next} disabled={!nicknameOk || busy} onPress={() => void next()} />}
    >
      <Field testID="create-nickname" label={t.nicknameLabel} placeholder={t.nicknamePlaceholder} hint={t.nicknameHint} value={nickname} onChangeText={setNickname} maxLength={config.identity.nicknameMaxLength} autoCapitalize="words" />
      <Field testID="create-group-name" label={t.groupLabel} placeholder={t.groupPlaceholder} value={groupName} onChangeText={setGroupName} maxLength={config.identity.groupNameMaxLength} autoCapitalize="words" />
      <View style={{ gap: space.xs }}>
        <Text style={{ fontFamily: font.semibold, fontSize: 13, color: colour.black }}>{t.sizeLabel}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colour.grey.line, borderRadius: radius.md, padding: space.sm }}>
          <Pressable testID="size-minus" accessibilityRole="button" accessibilityLabel="Fewer" onPress={() => step(-1)} style={{ width: 40, height: 40, borderRadius: radius.sm, backgroundColor: colour.grey.chip, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.semibold, fontSize: 20 }}>−</Text>
          </Pressable>
          <Text testID="size-value" style={{ flex: 1, textAlign: 'center', fontFamily: font.semibold, fontSize: 20, color: colour.black }}>
            {size}
          </Text>
          <Pressable testID="size-plus" accessibilityRole="button" accessibilityLabel="More" onPress={() => step(1)} style={{ width: 40, height: 40, borderRadius: radius.sm, backgroundColor: colour.grey.chip, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.semibold, fontSize: 20 }}>+</Text>
          </Pressable>
        </View>
        <Text testID="size-split" style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>
          {splitLine(size)}
        </Text>
      </View>
      {problem ? <Notice testID="create-problem" text={problem} /> : null}
    </Page>
  );
}

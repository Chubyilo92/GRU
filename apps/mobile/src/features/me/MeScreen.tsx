import { Pressable, ScrollView, Text, View } from 'react-native';
import { config, fill, messages } from '@grumani/config';
import { coinSvg } from '@grumani/avatar';
import { ArtSvg } from '@grumani/avatar/skia';
import type { GroupSummary } from '@grumani/api';
import { Button, colour, DefaultSkeleton, font, InitialCircle, radius, SectionLabel, space, Tag } from '@grumani/ui';
import { useNavigation } from '../../shared/navigation';
import { useMe } from '../../shared/me';

export interface MeTestTool {
  label: string;
  testID: string;
  onPress: () => void;
}

function GrumaniRow({ group, onPress }: { group: GroupSummary; onPress: () => void }) {
  const t = messages;
  return (
    <Pressable testID={`grumani-row-${group.name}`} accessibilityRole="button" onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: colour.grey.line }}>
      {/* Until Sam is born (M3) nobody may see him, so the row shows the group's letter, not a face. */}
      <InitialCircle letter={([...group.name.trim()][0] ?? '?').toLocaleUpperCase()} size={44} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          {/* The owner's choice (17 Dec): the group's name in big letters until Sam is named (M3). */}
          <Text testID="grumani-row-title" style={{ fontFamily: font.semibold, fontSize: 16, color: colour.black }}>{group.name}</Text>
          {group.role === 'creator' ? <Tag label={t.group.creator} /> : null}
        </View>
        <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>
          {group.state === 'building' ? t.group.building : t.me.defaultName}
        </Text>
      </View>
    </Pressable>
  );
}

function NumberTile({ value, label, coin, onPress, testID }: { value: string; label: string; coin?: boolean; onPress?: () => void; testID: string }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} style={{ flex: 1, alignItems: 'center', gap: 2, backgroundColor: colour.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colour.grey.line, paddingVertical: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {coin ? <ArtSvg svg={coinSvg()} width={16} height={16} /> : null}
        <Text testID={testID} style={{ fontFamily: font.bold, fontSize: 19, color: colour.black }}>
          {value}
        </Text>
      </View>
      <Text style={{ fontFamily: font.regular, fontSize: 12, color: colour.grey.text2 }}>{label}</Text>
    </Pressable>
  );
}

/**
 * Me (Grumani-me.png screen 1; 02 section 8): the person, their Grumanis, "New Grumani +200" and "Enter a code",
 * Settings behind the gear, and since M5 the three numbers: points to spend, lifetime points and best streak.
 */
export function MeScreen({ testTools = [] }: { testTools?: readonly MeTestTool[] }) {
  const nav = useNavigation();
  const { me, loading, failed, refresh } = useMe();
  const t = messages.me;
  const atLimit = (me?.groups.length ?? 0) >= config.groups.maxGroupsPerPerson;

  return (
    <ScrollView testID="me-screen" contentContainerStyle={{ padding: space.xl, gap: space.md }}>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
        <Pressable testID="me-settings" accessibilityRole="button" accessibilityLabel="Settings" onPress={() => nav.open({ name: 'settings' })} style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colour.grey.line, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: font.regular, fontSize: 18, color: colour.black }}>⚙︎</Text>
        </Pressable>
      </View>

      {me?.nickname ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
          <InitialCircle letter={([...me.nickname][0] ?? '?').toLocaleUpperCase()} size={72} />
          <View>
            <Text testID="me-nickname" style={{ fontFamily: font.bold, fontSize: 26, color: colour.black }}>
              {me.nickname}
            </Text>
            <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>{t.nicknameLabel}</Text>
          </View>
        </View>
      ) : null}

      {me?.wallet ? (
        <View testID="me-numbers" style={{ flexDirection: 'row', gap: space.sm }}>
          <NumberTile testID="me-points" value={me.wallet.points.toLocaleString('en-GB')} label={messages.wallet.toSpend} coin onPress={me.groups[0] ? () => nav.open({ name: 'wallet', groupId: me.groups[0]!.id }) : undefined} />
          <NumberTile testID="me-lifetime" value={me.wallet.lifetime.toLocaleString('en-GB')} label={messages.wallet.lifetime} />
          <NumberTile testID="me-streak" value={me.wallet.bestStreak === 1 ? messages.wallet.oneDay : fill(messages.wallet.days, { n: me.wallet.bestStreak })} label={messages.wallet.bestStreak} />
        </View>
      ) : null}

      <SectionLabel label={t.yourGrumanis} />
      {me == null && loading ? <DefaultSkeleton /> : null}
      {me == null && failed ? (
        <View testID="me-failed" style={{ gap: space.sm }}>
          <Text style={{ fontFamily: font.regular, fontSize: 15, color: colour.grey.text2 }}>{config.resilience.errorTitle} That's on us.</Text>
          <Button label={config.resilience.errorAction} kind="secondary" onPress={refresh} />
        </View>
      ) : null}
      <View style={{ backgroundColor: colour.white, borderRadius: radius.lg }}>
        {(me?.groups ?? []).map((g) => (
          <GrumaniRow key={g.id} group={g} onPress={() => (g.state === 'building' ? nav.open({ name: 'buildEntry', groupId: g.id }) : nav.home ? nav.home(g.id) : nav.open({ name: 'group', groupId: g.id }))} />
        ))}
      </View>

      <Button
        testID="me-new-grumani"
        label={`+  ${t.newGrumani}`}
        disabled={atLimit}
        onPress={() => nav.open({ name: 'createGroup' })}
        right={<Text style={{ fontFamily: font.bold, fontSize: 16, color: atLimit ? colour.grey.text3 : colour.lime }}>{t.bonus}</Text>}
      />
      {atLimit ? <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>{messages.refused.tooManyStartTitle}</Text> : null}
      <Button testID="me-enter-code" label={t.enterCode} kind="secondary" onPress={() => nav.open({ name: 'enterCode', variant: 'sheet' })} />

      {testTools.length > 0 ? (
        <View testID="dev-tools" style={{ gap: space.sm, marginTop: space.xl }}>
          {testTools.map((tool) => (
            <Button key={tool.testID} testID={tool.testID} label={tool.label} kind="secondary" onPress={tool.onPress} />
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

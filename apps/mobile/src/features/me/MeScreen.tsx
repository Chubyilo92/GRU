import { Pressable, ScrollView, Text, View } from 'react-native';
import { config, fill, messages } from '@grumani/config';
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
  const building = group.state === 'building';
  return (
    <Pressable testID={`grumani-row-${group.name}`} accessibilityRole="button" onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: colour.grey.line }}>
      {/* Until his face is drawn small here, the circle shows the first letter of the name in the row. */}
      <InitialCircle letter={([...(building ? group.name : (group.mascotName ?? t.me.defaultName)).trim()][0] ?? '?').toLocaleUpperCase()} size={44} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          {/* Owner, 19 Dec (as Grumani-me.png): the Grumani's name in big letters, the group and his day underneath. */}
          <Text testID="grumani-row-title" style={{ fontFamily: font.semibold, fontSize: 16, color: colour.black }}>
            {building ? t.me.beingBuilt : (group.mascotName ?? t.me.defaultName)}
          </Text>
          {group.role === 'creator' ? <Tag label={t.group.creator} /> : null}
        </View>
        <Text testID="grumani-row-line" style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>
          {building ? fill(t.me.rowLineBuilding, { group: group.name }) : fill(t.me.rowLine, { group: group.name, day: group.samDay ?? 0 })}
        </Text>
      </View>
    </Pressable>
  );
}

/**
 * Me (Grumani-me.png screen 1; 02 section 8): the person, their Grumanis, "New Grumani +200" and "Enter a code",
 * Settings behind the gear. The three number tiles (points to spend, lifetime points, best streak) arrive with the
 * points (M4a and M5); nothing is shown for them until they mean something.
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

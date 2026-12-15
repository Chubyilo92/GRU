import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { colour, font, radius, space } from '@grumani/ui';
import { dayParams, GOLDEN_LOOKS, LAST_DAY, LAST_OLD_ENGINE_DAY, RECOVERY_LABELS, type Base } from '@grumani/avatar';
import { SamCanvas, preloadSamDays } from '@grumani/avatar/skia';
import { StepSlider } from './Slider';

/**
 * M1a test screen (development builds only): Sam at any day 0 to 30, boy or girl, with a neglect slider
 * for the parts-engine days (7 to 30). A full page, so it has ‹ back top left (02 section 8b).
 */
export function SamTestScreen({ onBack }: { onBack: () => void }) {
  const [base, setBase] = useState<Base>('m');
  const [day, setDay] = useState(0);
  /** null = the day's own neglect */
  const [bad, setBad] = useState<number | null>(null);
  const { height: screenH } = useWindowDimensions();
  const p = dayParams(day);
  const neglectOn = p.engine === 'parts';

  const ownNeglect = Math.round(p.bad * 100);
  const neglectValue = bad === null ? p.bad : bad;
  const look = GOLDEN_LOOKS[base];
  const samHeight = Math.round(Math.min(440, screenH * 0.48));
  useEffect(() => preloadSamDays(base, samHeight), [base, samHeight]);
  const caption = day <= 10 ? RECOVERY_LABELS[day] : day < LAST_DAY ? 'Glow-up' : 'The goal: the look the group built';

  return (
    <View testID="sam-test" style={{ flex: 1, backgroundColor: colour.white }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.sm }}>
        <Pressable testID="sam-test-back" accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} hitSlop={12} style={{ paddingRight: space.md }}>
          <Text style={{ fontFamily: font.regular, fontSize: 30, lineHeight: 32, color: colour.black }}>‹</Text>
        </Pressable>
        <Text style={{ fontFamily: font.semibold, fontSize: 17, color: colour.black }}>Sam test</Text>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xxl, gap: space.lg }}>
        <View style={{ alignItems: 'center', backgroundColor: colour.grey.bg, borderRadius: radius.lg, paddingVertical: space.md }}>
          <SamCanvas
            testID="sam-test-canvas"
            base={base}
            day={day}
            look={look}
            {...(neglectOn && bad !== null ? { bad } : {})}
            height={samHeight}
            fallback={<Text style={{ fontFamily: font.regular, color: colour.grey.text2, padding: space.xl }}>Sam could not be drawn on this phone.</Text>}
          />
        </View>

        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {(['m', 'f'] as const).map((b) => (
            <Pressable key={b} testID={`sam-test-base-${b}`} accessibilityRole="button" accessibilityState={{ selected: base === b }} onPress={() => setBase(b)} style={{ flex: 1, alignItems: 'center', paddingVertical: space.md, borderRadius: radius.pill, backgroundColor: base === b ? colour.black : colour.grey.chip }}>
              <Text style={{ fontFamily: font.semibold, fontSize: 15, color: base === b ? colour.white : colour.black }}>{b === 'm' ? 'Boy' : 'Girl'}</Text>
            </Pressable>
          ))}
        </View>

        <View style={{ gap: space.xs }}>
          <Text testID="sam-test-day" style={{ fontFamily: font.semibold, fontSize: 15, color: colour.black }}>
            Day {day}
          </Text>
          <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>{caption}</Text>
          <StepSlider testID="sam-test-day-slider" label="Day" value={day} min={0} max={LAST_DAY} onChange={setDay} />
        </View>

        <View style={{ gap: space.xs }}>
          <Text testID="sam-test-neglect" style={{ fontFamily: font.semibold, fontSize: 15, color: neglectOn ? colour.black : colour.grey.text3 }}>
            Neglect {neglectOn ? `${Math.round(neglectValue * 100)}%` : ''}
          </Text>
          <Text style={{ fontFamily: font.regular, fontSize: 13, color: colour.grey.text2 }}>
            {neglectOn
              ? bad === null
                ? `Day ${day}'s own neglect (${ownNeglect}%). Drag to try other amounts.`
                : `Set by hand. Day ${day}'s own is ${ownNeglect}%.`
              : `Days 0 to ${LAST_OLD_ENGINE_DAY} have their own fixed rock-bottom look.`}
          </Text>
          <StepSlider testID="sam-test-neglect-slider" label="Neglect" value={neglectOn ? neglectValue : 0} min={0} max={1} step={0.05} disabled={!neglectOn} onChange={setBad} />
          {neglectOn && bad !== null ? (
            <Pressable testID="sam-test-neglect-reset" accessibilityRole="button" onPress={() => setBad(null)} style={{ alignSelf: 'flex-start', paddingVertical: space.xs }}>
              <Text style={{ fontFamily: font.medium, fontSize: 13, color: colour.black, textDecorationLine: 'underline' }}>Use the day&apos;s own neglect</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

import { Pressable, Text, View } from 'react-native';
import { messages } from '@grumani/config';
import { colour, font, radius, space } from '@grumani/ui';
import type { NextStep } from './nextStep';

/** The next step at the end of a game and of the day: what it is, one black button that goes there, and a quiet Home. */
export function StepButtons({ step, onNext, onHome, nextID, homeID }: { step: NextStep; onNext: () => void; onHome: () => void; nextID: string; homeID: string }) {
  return (
    <View style={{ alignSelf: 'stretch', gap: space.md, marginTop: space.sm, paddingTop: space.lg, borderTopWidth: 1, borderTopColor: colour.grey.border }}>
      <View style={{ gap: 2 }}>
        <Text testID="step-title" style={{ fontFamily: font.bold, fontSize: 18, color: colour.black, textAlign: 'center' }}>
          {step.title}
        </Text>
        <Text style={{ fontFamily: font.regular, fontSize: 14, color: colour.grey.text2, textAlign: 'center' }}>{step.sub}</Text>
      </View>
      <Pressable testID={nextID} accessibilityRole="button" onPress={onNext} style={{ backgroundColor: colour.black, borderRadius: radius.md, paddingVertical: 15, alignItems: 'center' }}>
        <Text style={{ fontFamily: font.bold, fontSize: 16, color: colour.white }}>{step.label}</Text>
      </Pressable>
      <Pressable testID={homeID} accessibilityRole="button" onPress={onHome} style={{ paddingVertical: space.sm, alignItems: 'center' }}>
        <Text style={{ fontFamily: font.semibold, fontSize: 15, color: colour.grey.text2 }}>{messages.next.home}</Text>
      </Pressable>
    </View>
  );
}

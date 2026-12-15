import { useRef, useState } from 'react';
import { PanResponder, Pressable, Text, View, type LayoutChangeEvent } from 'react-native';
import { colour, font, radius, space } from '@grumani/ui';

/** A plain drag slider with − and + steps (no extra library; works in Expo Go). Value runs min..max in whole steps. */
export function StepSlider(props: { label: string; value: number; min: number; max: number; step?: number; disabled?: boolean; onChange: (v: number) => void; testID: string }) {
  const { label, value, min, max, step = 1, disabled = false, onChange, testID } = props;
  const [width, setWidth] = useState(1);
  const widthRef = useRef(1);
  const latest = useRef({ onChange, min, max, step, disabled });
  latest.current = { onChange, min, max, step, disabled };
  const setFromX = (x: number) => {
    const l = latest.current;
    if (l.disabled) return;
    const t = Math.max(0, Math.min(1, x / widthRef.current));
    onChangeStepped(l.min + t * (l.max - l.min));
  };
  const onChangeStepped = (raw: number) => {
    const l = latest.current;
    const v = Math.max(l.min, Math.min(l.max, Math.round(raw / l.step) * l.step));
    l.onChange(Number(v.toFixed(4)));
  };
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => setFromX(e.nativeEvent.locationX),
      onPanResponderMove: (e) => setFromX(e.nativeEvent.locationX),
    }),
  ).current;
  const onLayout = (e: LayoutChangeEvent) => {
    widthRef.current = Math.max(1, e.nativeEvent.layout.width);
    setWidth(widthRef.current);
  };
  const t = (value - min) / (max - min || 1);
  const ink = disabled ? colour.grey.border : colour.black;
  const stepBtn = (sign: number, id: string) => (
    <Pressable testID={`${testID}-${id}`} accessibilityRole="button" accessibilityLabel={`${label} ${sign < 0 ? 'down' : 'up'}`} disabled={disabled} onPress={() => onChangeStepped(value + sign * step)} hitSlop={8} style={{ width: 36, height: 36, borderRadius: radius.pill, borderWidth: 1, borderColor: colour.grey.line, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: font.medium, fontSize: 18, color: ink }}>{sign < 0 ? '−' : '+'}</Text>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      {stepBtn(-1, 'down')}
      <View testID={testID} onLayout={onLayout} {...pan.panHandlers} style={{ flex: 1, height: 36, justifyContent: 'center' }} accessibilityRole="adjustable" accessibilityLabel={label}>
        <View pointerEvents="none" style={{ height: 4, borderRadius: 2, backgroundColor: colour.grey.line }}>
          <View style={{ width: Math.max(0, t * width), height: 4, borderRadius: 2, backgroundColor: ink }} />
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', left: Math.max(0, t * width - 11), width: 22, height: 22, borderRadius: 11, backgroundColor: colour.white, borderWidth: 2, borderColor: ink }} />
      </View>
      {stepBtn(1, 'up')}
    </View>
  );
}

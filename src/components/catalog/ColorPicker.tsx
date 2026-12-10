import { useId, useLayoutEffect, useMemo, useState } from 'react';
import { PanResponder, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Minus, Plus } from 'lucide-react-native';
import { hexToHsv, hexToRgb, hsvToHex, hueAt, rgbToHex, saturationValueAt,
  saturationValuePoint, sliderPositionAt, type HsvColor, type RgbColor } from '../../catalog/color';
import { DialogButton } from '../AppDialog';

type Drag = (event: GestureResponderEvent) => void;
type BeginDrag = (event: GestureResponderEvent) => Drag | null;
const CENTER = 150, OUTER_RADIUS = 144, INNER_RADIUS = 104, DIAMOND_RADIUS = 92;
const DIAMOND_SIDE = DIAMOND_RADIUS * Math.SQRT2;
const CHANNELS = [{ name: 'Merah', short: 'R' }, { name: 'Hijau', short: 'G' }, { name: 'Biru', short: 'B' }];
const RING_SEGMENTS = Array.from({ length: 360 }, (_, index) => {
  const start = index, end = start + 2;
  const point = (radius: number, angle: number) => {
    const radians = angle * Math.PI / 180;
    return `${CENTER + radius * Math.cos(radians)},${CENTER - radius * Math.sin(radians)}`;
  };
  return { color: hsvToHex({ h: start + 0.5, s: 1, v: 1 }),
    path: `M${point(OUTER_RADIUS, start)} A${OUTER_RADIUS},${OUTER_RADIUS} 0 0 0 ${point(OUTER_RADIUS, end)}
      L${point(INNER_RADIUS, end)} A${INNER_RADIUS},${INNER_RADIUS} 0 0 1 ${point(INNER_RADIUS, start)} Z` };
});

export function ColorPicker({ value, onChange, disabled }:
  { value: string; onChange: (value: string) => void; disabled: boolean }) {
  const id = useId().replace(/[^\w-]/g, '');
  const [wheelWidth, setWheelWidth] = useState(0);
  const [selection, setSelection] = useState<{ hex: string; hsv: HsvColor }>();
  const normalized = value.trim().toUpperCase();
  const hsv = selection?.hex === normalized ? selection.hsv : hexToHsv(value) ?? selection?.hsv ?? { h: 0, s: 0, v: 1 };
  const color = hsvToHex(hsv);
  const rgb = hexToRgb(color)!;
  const hueColor = hsvToHex({ h: hsv.h, s: 1, v: 1 });
  const angle = hsv.h * Math.PI / 180, hueRadius = (INNER_RADIUS + OUTER_RADIUS) / 2;
  const marker = saturationValuePoint(hsv.s, hsv.v, DIAMOND_RADIUS);
  const ring = useMemo(() => RING_SEGMENTS.map((segment, index) =>
    <Path key={index} d={segment.path} fill={segment.color} />), []);

  function select(next: HsvColor) {
    if (disabled) return;
    const hex = hsvToHex(next);
    setSelection({ hex, hsv: next });
    onChange(hex);
  }
  function wheelPoint(event: GestureResponderEvent) {
    return { x: event.nativeEvent.locationX * 300 / wheelWidth - CENTER,
      y: event.nativeEvent.locationY * 300 / wheelWidth - CENTER };
  }
  function beginWheel(event: GestureResponderEvent): Drag | null {
    if (!wheelWidth) return null;
    const point = wheelPoint(event);
    if (Math.abs(point.x) + Math.abs(point.y) <= DIAMOND_RADIUS + 8) {
      return move => {
        const next = wheelPoint(move);
        select({ ...hsv, ...saturationValueAt(next.x, next.y, DIAMOND_RADIUS) });
      };
    }
    const distance = Math.hypot(point.x, point.y);
    if (distance >= INNER_RADIUS - 8 && distance <= OUTER_RADIUS + 6) {
      return move => {
        const next = wheelPoint(move);
        select({ ...hsv, h: hueAt(next.x, next.y) });
      };
    }
    return null;
  }
  function changeChannel(index: number, nextValue: number) {
    const nextRgb: RgbColor = [...rgb];
    nextRgb[index] = nextValue;
    const next = hexToHsv(rgbToHex(nextRgb))!;
    if (next.s === 0) next.h = hsv.h;
    if (next.v === 0) next.s = hsv.s;
    select(next);
  }
  const wheelGesture = usePickerGesture(disabled, beginWheel);

  return <View style={[styles.picker, disabled && styles.disabled]}>
    <Text style={styles.label}>Pilih warna</Text>
    <Text style={styles.hint}>Pilih rona pada roda, lalu atur saturasi dan kecerahan pada berlian.</Text>
    <View style={styles.wheel} onLayout={event => setWheelWidth(event.nativeEvent.layout.width)}
      {...wheelGesture} accessible={false}>
      <Svg width="100%" height="100%" viewBox="0 0 300 300" pointerEvents="none" accessible={false}>
        <Defs>
          <LinearGradient id={`${id}-saturation`} x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="1" />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id={`${id}-value`} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0" stopColor="#000000" stopOpacity="0" />
            <Stop offset="1" stopColor="#000000" stopOpacity="1" />
          </LinearGradient>
        </Defs>
        {ring}
        <G transform={`translate(${CENTER} ${CENTER}) rotate(45) translate(${-DIAMOND_SIDE / 2} ${-DIAMOND_SIDE / 2})`}>
          <Rect width={DIAMOND_SIDE} height={DIAMOND_SIDE} fill={hueColor} />
          <Rect width={DIAMOND_SIDE} height={DIAMOND_SIDE} fill={`url(#${id}-saturation)`} />
          <Rect width={DIAMOND_SIDE} height={DIAMOND_SIDE} fill={`url(#${id}-value)`} />
          <Rect width={DIAMOND_SIDE} height={DIAMOND_SIDE} fill="none" stroke="#D1D5DB" strokeWidth="1" />
        </G>
        <Circle cx={CENTER + hueRadius * Math.cos(angle)} cy={CENTER - hueRadius * Math.sin(angle)}
          r="12" fill="none" stroke="#111827" strokeWidth="7" />
        <Circle cx={CENTER + hueRadius * Math.cos(angle)} cy={CENTER - hueRadius * Math.sin(angle)}
          r="12" fill="none" stroke="#FFFFFF" strokeWidth="5" />
        <Circle cx={CENTER + marker.x} cy={CENTER + marker.y} r="8" fill={color} stroke="#FFFFFF" strokeWidth="4" />
        <Circle cx={CENTER + marker.x} cy={CENTER + marker.y} r="10" fill="none" stroke="#111827" strokeWidth="1.5" />
      </Svg>
    </View>
    <View style={styles.preview} accessible accessibilityLabel={`Warna dipilih ${color}`}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <Text style={styles.value}>{color}</Text>
    </View>
    <View style={styles.channels}>
      {CHANNELS.map((channel, index) => {
        const minimum: RgbColor = [...rgb], maximum: RgbColor = [...rgb];
        minimum[index] = 0; maximum[index] = 255;
        return <RgbSlider key={channel.short} id={`${id}-${channel.short}`} name={channel.name} short={channel.short}
          value={rgb[index]} minimum={rgbToHex(minimum)} maximum={rgbToHex(maximum)} disabled={disabled}
          onChange={next => changeChannel(index, next)} />;
      })}
    </View>
  </View>;
}

function RgbSlider({ id, name, short, value, minimum, maximum, disabled, onChange }:
  { id: string; name: string; short: string; value: number; minimum: string; maximum: string;
    disabled: boolean; onChange: (value: number) => void }) {
  const [trackWidth, setTrackWidth] = useState(0);
  const width = trackWidth || 120;
  const gesture = usePickerGesture(disabled, () => trackWidth > 24
    ? event => onChange(Math.round(sliderPositionAt(event.nativeEvent.locationX, trackWidth) * 255)) : null);
  const adjust = (delta: number) => { if (!disabled) onChange(Math.max(0, Math.min(255, value + delta))); };
  return <View style={styles.channelRow}>
    <View style={styles.channelValue} accessible={false}>
      <Text style={styles.channelName}>{short}</Text><Text style={styles.value}>{value}</Text>
    </View>
    <DialogButton label={`Kurangi kanal ${name}`} disabled={disabled || value === 0}
      onPress={() => adjust(-1)} style={styles.step}>
      <Minus size={22} color="#FFFFFF" accessible={false} />
    </DialogButton>
    <View style={styles.track} onLayout={event => setTrackWidth(event.nativeEvent.layout.width)}
      {...gesture} accessible accessibilityRole="adjustable" accessibilityLabel={`Kanal ${name} (${short})`}
      accessibilityState={{ disabled }} accessibilityValue={{ min: 0, max: 255, now: value, text: `${value} dari 255` }}
      accessibilityActions={[{ name: 'increment', label: `Tambah ${name}` }, { name: 'decrement', label: `Kurangi ${name}` }]}
      onAccessibilityAction={event => {
        if (event.nativeEvent.actionName === 'increment') adjust(1);
        if (event.nativeEvent.actionName === 'decrement') adjust(-1);
      }}>
      <Svg width="100%" height="48" viewBox={`0 0 ${width} 48`} pointerEvents="none" accessible={false}>
        <Defs><LinearGradient id={id} x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0" stopColor={minimum} /><Stop offset="1" stopColor={maximum} />
        </LinearGradient></Defs>
        <Rect x="12" y="17" width={width - 24} height="14" rx="7" fill={`url(#${id})`} />
        <Circle cx={12 + (width - 24) * value / 255} cy="24" r="10" fill="#FFFFFF" stroke="#111827" strokeWidth="2" />
      </Svg>
    </View>
    <DialogButton label={`Tambah kanal ${name}`} disabled={disabled || value === 255}
      onPress={() => adjust(1)} style={styles.step}>
      <Plus size={22} color="#FFFFFF" accessible={false} />
    </DialogButton>
  </View>;
}

function usePickerGesture(disabled: boolean, begin: BeginDrag) {
  const responder = useMemo(() => createPickerGesture(), []);
  useLayoutEffect(() => { responder.update(disabled, begin); }, [disabled, begin, responder]);
  return responder.panHandlers;
}

function createPickerGesture() {
  let disabled = true;
  let begin: BeginDrag | undefined;
  let drag: Drag | null = null;
  const shouldRespond = (event: GestureResponderEvent) => !disabled && !!begin?.(event);
  const responder = PanResponder.create({
    onStartShouldSetPanResponder: shouldRespond,
    onStartShouldSetPanResponderCapture: shouldRespond,
    onMoveShouldSetPanResponder: () => false,
    onPanResponderGrant: event => { drag = disabled ? null : begin?.(event) ?? null; drag?.(event); },
    onPanResponderMove: event => { if (!disabled) drag?.(event); },
    onPanResponderRelease: () => { drag = null; },
    onPanResponderTerminate: () => { drag = null; },
    onPanResponderTerminationRequest: () => disabled,
    onShouldBlockNativeResponder: () => true,
  });
  return { panHandlers: responder.panHandlers,
    update(nextDisabled: boolean, nextBegin: BeginDrag) { disabled = nextDisabled; begin = nextBegin; } };
}

const styles = StyleSheet.create({
  picker: { padding: 12, gap: 10, borderWidth: 1, borderColor: '#6B7280', borderRadius: 8, backgroundColor: '#555555' },
  label: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  hint: { fontSize: 14, lineHeight: 21, color: '#FFFFFF' },
  wheel: { width: '100%', aspectRatio: 1 },
  preview: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, flexWrap: 'wrap' },
  swatch: { width: 36, height: 28, borderWidth: 1, borderColor: '#FFFFFF', borderRadius: 4 },
  value: { fontSize: 15, color: '#FFFFFF' },
  channels: { gap: 8, paddingTop: 8, borderTopWidth: 1, borderColor: '#9CA3AF' },
  channelRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  channelValue: { minWidth: 38, alignItems: 'center' },
  channelName: { fontSize: 12, fontWeight: '600', color: '#FFFFFF' },
  track: { flex: 1, minWidth: 28, height: 48 },
  step: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#111111' },
  disabled: { opacity: 0.45 },
});

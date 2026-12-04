import { useId, useState } from 'react';
import { StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Minus, Plus } from 'lucide-react-native';
import { brightnessAt, clampUnit, hexToHsv, hsvToHex, hueSaturationAt, type HsvColor } from '../../catalog/color';
import { DialogButton } from '../AppDialog';

export function ColorPicker({ value, onChange, disabled }:
  { value: string; onChange: (value: string) => void; disabled: boolean }) {
  const id = useId().replace(/[^\w-]/g, '');
  const [areaSize, setAreaSize] = useState({ width: 0, height: 0 });
  const [trackWidth, setTrackWidth] = useState(0);
  const [selection, setSelection] = useState<{ hex: string; hsv: HsvColor }>();
  const normalized = value.trim().toUpperCase();
  // Keep precise hue/saturation when brightness reaches black or saturation reaches white.
  const hsv = selection?.hex === normalized ? selection.hsv : hexToHsv(value) ?? selection?.hsv ?? { h: 0, s: 0, v: 1 };
  const color = hsvToHex(hsv);
  const areaWidth = areaSize.width || 300, areaHeight = areaSize.height || 200;
  const markerX = Math.max(10, Math.min(areaWidth - 10, hsv.h / 360 * areaWidth));
  const markerY = Math.max(10, Math.min(areaHeight - 10, hsv.s * areaHeight));
  const width = trackWidth || 240;
  const percentage = Math.round(hsv.v * 100);
  function select(next: HsvColor) {
    if (disabled) return;
    const hex = hsvToHex(next);
    setSelection({ hex, hsv: next });
    onChange(hex);
  }
  function pickColor(event: GestureResponderEvent) {
    if (!areaSize.width || !areaSize.height || disabled) return;
    const { locationX, locationY } = event.nativeEvent;
    select({ ...hsv, ...hueSaturationAt(locationX, locationY, areaSize.width, areaSize.height) });
  }
  function pickBrightness(event: GestureResponderEvent) {
    if (trackWidth <= 24 || disabled) return;
    select({ ...hsv, v: brightnessAt(event.nativeEvent.locationX, trackWidth) });
  }
  function adjustBrightness(delta: number) { select({ ...hsv, v: clampUnit(hsv.v + delta) }); }
  return <View style={[styles.picker, disabled && styles.disabled]}>
    <Text style={styles.label}>Pilih warna</Text>
    <Text style={styles.hint}>Ketuk atau geser pada bidang warna. Atur kecerahan untuk warna lebih gelap.</Text>
    <View style={styles.colorArea} onLayout={event => {
      const { width, height } = event.nativeEvent.layout;
      setAreaSize({ width, height });
    }}
      onStartShouldSetResponder={() => !disabled} onMoveShouldSetResponder={() => !disabled}
      onResponderGrant={pickColor} onResponderMove={pickColor} onResponderTerminationRequest={() => disabled}
      accessible={false}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${areaWidth} ${areaHeight}`} pointerEvents="none" accessible={false}>
        <Defs>
          <LinearGradient id={`${id}-hue`} x1="0%" y1="0%" x2="100%" y2="0%">
            {[0, 60, 120, 180, 240, 300, 360].map(hue =>
              <Stop key={hue} offset={hue / 360} stopColor={hsvToHex({ h: hue, s: 1, v: 1 })} />)}
          </LinearGradient>
          <LinearGradient id={`${id}-saturation`} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="1" />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect width={areaWidth} height={areaHeight} fill={`url(#${id}-hue)`} />
        <Rect width={areaWidth} height={areaHeight} fill={`url(#${id}-saturation)`} />
        <Rect x="0.5" y="0.5" width={areaWidth - 1} height={areaHeight - 1} fill="none" stroke="#6B7280" />
        <Circle cx={markerX} cy={markerY} r="8" fill={color} stroke="#FFFFFF" strokeWidth="4" />
        <Circle cx={markerX} cy={markerY} r="9" fill="none" stroke="#111827" strokeWidth="1.5" />
      </Svg>
    </View>
    <View style={styles.preview} accessible accessibilityLabel={`Warna dipilih ${color}`}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <Text style={styles.value}>{color}</Text>
    </View>
    <View style={styles.heading}>
      <Text style={styles.label}>Kecerahan</Text><Text style={styles.value}>{percentage}%</Text>
    </View>
    <View style={styles.brightnessRow}>
      <DialogButton label="Kurangi kecerahan warna" disabled={disabled || hsv.v <= 0}
        onPress={() => adjustBrightness(-0.05)} style={styles.step}>
        <Minus size={22} color="#111827" accessible={false} />
      </DialogButton>
      <View style={styles.track} onLayout={event => setTrackWidth(event.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => !disabled} onMoveShouldSetResponder={() => !disabled}
        onResponderGrant={pickBrightness} onResponderMove={pickBrightness} onResponderTerminationRequest={() => disabled}
        accessible accessibilityRole="adjustable" accessibilityLabel="Kecerahan warna"
        accessibilityState={{ disabled }} accessibilityValue={{ min: 0, max: 100, now: percentage, text: `${percentage}%` }}
        accessibilityActions={[{ name: 'increment', label: 'Tambah kecerahan' }, { name: 'decrement', label: 'Kurangi kecerahan' }]}
        onAccessibilityAction={event => {
          if (event.nativeEvent.actionName === 'increment') adjustBrightness(0.05);
          if (event.nativeEvent.actionName === 'decrement') adjustBrightness(-0.05);
        }}>
        <Svg width="100%" height="48" viewBox={`0 0 ${width} 48`} pointerEvents="none" accessible={false}>
          <Defs><LinearGradient id={`${id}-brightness`} x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0" stopColor="#000000" />
            <Stop offset="1" stopColor={hsvToHex({ ...hsv, v: 1 })} />
          </LinearGradient></Defs>
          <Rect x="12" y="14" width={width - 24} height="20" rx="5" fill={`url(#${id}-brightness)`}
            stroke="#6B7280" strokeWidth="1" />
          <Circle cx={12 + (width - 24) * hsv.v} cy="24" r="10" fill={color} stroke="#FFFFFF" strokeWidth="3" />
          <Circle cx={12 + (width - 24) * hsv.v} cy="24" r="11" fill="none" stroke="#111827" strokeWidth="1.5" />
        </Svg>
      </View>
      <DialogButton label="Tambah kecerahan warna" disabled={disabled || hsv.v >= 1}
        onPress={() => adjustBrightness(0.05)} style={styles.step}>
        <Plus size={22} color="#111827" accessible={false} />
      </DialogButton>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  picker: { padding: 12, gap: 10, borderWidth: 1, borderColor: '#6B7280', borderRadius: 8, backgroundColor: '#FFFFFF' },
  label: { fontSize: 15, fontWeight: '600', color: '#111827' },
  hint: { fontSize: 14, lineHeight: 21, color: '#4B5563' },
  colorArea: { width: '100%', aspectRatio: 1.5, minHeight: 180 },
  preview: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, flexWrap: 'wrap' },
  swatch: { width: 36, height: 28, borderWidth: 1, borderColor: '#6B7280', borderRadius: 4 },
  value: { fontSize: 15, color: '#111827' },
  heading: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  brightnessRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: { flex: 1, minWidth: 0, height: 48 },
  step: { width: 44, height: 48, backgroundColor: '#F3F4F6', borderColor: '#6B7280' },
  disabled: { opacity: 0.45 },
});

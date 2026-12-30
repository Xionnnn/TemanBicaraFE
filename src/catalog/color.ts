export type HsvColor = { h: number; s: number; v: number };
export type RgbColor = [number, number, number];

export const clampUnit = (value: number) => Math.max(0, Math.min(1, value));

export function hexToHsv(value: string): HsvColor | null {
  const hex = value.trim();
  if (!/^#[\da-f]{6}$/i.test(hex)) return null;
  const [r, g, b] = [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16) / 255);
  const maximum = Math.max(r, g, b), minimum = Math.min(r, g, b), delta = maximum - minimum;
  let hue = 0;
  if (delta > 0) {
    hue = maximum === r ? (g - b) / delta : maximum === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
    hue = ((hue * 60) + 360) % 360;
  }
  return { h: hue, s: maximum === 0 ? 0 : delta / maximum, v: maximum };
}

export function hsvToHex({ h, s, v }: HsvColor): string {
  const hue = ((h % 360) + 360) % 360 / 60;
  const saturation = clampUnit(s), brightness = clampUnit(v);
  const chroma = brightness * saturation, x = chroma * (1 - Math.abs(hue % 2 - 1)), base = brightness - chroma;
  const channels = hue < 1 ? [chroma, x, 0] : hue < 2 ? [x, chroma, 0] : hue < 3 ? [0, chroma, x]
    : hue < 4 ? [0, x, chroma] : hue < 5 ? [x, 0, chroma] : [chroma, 0, x];
  return '#' + channels.map(channel => Math.round((channel + base) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function hexToRgb(value: string): RgbColor | null {
  const hex = value.trim();
  if (!/^#[\da-f]{6}$/i.test(hex)) return null;
  return [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16)) as RgbColor;
}

export function rgbToHex(channels: RgbColor) {
  return '#' + channels.map(value => Math.round(Math.max(0, Math.min(255, value)))
    .toString(16).padStart(2, '0')).join('').toUpperCase();
}

export const CATALOG_BACKGROUND = '#3F4940';
const DARK_TEXT = '#111827', LIGHT_TEXT = '#FFFFFF';

export function catalogBackground(color?: string | null) {
  return color && hexToRgb(color) ? color.trim() : CATALOG_BACKGROUND;
}

function luminance(channels: RgbColor) {
  const [r, g, b] = channels.map(channel => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// WCAG 2 contrast ratio, from 1 to 21; null when either color is not #RRGGBB.
export function contrastRatio(first: string, second: string) {
  const a = hexToRgb(first), b = hexToRgb(second);
  if (!a || !b) return null;
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

// An invalid color gets light text because catalogBackground falls back to a dark one.
export function readableTextColor(background?: string | null) {
  const dark = contrastRatio(background ?? '', DARK_TEXT), light = contrastRatio(background ?? '', LIGHT_TEXT);
  return dark !== null && light !== null && dark > light ? DARK_TEXT : LIGHT_TEXT;
}

export function hueAt(x: number, y: number) {
  return (Math.atan2(-y, x) * 180 / Math.PI + 360) % 360;
}

export function saturationValueAt(x: number, y: number, radius: number) {
  return { s: clampUnit((1 + x / radius + y / radius) / 2),
    v: clampUnit((1 + x / radius - y / radius) / 2) };
}

export function saturationValuePoint(s: number, v: number, radius: number) {
  return { x: (clampUnit(s) + clampUnit(v) - 1) * radius,
    y: (clampUnit(s) - clampUnit(v)) * radius };
}

export function sliderPositionAt(x: number, width: number) {
  return clampUnit((x - 12) / (width - 24));
}

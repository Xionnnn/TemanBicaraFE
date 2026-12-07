export type HsvColor = { h: number; s: number; v: number };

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

export function hueSaturationAt(x: number, y: number, width: number, height: number) {
  return { h: clampUnit(x / width) * 360, s: clampUnit(y / height) };
}

export function brightnessAt(x: number, width: number) {
  return clampUnit((x - 12) / (width - 24));
}

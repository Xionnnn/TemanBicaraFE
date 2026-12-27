const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
const { hexToHsv, hsvToHex, hexToRgb, rgbToHex, hueAt, saturationValueAt,
  saturationValuePoint, sliderPositionAt, contrastRatio, catalogBackground, readableTextColor } = require('../src/catalog/color.ts');

test('primary and secondary hues produce the expected RGB colors', () => {
  for (const [hue, hex] of [[0, '#FF0000'], [60, '#FFFF00'], [120, '#00FF00'], [180, '#00FFFF'], [240, '#0000FF'], [300, '#FF00FF']]) {
    assert.equal(hsvToHex({ h: hue, s: 1, v: 1 }), hex);
    assert.deepEqual(hexToHsv(hex), { h: hue, s: 1, v: 1 });
  }
});

test('white, black, grayscale and pastel colors are represented correctly', () => {
  assert.deepEqual(hexToHsv('#000000'), { h: 0, s: 0, v: 0 });
  assert.deepEqual(hexToHsv('#FFFFFF'), { h: 0, s: 0, v: 1 });
  assert.deepEqual(hexToHsv('#808080'), { h: 0, s: 0, v: 128 / 255 });
  assert.equal(hsvToHex({ h: 0, s: 0.5, v: 1 }), '#FF8080');
  assert.equal(hsvToHex({ h: 60, s: 1, v: 0.5 }), '#808000');
});

test('HEX input normalizes whitespace/case and rejects partial or invalid drafts', () => {
  assert.equal(hsvToHex(hexToHsv('  #dcfce7 ')), '#DCFCE7');
  for (const value of ['', '#', '#123', '123456', '#1234567', '#GG0000', '#000000FF']) assert.equal(hexToHsv(value), null);
});

test('arbitrary six-digit colors round-trip without changing saved RGB bytes', () => {
  let seed = 123456;
  for (let i = 0; i < 512; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const hex = '#' + (seed & 0xFFFFFF).toString(16).padStart(6, '0').toUpperCase();
    assert.equal(hsvToHex(hexToHsv(hex)), hex);
  }
});

test('hue wheel places red at the right and follows the reference counterclockwise', () => {
  for (const [x, y, expected] of [[100, 0, 0], [0, -100, 90], [-100, 0, 180], [0, 100, 270], [100, -100, 45]]) {
    assert.equal(hueAt(x, y), expected);
  }
  assert.ok(hueAt(100, 0.01) > 359);
  assert.ok(hueAt(100, -0.01) < 1);
});

test('diamond corners and midpoint map to white, hue, black and the correct interior color', () => {
  const radius = 92;
  for (const [x, y, expected, hex] of [[0, -radius, { s: 0, v: 1 }, '#FFFFFF'],
    [radius, 0, { s: 1, v: 1 }, '#FF0000'], [0, radius, { s: 1, v: 0 }, '#000000'],
    [-radius, 0, { s: 0, v: 0 }, '#000000'], [0, 0, { s: 0.5, v: 0.5 }, '#804040']]) {
    const sv = saturationValueAt(x, y, radius);
    assert.deepEqual(sv, expected);
    assert.equal(hsvToHex({ h: 0, ...sv }), hex);
  }
});

test('diamond marker and touch coordinates agree at different sizes and clamp outside drags', () => {
  for (const radius of [46, 92, 184]) {
    for (const s of [0, 0.25, 0.5, 0.75, 1]) for (const v of [0, 0.25, 0.5, 0.75, 1]) {
      const point = saturationValuePoint(s, v, radius);
      const actual = saturationValueAt(point.x, point.y, radius);
      assert.ok(Math.abs(actual.s - s) < 1e-12 && Math.abs(actual.v - v) < 1e-12);
    }
  }
  assert.deepEqual(saturationValueAt(500, -500, 92), { s: 0.5, v: 1 });
  assert.deepEqual(saturationValueAt(-500, 500, 92), { s: 0.5, v: 0 });
});

test('RGB channel tracks have exact endpoints and clamp out-of-track taps', () => {
  for (const [x, expected] of [[12, 0], [120, 0.5], [228, 1], [-100, 0], [500, 1]])
    assert.equal(sliderPositionAt(x, 240), expected);
});

test('RGB adjustments retain other channels and keep six-digit HEX values at byte boundaries', () => {
  assert.deepEqual(hexToRgb(' #1234ab '), [18, 52, 171]);
  assert.equal(hexToRgb('#123'), null);
  assert.equal(rgbToHex([-10, 127.5, 300]), '#0080FF');
  for (let value = 0; value <= 255; value++) {
    const channels = [value, 52, 171];
    const hex = rgbToHex(channels);
    assert.deepEqual(hexToRgb(hex), channels);
    assert.equal(hsvToHex(hexToHsv(hex)), hex);
  }
});

test('hue wrapping and brightness/saturation boundaries remain valid RGB values', () => {
  assert.equal(hsvToHex({ h: 360, s: 1, v: 1 }), '#FF0000');
  assert.equal(hsvToHex({ h: -120, s: 1, v: 1 }), '#0000FF');
  assert.equal(hsvToHex({ h: 0, s: 2, v: 2 }), '#FF0000');
  assert.equal(hsvToHex({ h: 0, s: 1, v: -1 }), '#000000');
  assert.equal(hsvToHex({ h: 240, s: -1, v: 1 }), '#FFFFFF');
});

test('contrast ratio follows the WCAG reference values and rejects invalid colors', () => {
  assert.equal(contrastRatio('#000000', '#FFFFFF'), 21);
  assert.equal(contrastRatio('#FFFFFF', '#000000'), 21);
  assert.equal(contrastRatio('#808080', '#808080'), 1);
  assert.equal(contrastRatio('#767676', '#FFFFFF').toFixed(2), '4.54');
  assert.equal(contrastRatio('#123', '#FFFFFF'), null);
});

test('catalog text meets WCAG AA on suggested colors, black, white and the fallback', () => {
  for (const color of ['#D9D9D9', '#E0F2FE', '#FEF3C7', '#FCE7F3', '#DCFCE7', '#F3E8FF', '#FFFFFF']) {
    assert.equal(readableTextColor(color), '#111827');
    assert.ok(contrastRatio(color, '#111827') >= 4.5, color);
  }
  for (const color of ['#000000', '#3F4940']) {
    assert.equal(readableTextColor(color), '#FFFFFF');
    assert.ok(contrastRatio(color, '#FFFFFF') >= 4.5, color);
  }
});

test('missing or invalid dictionary colors use the dark fallback with light text', () => {
  for (const color of [undefined, null, '', '#123', 'red', '#GG0000']) {
    assert.equal(catalogBackground(color), '#3F4940');
    assert.equal(readableTextColor(color), '#FFFFFF');
  }
  assert.equal(catalogBackground(' #dcfce7 '), '#dcfce7');
});

const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
const { hexToHsv, hsvToHex, hueSaturationAt, brightnessAt } = require('../src/catalog/color.ts');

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

test('rectangular field maps horizontal hue and vertical saturation at different sizes', () => {
  assert.deepEqual(hueSaturationAt(0, 0, 300, 180), { h: 0, s: 0 });
  assert.deepEqual(hueSaturationAt(0, 180, 300, 180), { h: 0, s: 1 });
  assert.deepEqual(hueSaturationAt(150, 180, 300, 180), { h: 180, s: 1 });
  assert.deepEqual(hueSaturationAt(300, 180, 300, 180), { h: 360, s: 1 });
  assert.deepEqual(hueSaturationAt(100, 90, 300, 180), { h: 120, s: 0.5 });
  assert.deepEqual(hueSaturationAt(-20, 400, 300, 180), { h: 0, s: 1 });
  assert.deepEqual(hueSaturationAt(500, -20, 300, 180), { h: 360, s: 0 });
  assert.deepEqual(hueSaturationAt(150, 90, 300, 180), hueSaturationAt(75, 45, 150, 90));
});

test('brightness track has exact black/white endpoints and clamps out-of-track taps', () => {
  for (const [x, expected] of [[12, 0], [120, 0.5], [228, 1], [-100, 0], [500, 1]])
    assert.equal(brightnessAt(x, 240), expected);
});

test('hue wrapping and brightness/saturation boundaries remain valid RGB values', () => {
  assert.equal(hsvToHex({ h: 360, s: 1, v: 1 }), '#FF0000');
  assert.equal(hsvToHex({ h: -120, s: 1, v: 1 }), '#0000FF');
  assert.equal(hsvToHex({ h: 0, s: 2, v: 2 }), '#FF0000');
  assert.equal(hsvToHex({ h: 0, s: 1, v: -1 }), '#000000');
  assert.equal(hsvToHex({ h: 240, s: -1, v: 1 }), '#FFFFFF');
});

const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
const { getScrollIndicator } = require('../src/components/pecs/scrollIndicator.ts');

const hidden = { visible: false, width: 0, offset: 0 };

test('indicator stays hidden before layout and while every card fits', () => {
  assert.deepEqual(getScrollIndicator(0, 0, 0), hidden);
  assert.deepEqual(getScrollIndicator(0, 500, 0), hidden);
  assert.deepEqual(getScrollIndicator(0, 200, 360), hidden);
  assert.deepEqual(getScrollIndicator(0, 360, 360), hidden);
  assert.deepEqual(getScrollIndicator(0, 364, 360), hidden);
  assert.equal(getScrollIndicator(0, 365, 360).visible, true);
});

test('indicator follows the scroll position from start to middle to end', () => {
  assert.deepEqual(getScrollIndicator(0, 800, 400), { visible: true, width: 200, offset: 0 });
  assert.deepEqual(getScrollIndicator(200, 800, 400), { visible: true, width: 200, offset: 100 });
  assert.deepEqual(getScrollIndicator(400, 800, 400), { visible: true, width: 200, offset: 200 });
});

test('out-of-range scroll positions keep the indicator inside the track', () => {
  assert.equal(getScrollIndicator(-50, 800, 400).offset, 0);
  assert.equal(getScrollIndicator(900, 800, 400).offset, 200);
});

test('indicator shrinks as cards are added but keeps a visible minimum width', () => {
  const widths = [500, 800, 1600].map(content => getScrollIndicator(0, content, 400).width);
  assert.deepEqual(widths, [320, 200, 100]);
  const long = getScrollIndicator(1e6, 40000, 400);
  assert.equal(long.width, 40);
  assert.equal(long.offset + long.width, 400);
});

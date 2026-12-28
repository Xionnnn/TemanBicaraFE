const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');

function load(file, mocks) {
  const filename = path.resolve(__dirname, '..', file);
  const module = { exports: {} };
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: {
    jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  } }).outputText;
  new Function('require', 'module', 'exports', compiled)(name => name in mocks ? mocks[name] : require(name), module, module.exports);
  return module.exports;
}
const native = { View: 'View', Text: 'Text', Image: 'Image', ScrollView: 'ScrollView', Pressable: 'Pressable',
  StyleSheet: { create: value => value }, useWindowDimensions: () => ({ width: 360, height: 800, fontScale: 1 }) };
const placeholder = name => Object.defineProperty(() => null, 'name', { value: name });
const color = load('src/catalog/color.ts', {});
const icons = { ArrowIcon: placeholder('ArrowIcon'), PecsPlaceholder: placeholder('PecsPlaceholder') };
const assets = Array.from({ length: 98 }, (_, i) => ({ id: `asset-${i}`, name: `Kata ${i}`, path: '', sourceType: 'builtin' }));

const Grid = placeholder('Grid');
const { CatalogAssetGrid } = load('src/components/catalog/CatalogAssetGrid.tsx', {
  react: { ...React, useMemo: fn => fn() }, 'react-native': native, 'lucide-react-native': { Plus: placeholder('Plus') },
  '../../catalog/images': { resolveAssetImage: () => undefined }, '../../catalog/color': color,
  '../pecs/PecsCardGrid': { PecsCardGrid: Grid }, '../pecs/PecsIcons': icons,
  './CatalogControls': { PencilButton: placeholder('PencilButton') },
});
function gridProps(props) {
  const element = CatalogAssetGrid({ onEdit() {}, backgroundColor: '#FFFFFF', ...props });
  assert.equal(element.type, Grid);
  return element.props;
}

test('a dictionary sends every asset once and in order after a single add-word card', () => {
  const { cards, footer, resetScrollOnCardsChange } = gridProps({ assets, onCreate() {} });
  assert.equal(cards.length, 99);
  assert.equal(cards[0].kind, 'create');
  assert.deepEqual(cards.slice(1), assets);
  assert.equal(new Set(cards.map(card => card.id)).size, 99);
  assert.equal(footer, undefined);
  assert.equal(resetScrollOnCardsChange, false);
});

test('a dictionary without word creation sends only its assets', () => {
  assert.deepEqual(gridProps({ assets }).cards, assets);
});

test('an empty dictionary keeps the add-word card and shows the empty message', () => {
  const { cards, footer } = gridProps({ assets: [], onCreate() {} });
  assert.deepEqual(cards.map(card => card.kind), ['create']);
  assert.equal(footer.props.children, 'Kamus ini belum berisi gambar.');
});

function mountCardGrid() {
  const scrolls = [];
  let previous;
  const { PecsCardGrid } = load('src/components/pecs/PecsCardGrid.tsx', {
    react: { ...React, useState: value => [value, () => {}],
      useRef: () => ({ current: { scrollTo: target => scrolls.push(target) } }),
      useEffect: (effect, deps) => {
        if (!previous || deps.some((value, i) => value !== previous[i])) effect();
        previous = deps;
      } },
    'react-native': native, './PecsIcons': icons, '../../catalog/color': color,
  });
  return { scrolls, render: props => PecsCardGrid(props) };
}

test('the card grid returns to the top by default, but only when its cards change', () => {
  const { scrolls, render } = mountCardGrid();
  const first = assets.slice(0, 10);
  render({ cards: first });
  scrolls.length = 0;
  render({ cards: first });
  assert.deepEqual(scrolls, []);
  render({ cards: [...first] });
  assert.deepEqual(scrolls, [{ y: 0, animated: false }]);
});

test('the card grid keeps its scroll position when reset is turned off', () => {
  const { scrolls, render } = mountCardGrid();
  render({ cards: assets, resetScrollOnCardsChange: false });
  render({ cards: [...assets], resetScrollOnCardsChange: false });
  assert.deepEqual(scrolls, []);
});

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');
const React = require('react');
const manifest = require('../assets/pecs/catalog.json');
const catalogRules = require('../src/catalog/catalogStore.ts');
const wordForm = require('../src/catalog/wordForm.ts');

function compile(file, mocks) {
  const code = ts.transpileModule(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', code)(name => name in mocks ? mocks[name] : require(name), module, module.exports);
  return module.exports;
}
const bundled = Object.fromEntries(manifest.assets.map((asset, index) => [asset.path, index + 1000]));
const images = compile('src/catalog/images.ts', { './builtinImages': { BUILTIN_IMAGES: bundled } });
const builtin = manifest.assets.map(asset => ({ ...asset, defaultName: asset.name, sourceType: 'builtin' }));
const custom = { id: 'custom-a', name: 'Kata Kustom', defaultName: '', sourceType: 'custom',
  path: 'custom-images/a.jpg', imageUri: 'file:///account/custom-images/a.jpg' };
const personalized = { ...builtin[0], id: 'personalized-builtin', name: 'Nama Pribadi', imageUri: custom.imageUri };
const missing = { ...custom, id: 'missing', name: 'File Hilang', imageUri: undefined };
const unknown = { ...builtin[0], id: 'unknown', name: 'Referensi Hilang', path: 'unknown.png' };

function nodes(root) {
  if (!root || typeof root !== 'object') return [];
  if (Array.isArray(root)) return root.flatMap(nodes);
  return [root, ...nodes(root.props?.children)];
}

function screen() {
  const slots = [], effects = [], requests = [];
  let cursor = 0;
  const hooks = {
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = typeof initial === 'function' ? initial() : initial;
      return [slots[index], next => { slots[index] = typeof next === 'function' ? next(slots[index]) : next; }];
    },
    useReducer(reducer, initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = initial;
      return [slots[index], action => { slots[index] = reducer(slots[index], action); }];
    },
    useRef(initial) { return slots[cursor++] ??= { current: initial }; },
    useEffect(effect) { const index = cursor++; if (!(index in slots)) { slots[index] = true; effects.push(effect); } },
  };
  const native = Object.fromEntries(['ActivityIndicator', 'Image', 'KeyboardAvoidingView', 'Modal',
    'Pressable', 'ScrollView', 'Text', 'TextInput', 'View'].map(name => [name, name]));
  const { CreateWordModal } = compile('src/components/catalog/CreateWordModal.tsx', {
    react: hooks, 'react-native': { ...native, StyleSheet: { create: value => value }, Platform: { OS: 'android' } },
    'expo-crypto': { randomUUID: () => 'new-id' },
    'lucide-react-native': { Check: 'Check', ChevronDown: 'ChevronDown', ChevronUp: 'ChevronUp', X: 'X' },
    '../../auth/session': { AccountChangedError: class extends Error {} },
    '../../catalog/catalogStore': catalogRules, '../../catalog/wordForm': wordForm, '../../catalog/images': images,
    '../AuthForm': { Action: 'Action', Message: 'Message', styles: {} },
    '../pecs/PecsIcons': { PecsPlaceholder: 'Placeholder' },
  });
  const dictionary = { id: 'target', name: 'Kamus Saya', color: '#D9D9D9', displayOrder: 0 };
  const assets = [...builtin, custom, personalized, missing, unknown];
  const catalog = { dictionaries: [dictionary, { ...dictionary, id: 'source', name: 'asset default' }],
    assets, assetsByDictionary: { target: [], source: assets } };
  const render = () => {
    cursor = 0;
    const tree = CreateWordModal({ catalog, dictionary, pickImage: async () => ({ uri: 'file:///picked.jpg', extension: '.jpg' }),
      onSave: async request => { requests.push(request); return { label: 'Tersimpan', refreshed: true }; }, onClose() {} });
    while (effects.length) effects.shift()();
    return tree;
  };
  const find = predicate => nodes(render()).find(predicate);
  const button = label => find(node => node.type === 'Pressable' && node.props.accessibilityLabel === label);
  const choice = name => find(node => node.type === 'Pressable' && node.props.accessibilityLabel?.startsWith(`Pilih kata ${name}.`));
  const preview = () => find(node => node.type === 'Pressable'
    && /^(Gambar kata tersimpan|Ganti gambar dari galeri|Pilih gambar dari galeri)/.test(node.props.accessibilityLabel));
  const imageIn = node => nodes(node).find(item => item.type === 'Image');
  render();
  return { render, find, button, choice, preview, imageIn, requests, catalog };
}

test('saved-word thumbnails resolve all 98 bundled pictures, custom files and personalized builtin pictures', () => {
  const ui = screen();
  ui.button('Buka daftar kata tersimpan').props.onPress();
  for (const asset of builtin) {
    const image = ui.imageIn(ui.choice(asset.name));
    assert.ok(image, `Missing thumbnail for ${asset.name}`);
    assert.equal(image.props.source, bundled[asset.path]);
    assert.equal(image.props.resizeMode, 'contain');
  }
  assert.deepEqual(ui.imageIn(ui.choice(custom.name)).props.source, { uri: custom.imageUri });
  assert.deepEqual(ui.imageIn(ui.choice(personalized.name)).props.source, { uri: custom.imageUri });
  for (const asset of [missing, unknown]) assert.equal(ui.imageIn(ui.choice(asset.name)), undefined);
});

test('choosing a bundled word displays its preview and saves only its existing identity after confirmation', async () => {
  const ui = screen(), asset = builtin[0];
  ui.button('Buka daftar kata tersimpan').props.onPress();
  ui.choice(asset.name).props.onPress();
  const preview = ui.preview();
  assert.equal(preview.props.disabled, true);
  assert.equal(ui.imageIn(preview).props.source, bundled[asset.path]);
  assert.equal(ui.button('Simpan kata').props.disabled, false);
  assert.equal(ui.requests.length, 0);
  ui.button('Simpan kata').props.onPress();
  await Promise.resolve();
  assert.deepEqual(ui.requests, [{ kind: 'existing', assetId: asset.id, dictionaryId: 'target' }]);
});

test('switching to a custom word updates the preview; editing its label clears selection and unlocks image picking', async () => {
  const ui = screen();
  ui.button('Buka daftar kata tersimpan').props.onPress();
  ui.choice(builtin[0].name).props.onPress();
  ui.button('Buka daftar kata tersimpan').props.onPress();
  ui.choice(custom.name).props.onPress();
  assert.deepEqual(ui.imageIn(ui.preview()).props.source, { uri: custom.imageUri });
  ui.find(node => node.type === 'TextInput').props.onChangeText('Kata berbeda');
  assert.equal(ui.imageIn(ui.preview()), undefined);
  assert.equal(ui.preview().props.disabled, false);
  assert.equal(ui.button('Simpan kata').props.disabled, true);
  ui.preview().props.onPress();
  await Promise.resolve();
  assert.deepEqual(ui.imageIn(ui.preview()).props.source, { uri: 'file:///picked.jpg' });
  ui.find(node => node.type === 'TextInput').props.onChangeText('Kata lain');
  assert.deepEqual(ui.imageIn(ui.preview()).props.source, { uri: 'file:///picked.jpg' });
  assert.equal(ui.catalog.assets.find(asset => asset.id === custom.id).imageUri, custom.imageUri);
  assert.equal(ui.requests.length, 0);
});

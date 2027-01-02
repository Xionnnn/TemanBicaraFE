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
const native = { View: 'View', Text: 'Text', Modal: 'Modal', ScrollView: 'ScrollView', Pressable: 'Pressable',
  ActivityIndicator: 'ActivityIndicator', StyleSheet: { create: value => value }, useWindowDimensions: () => ({ width: 360, height: 800 }) };
const placeholder = name => Object.defineProperty(() => null, 'name', { value: name });
function nodes(root) {
  if (!root || typeof root !== 'object') return [];
  if (Array.isArray(root)) return root.flatMap(nodes);
  return [root, ...nodes(root.props?.children)];
}
const hooks = { ...React, useCallback: fn => fn, useMemo: fn => fn(), useRef: value => ({ current: value }),
  useState: value => [typeof value === 'function' ? value() : value, () => {}] };

for (const showNotice of [false, true]) test(`catalog playback, missing-voice notice ${showNotice ? 'shown' : 'hidden'}`, () => {
  const plays = [], completions = [], selected = []; let stops = 0, clears = 0, homes = 0, retries = 0;
  let voiceReady = true, speechError = '';
  const Grid = placeholder('Grid'), Header = placeholder('Header'), Settings = placeholder('Settings');
  const cards = [{ id: 'a', name: 'Ahihi', path: 'custom-images/a.jpg', sourceType: 'custom' },
    { id: 'b', name: 'mau makan', path: 'builtin/b.png', sourceType: 'builtin' }];
  const { PecsCommunicationScreen } = load('src/components/pecs/PecsCommunicationScreen.tsx', {
    react: hooks, 'react-native': native, 'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
    'expo-router': { useRouter: () => ({ replace: () => { homes++; } }) },
    './CategoryBar': { CategoryBar: placeholder('CategoryBar') }, './PecsCardGrid': { PecsCardGrid: Grid },
    './PecsHeader': { PecsHeader: Header }, './SentenceStrip': { SentenceStrip: placeholder('SentenceStrip') },
    '../../catalog/useCatalog': { useCatalog: () => ({ state: { status: 'ready', catalog: {
      dictionaries: [{ id: 'd' }], assetsByDictionary: { d: cards } } }, retry() {} }) },
    '../../catalog/color': load('src/catalog/color.ts', {}),
    '../../catalog/images': { resolveAssetImage: card => card.path }, '../AuthForm': { Action: placeholder('Action') },
    '../../activity/usePecsActivity': { usePecsActivity: () => ({ error: '', select: item => selected.push(item),
      complete: items => completions.push(items), clear: () => { clears++; } }) },
    '../../speech/useSentenceSpeech': { useSentenceSpeech: () => ({ state: { status: 'ready', selectedId: voiceReady ? 'id-device' : null, error: speechError },
      busy: false, play: (text, accepted) => plays.push({ text, accepted }), stop: async () => { stops++; },
      refresh: () => { retries++; }, chooseVoice() {} }) },
    './SpeechSettings': { SpeechSettings: Settings },
    '../../speech/config': { SHOW_SPEECH_SETTINGS: false, SHOW_MISSING_VOICE_NOTICE: showNotice },
  });
  const tree = nodes(PecsCommunicationScreen({ accountId: 'account-a' }));
  const grid = tree.find(n => n.type === Grid).props, header = tree.find(n => n.type === Header).props;
  assert.equal(grid.backgroundColor, '#3F4940');
  header.onSpeakSentence(); assert.equal(plays.length, 0);
  grid.onSelectCard(grid.cards[0]); grid.onSelectCard(grid.cards[1]); grid.onSelectCard(grid.cards[0]);
  header.onSpeakSentence(); assert.equal(plays[0].text, 'Ahihi mau makan Ahihi');
  assert.equal(completions.length, 0);
  grid.cards[0].activity.label = 'Changed after press';
  plays[0].accepted(); assert.deepEqual(completions[0].map(item => item.label), ['Ahihi', 'mau makan', 'Ahihi']);
  assert.equal(selected.length, 3);
  assert.equal(tree.find(n => n.type === Settings), undefined);
  assert.equal(tree.find(n => n.props?.accessibilityLabel === 'Atur suara Bahasa Indonesia'), undefined);
  header.onClearStrip(); header.onGoHome();
  assert.equal(stops, 2); assert.equal(clears, 1); assert.equal(homes, 1);
  header.onSpeakSentence(); assert.equal(plays.length, 1);
  speechError = 'Suara gagal diputar.';
  const alerts = root => root.filter(n => n.props?.accessibilityRole === 'alert').map(n => n.props.children);
  assert.deepEqual(alerts(nodes(PecsCommunicationScreen({ accountId: 'account-a' }))), [speechError]);
  voiceReady = false;
  const missingVoice = nodes(PecsCommunicationScreen({ accountId: 'account-a' }));
  assert.equal(missingVoice.find(n => n.type === Settings), undefined);
  const retry = missingVoice.find(n => n.props?.title === 'Coba lagi suara');
  assert.equal(!!retry, showNotice);
  assert.equal(missingVoice.some(n => String(n.props?.children).includes('Suara Indonesia belum tersedia')), showNotice);
  if (retry) { retry.props.onPress(); assert.equal(retries, 1); }
  const before = retries;
  missingVoice.find(n => n.type === Grid).props.onSelectCard(grid.cards[0]);
  missingVoice.find(n => n.type === Header).props.onSpeakSentence();
  assert.equal(retries, showNotice ? before + 1 : before);
  assert.equal(plays.length, showNotice ? 1 : 2); assert.equal(completions.length, 1);
});

test('speaker is disabled for empty/busy strips while clear and home remain available', () => {
  const { PecsHeader } = load('src/components/pecs/PecsHeader.tsx', { 'react-native': native,
    './PecsIcons': { HomeIcon: placeholder('Home'), SpeakerIcon: placeholder('Speaker'), TrashIcon: placeholder('Trash') } });
  for (const isStripEmpty of [false, true]) for (const isSpeechBusy of [false, true]) {
    const tree = nodes(PecsHeader({ isStripEmpty, isSpeechBusy, onGoHome() {}, onClearStrip() {}, onSpeakSentence() {} }));
    const button = label => tree.find(n => n.props?.accessibilityLabel === label).props;
    assert.equal(button('Putar suara kalimat').disabled, isStripEmpty || isSpeechBusy);
    assert.equal(button('Hapus semua kartu di kalimat').disabled, isStripEmpty);
    assert.notEqual(button('Kembali ke Beranda').disabled, true);
  }
});

test('voice settings exposes selection, explicit preview, retry, stop and close with setup/loading/error states', () => {
  const Action = placeholder('Action');
  const { SpeechSettings } = load('src/components/pecs/SpeechSettings.tsx', { 'react-native': native, '../AuthForm': { Action } });
  const choices = [], clicks = [];
  const props = { visible: true, busy: false, state: { status: 'ready', voices: [
    { identifier: 'id-device', name: 'Indonesia', language: 'id-ID' }], selectedId: 'id-device', error: '', text: '' },
    onClose: () => clicks.push('close'), onChoose: id => choices.push(id), onTest: () => clicks.push('test'),
    onRetry: () => clicks.push('retry'), onStop: () => clicks.push('stop') };
  let tree = nodes(SpeechSettings(props));
  tree.find(n => n.props?.accessibilityRole === 'radio').props.onPress(); assert.deepEqual(choices, ['id-device']);
  for (const label of ['Uji suara', 'Muat ulang suara', 'Tutup']) tree.find(n => n.props?.title === label).props.onPress();
  assert.deepEqual(clicks, ['test', 'retry', 'close']);
  tree = nodes(SpeechSettings({ ...props, busy: true, state: { ...props.state, status: 'speaking', text: 'Halo' } }));
  assert.equal(tree.find(n => n.props?.title === 'Uji suara').props.disabled, true);
  tree.find(n => n.props?.title === 'Hentikan suara').props.onPress(); assert.equal(clicks.at(-1), 'stop');
  tree.find(n => n.type === 'Modal').props.onRequestClose(); assert.equal(clicks.at(-1), 'close');
  tree = nodes(SpeechSettings({ ...props, state: { ...props.state, voices: [], selectedId: null } }));
  assert.equal(tree.find(n => n.props?.title === 'Uji suara').props.disabled, true);
  assert.ok(tree.some(n => String(n.props?.children).includes('Suara Indonesia belum tersedia')));
  tree = nodes(SpeechSettings({ ...props, busy: true, state: { ...props.state, status: 'loading' } }));
  assert.ok(tree.some(n => String(n.props?.children).includes('Memuat daftar suara')));
  tree = nodes(SpeechSettings({ ...props, state: { ...props.state, status: 'error', error: 'Gagal' } }));
  assert.ok(tree.some(n => n.props?.accessibilityRole === 'alert' && n.props.children === 'Gagal'));
});

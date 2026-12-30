const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const configPlugins = require('expo/config-plugins');

function load(file, mocks) {
  const filename = path.resolve(__dirname, '..', file);
  const module = { exports: {} };
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: {
    jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  } }).outputText;
  new Function('require', 'module', 'exports', compiled)(name => name in mocks ? mocks[name] : require(name), module, module.exports);
  return module.exports;
}
const OrientationLock = { PORTRAIT_UP: 'PORTRAIT_UP', LANDSCAPE: 'LANDSCAPE' };
function setup({ os = 'android', screen = { width: 360, height: 800 }, lockAsync } = {}) {
  const locks = [], sources = [];
  const orientation = load('src/orientation.ts', {
    'react-native': { Platform: { OS: os }, Dimensions: { get: source => { sources.push(source); return screen; } } },
    'expo-screen-orientation': { OrientationLock, lockAsync: lockAsync ?? (async lock => { locks.push(lock); }) },
  });
  return { ...orientation, locks, sources };
}

test('phones are portrait and tablets are landscape however the device is held', () => {
  const { deviceOrientation } = setup();
  for (const [width, height] of [[360, 800], [800, 360]]) assert.equal(deviceOrientation(width, height), 'portrait');
  for (const [width, height] of [[1280, 800], [800, 1280], [960, 600]]) assert.equal(deviceOrientation(width, height), 'landscape');
});

test('the shorter side separates phones from tablets at 600 dp', () => {
  const { deviceOrientation } = setup();
  assert.equal(deviceOrientation(599, 960), 'portrait');
  assert.equal(deviceOrientation(960, 599), 'portrait');
  assert.equal(deviceOrientation(600, 960), 'landscape');
});

test('Android locks once from the full screen size', async () => {
  for (const [screen, expected] of [[{ width: 800, height: 360 }, 'PORTRAIT_UP'], [{ width: 800, height: 1280 }, 'LANDSCAPE']]) {
    const { lockDeviceOrientation, locks, sources } = setup({ screen });
    await lockDeviceOrientation();
    assert.deepEqual(locks, [expected]);
    assert.deepEqual(sources, ['screen']);
  }
});

test('other platforms are left unlocked', async () => {
  for (const os of ['ios', 'web']) {
    const { lockDeviceOrientation, locks } = setup({ os });
    await lockDeviceOrientation();
    assert.deepEqual(locks, []);
  }
});

test('a failed lock never reaches the app', async () => {
  let calls = 0;
  const rejected = setup({ lockAsync: async () => { calls++; throw new Error('no activity'); } });
  await assert.doesNotReject(rejected.lockDeviceOrientation());
  const thrown = setup({ lockAsync: () => { calls++; throw new Error('no native module'); } });
  await assert.doesNotReject(thrown.lockDeviceOrientation());
  assert.equal(calls, 2);
});

test('the config plugin adds the Android 16 property to MainActivity only once', () => {
  const withTabletOrientation = load('plugins/withTabletOrientation.js', {
    'expo/config-plugins': { ...configPlugins, withAndroidManifest: (config, action) => action(config) },
  });
  const other = { $: { 'android:name': 'other.property', 'android:value': 'kept' } };
  const property = { $: { 'android:name': 'android.window.PROPERTY_COMPAT_ALLOW_RESTRICTED_RESIZABILITY', 'android:value': 'true' } };
  const activity = name => ({ $: { 'android:name': name } });
  const config = { modResults: { manifest: { application: [{ $: { 'android:name': '.MainApplication' },
    activity: [activity('.OtherActivity'), { ...activity('.MainActivity'), property: [other] }] }] } } };
  const [otherActivity, mainActivity] = withTabletOrientation(config).modResults.manifest.application[0].activity;
  assert.deepEqual(mainActivity.property, [other, property]);
  withTabletOrientation(config);
  assert.deepEqual(mainActivity.property, [other, property]);
  assert.equal(otherActivity.property, undefined);
});

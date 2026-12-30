const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function load(file, mocks) {
  const filename = path.resolve(__dirname, '..', file);
  const module = { exports: {} };
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: {
    jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  } }).outputText;
  new Function('require', 'module', 'exports', compiled)(name => name in mocks ? mocks[name] : require(name), module, module.exports);
  return module.exports;
}
const OrientationLock = { DEFAULT: 'DEFAULT', PORTRAIT_UP: 'PORTRAIT_UP' };
function setup({ os = 'android', screen = { width: 360, height: 800 }, lockAsync } = {}) {
  const locks = [], sources = [];
  const orientation = load('src/orientation.ts', {
    'react-native': { Platform: { OS: os }, Dimensions: { get: source => { sources.push(source); return screen; } } },
    'expo-screen-orientation': { OrientationLock, lockAsync: lockAsync ?? (async lock => { locks.push(lock); }) },
  });
  return { ...orientation, locks, sources };
}

test('phones and tablets are told apart however the device is held', () => {
  const { isTabletScreen } = setup();
  for (const [width, height] of [[360, 800], [800, 360]]) assert.equal(isTabletScreen(width, height), false);
  for (const [width, height] of [[1280, 800], [800, 1280], [960, 600]]) assert.equal(isTabletScreen(width, height), true);
});

test('the shorter side separates phones from tablets at 600 dp', () => {
  const { isTabletScreen } = setup();
  assert.equal(isTabletScreen(599, 960), false);
  assert.equal(isTabletScreen(960, 599), false);
  assert.equal(isTabletScreen(600, 960), true);
});

test('Android phones lock to portrait and tablets rotate freely', async () => {
  for (const [width, height, expected] of [[360, 800, 'PORTRAIT_UP'], [800, 360, 'PORTRAIT_UP'],
    [800, 1280, 'DEFAULT'], [1280, 800, 'DEFAULT']]) {
    const { lockDeviceOrientation, locks, sources } = setup({ screen: { width, height } });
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

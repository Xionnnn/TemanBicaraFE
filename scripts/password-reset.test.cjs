const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');
const { ApiError } = require('../src/auth/api.ts');

const screenCode = ts.transpileModule(readFileSync(require.resolve('../src/app/reset-password.tsx'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText;

function screen({ expired = false, reset = async () => {} } = {}) {
  let now = 10000, cursor = 0, nextTimer = 0, tree;
  const hooks = [], pendingEffects = [], timers = new Map(), listeners = new Map();
  const routes = [], requests = [];
  const auth = {
    online: true,
    passwordResetGrant: { resetToken: 'test-token', expiresAt: expired ? now : now + 600000 },
    setPasswordResetGrant: grant => { auth.passwordResetGrant = grant; },
  };
  const navigation = { addListener: (event, callback) => {
    listeners.set(event, callback);
    return () => listeners.delete(event);
  } };
  const router = { replace: route => { routes.push(route); } };
  const react = {
    useState: initial => {
      const index = cursor++;
      if (!(index in hooks)) hooks[index] = initial;
      return [hooks[index], value => { hooks[index] = value; }];
    },
    useRef: initial => {
      const index = cursor++;
      return hooks[index] ??= { current: initial };
    },
    useEffect: (effect, dependencies) => {
      const index = cursor++;
      if (!hooks[index] || dependencies.some((value, i) => !Object.is(value, hooks[index].dependencies[i]))) {
        hooks[index]?.cleanup?.();
        pendingEffects.push(() => { hooks[index] = { dependencies, cleanup: effect() }; });
      }
    },
  };
  const jsx = (type, props) => ({ type, props });
  const modules = {
    react,
    'react/jsx-runtime': { jsx, jsxs: jsx },
    'react-native': { Modal: 'Modal', Pressable: 'Pressable', Text: 'Text', View: 'View' },
    'expo-router': { Redirect: 'Redirect', useNavigation: () => navigation, useRouter: () => router },
    '../auth/AuthProvider': { useAuth: () => auth },
    '../auth/api': { ApiError, authApi: { resetPassword: async (...args) => { requests.push(args); return reset(...args); } } },
    '../components/AuthForm': { Action: 'Action', AuthForm: 'AuthForm', Field: 'Field', Message: 'Message', styles: {} },
  };
  const exports = {};
  vm.runInNewContext(screenCode, {
    exports,
    require: name => {
      assert.ok(name in modules, `Unexpected dependency: ${name}`);
      return modules[name];
    },
    Date: { now: () => now },
    setTimeout: (callback, delay) => {
      const id = ++nextTimer;
      timers.set(id, { callback, at: now + delay });
      return id;
    },
    clearTimeout: id => timers.delete(id),
  });

  function render() {
    cursor = 0;
    tree = exports.default();
    pendingEffects.splice(0).forEach(effect => effect());
  }
  function nodes(node) {
    if (!node || typeof node !== 'object') return [];
    if (Array.isArray(node)) return node.flatMap(nodes);
    return [node, ...nodes(node.props?.children)];
  }
  function find(type, match = () => true) {
    return nodes(tree).find(node => node.type === type && match(node.props));
  }
  function fill(password = 'new-password', confirmation = password) {
    find('Field', props => props.label === 'Password').props.onChangeText(password);
    find('Field', props => props.label === 'Konfirmasi Password').props.onChangeText(confirmation);
    render();
  }
  async function submit() {
    find('Action', props => props.title === 'Ganti Password').props.onPress();
    await new Promise(resolve => setImmediate(resolve));
    render();
  }
  function advance(milliseconds) {
    now += milliseconds;
    for (const [id, timer] of timers) {
      if (timer.at <= now) { timers.delete(id); timer.callback(); }
    }
    render();
  }
  render();
  return {
    auth, routes, requests, timers, find, fill, submit, advance,
    message: () => find('Message')?.props.children,
    blur: () => { listeners.get('blur')?.(); },
    unmount: () => { hooks.forEach(hook => hook?.cleanup?.()); },
  };
}

test('an expired grant waits for submit, shows an error, and redirects only after two seconds', async () => {
  const f = screen({ expired: true });
  f.advance(10000);
  assert.deepEqual(f.routes, []);
  assert.equal(f.timers.size, 0);
  f.fill();
  await f.submit();
  assert.match(f.message(), /izin ganti password.*tidak berlaku/i);
  assert.equal(f.find('Field').props.value, '');
  assert.equal(f.find('Field').props.editable, false);
  assert.equal(f.find('Action').props.disabled, true);
  assert.equal(f.find('Text', props => props.children === 'Minta kode baru'), undefined);
  assert.equal(f.requests.length, 0);
  await f.submit();
  assert.equal(f.timers.size, 1);
  assert.ok(f.auth.passwordResetGrant);
  f.advance(1999);
  assert.deepEqual(f.routes, []);
  f.advance(1);
  assert.deepEqual(f.routes, ['/forgot-password']);
  assert.equal(f.auth.passwordResetGrant, null);
});

test('server reset_expired triggers the same delayed return even when the local grant is valid', async () => {
  const f = screen({ reset: async () => { throw new ApiError(400, { code: 'reset_expired' }); } });
  f.fill();
  await f.submit();
  assert.equal(f.requests.length, 1);
  assert.match(f.message(), /halaman Lupa Password dalam 2 detik/);
  assert.deepEqual(f.routes, []);
  f.advance(2000);
  assert.deepEqual(f.routes, ['/forgot-password']);
});

test('password and confirmation errors stay on the form without scheduling a redirect', async () => {
  const f = screen();
  f.fill('short');
  await f.submit();
  assert.match(f.message(), /8–128/);
  f.fill('new-password', 'different-password');
  await f.submit();
  assert.match(f.message(), /Konfirmasi password tidak sama/);
  assert.equal(f.find('Field').props.editable, true);
  assert.equal(f.timers.size, 0);
  assert.equal(f.requests.length, 0);
});

for (const [label, password, confirmation] of [
  ['empty fields', '', ''],
  ['a short password', 'short', 'short'],
  ['a mismatched confirmation', 'new-password', 'different-password'],
]) {
  test(`an expired grant takes priority over ${label}`, async () => {
    const f = screen({ expired: true });
    f.fill(password, confirmation);
    await f.submit();
    assert.match(f.message(), /izin ganti password.*tidak berlaku/i);
    assert.equal(f.find('Action').props.disabled, true);
    assert.equal(f.requests.length, 0);
    f.advance(2000);
    assert.deepEqual(f.routes, ['/forgot-password']);
  });
}

test('network errors permit retry without redirecting', async () => {
  const f = screen({ reset: async () => { throw new ApiError(503, { message: 'Periksa koneksi.' }); } });
  f.fill();
  await f.submit();
  assert.equal(f.message(), 'Periksa koneksi.');
  assert.equal(f.find('Action').props.disabled, false);
  f.advance(5000);
  assert.deepEqual(f.routes, []);
  assert.ok(f.auth.passwordResetGrant);
});

test('success still shows the confirmation modal and returns to Login on request', async () => {
  const f = screen();
  f.fill();
  await f.submit();
  assert.equal(f.find('Modal').props.visible, true);
  assert.deepEqual(f.routes, []);
  assert.equal(f.timers.size, 0);
  f.find('Action', props => props.title === 'Kembali ke Masuk').props.onPress();
  assert.deepEqual(f.routes, ['/']);
  assert.equal(f.auth.passwordResetGrant, null);
});

for (const leave of ['blur', 'unmount']) {
  test(`${leave} cancels a pending redirect`, async () => {
    const f = screen({ expired: true });
    f.fill();
    await f.submit();
    f[leave]();
    assert.equal(f.timers.size, 0);
    f.advance(5000);
    assert.deepEqual(f.routes, []);
  });
}

test('returning to Login during the delay cancels navigation back to recovery', async () => {
  const f = screen({ expired: true });
  f.fill();
  await f.submit();
  f.find('Pressable').props.onPress();
  f.blur();
  f.advance(5000);
  assert.deepEqual(f.routes, ['/']);
});

test('a late reset_expired response after leaving cannot schedule navigation or clear a newer grant', async () => {
  let reject;
  const response = new Promise((_, fail) => { reject = fail; });
  const f = screen({ reset: () => response });
  f.fill();
  const pending = f.submit();
  f.blur();
  const newerGrant = { resetToken: 'newer-token', expiresAt: 900000 };
  f.auth.setPasswordResetGrant(newerGrant);
  reject(new ApiError(400, { code: 'reset_expired' }));
  await pending;
  f.advance(5000);
  assert.equal(f.timers.size, 0);
  assert.deepEqual(f.routes, []);
  assert.equal(f.auth.passwordResetGrant, newerGrant);
});

const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const ts = require('typescript');
const { SessionController, OnlineAccessError } = require('../src/auth/session.ts');

function loginScreen(snapshot, online) {
  const jsx = (type, props) => ({ type, props });
  let calls = 0;
  const modules = {
    react: { useState: initial => [initial, () => {}], useRef: current => ({ current }) },
    'react/jsx-runtime': { jsx, jsxs: jsx },
    'react-native': { Pressable: 'Pressable', Text: 'Text' },
    'expo-router': { Redirect: 'Redirect', useRouter: () => ({}) },
    '../auth/AuthProvider': { useAuth: () => ({ snapshot, online, controller: {}, setVerification() {}, setPasswordResetGrant() {} }) },
    '../auth/api': { ApiError: class extends Error {}, authApi: { login: () => { calls++; } } },
    '../components/AuthForm': { Action: 'Action', AuthForm: 'AuthForm', Field: 'Field', Message: 'Message', styles: {} },
    '../sync/actions': { notifyDatabaseAction: () => { calls++; } },
  };
  const code = ts.transpileModule(fs.readFileSync(require.resolve('../src/app/index.tsx'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', code)(name => { assert.ok(name in modules, name); return modules[name]; }, mod, mod.exports);
  return { tree: mod.exports.default(), calls: () => calls };
}
const account = { id: '11111111-1111-4111-8111-111111111111', username: 'Siswa', role: 'Student' };

test('an active account bypasses Login offline for every online-access state without an API/sync call', () => {
  for (const onlineAccess of ['unknown', 'allowed', 'blocked']) {
    const ui = loginScreen({ phase: 'signedIn', account, onlineAccess }, false);
    assert.equal(ui.tree.type, 'Redirect');
    assert.equal(ui.tree.props.href, '/home');
    assert.equal(ui.calls(), 0);
  }
});

test('online rejection still exposes Login for reauthentication; other active online sessions go Home', () => {
  for (const onlineAccess of ['unknown', 'allowed', 'blocked']) {
    const ui = loginScreen({ phase: 'signedIn', account, onlineAccess }, true);
    assert.equal(ui.tree.type, onlineAccess === 'blocked' ? 'AuthForm' : 'Redirect');
  }
});

test('a signed-out user cannot bypass Login or submit the offline login button', () => {
  const ui = loginScreen({ phase: 'signedOut', account: null, onlineAccess: 'unknown' }, false);
  assert.equal(ui.tree.type, 'AuthForm');
  const walk = node => !node || typeof node !== 'object' ? [] : Array.isArray(node) ? node.flatMap(walk)
    : [node, ...walk(node.props?.children)];
  assert.equal(walk(ui.tree).find(node => node.type === 'Action').props.disabled, true);
  assert.equal(ui.calls(), 0);
});

test('offline restoration preserves the same account and storage; Logout survives restart and cancels the bypass', async () => {
  let journal = { active: { account, credential: 'existing-server-token' }, pendingRevocations: [] };
  const opened = []; let apiCalls = 0;
  const deps = { load: async () => structuredClone(journal), save: async value => { journal = structuredClone(value); },
    open: async id => { opened.push(id); return { database: { closeAsync: async () => {} } }; },
    revoke: async () => { throw Error('offline'); }, me: async () => { apiCalls++; throw Error('offline'); },
    isUnauthorized: error => error?.status === 401 };
  const controller = new SessionController(deps);
  await controller.restore();
  assert.equal(apiCalls, 0);
  assert.deepEqual(opened, [account.id]);
  assert.deepEqual(controller.getSnapshot().account, account);
  assert.equal(loginScreen(controller.getSnapshot(), false).tree.type, 'Redirect');
  await assert.rejects(controller.withCredential(account.id, async () => { throw { status: 401 }; }));
  assert.equal(loginScreen(controller.getSnapshot(), false).tree.type, 'Redirect');
  assert.equal(controller.getSnapshot().onlineAccess, 'blocked');
  assert.equal(await controller.withAccount(account.id, async () => 'local'), 'local');
  await assert.rejects(controller.withCredential(account.id, async () => 'must not send'), OnlineAccessError);
  await controller.logout();
  const reopened = new SessionController(deps); await reopened.restore();
  assert.equal(reopened.getSnapshot().phase, 'signedOut');
  assert.equal(loginScreen(reopened.getSnapshot(), false).tree.type, 'AuthForm');
  assert.deepEqual(opened, [account.id]);
  assert.equal(journal.active, null);
});

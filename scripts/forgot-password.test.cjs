const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');
const { ApiError } = require('../src/auth/api.ts');

const screenCode = ts.transpileModule(readFileSync(require.resolve('../src/app/forgot-password.tsx'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText;

const masked = 's***@example.test';
const challenge = (recoveryTicket, resendAfter = 60) => ({ recoveryTicket, email: masked, resendAfter });

function screen(sends) {
  let now = 10000, cursor = 0, tree;
  const hooks = [], pendingEffects = [], intervals = [];
  const routes = [], sent = [], verified = [];
  const auth = {
    online: true, snapshot: { phase: 'signedOut' }, grant: null,
    setPasswordResetGrant: grant => { auth.grant = grant; },
  };
  const react = {
    useState: initial => {
      const index = cursor++;
      if (!(index in hooks)) hooks[index] = initial;
      return [hooks[index], value => { hooks[index] = typeof value === 'function' ? value(hooks[index]) : value; }];
    },
    useRef: initial => {
      const index = cursor++;
      return hooks[index] ??= { current: initial };
    },
    useEffect: (effect, dependencies) => {
      const index = cursor++;
      if (!hooks[index] || dependencies.some((value, i) => !Object.is(value, hooks[index].dependencies[i])))
        pendingEffects.push(() => { hooks[index] = { dependencies, cleanup: effect() }; });
    },
  };
  const jsx = (type, props) => ({ type, props });
  const modules = {
    react,
    'react/jsx-runtime': { jsx, jsxs: jsx },
    'react-native': { KeyboardAvoidingView: 'KeyboardAvoidingView', Modal: 'Modal', Platform: { OS: 'android' },
      Pressable: 'Pressable', ScrollView: 'ScrollView', Text: 'Text', View: 'View' },
    'expo-router': { Redirect: 'Redirect', useLocalSearchParams: () => ({}), useRouter: () => ({ replace: route => routes.push(route) }) },
    'lucide-react-native': { Check: 'Check', X: 'X' },
    '../auth/AuthProvider': { useAuth: () => auth },
    '../auth/api': { ApiError, authApi: {
      forgotPassword: async email => { sent.push(email); return sends.shift()(); },
      verifyPasswordReset: async (ticket, code) => { verified.push([ticket, code]); return { resetToken: 'grant', expiresIn: 600 }; },
    } },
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
    setInterval: callback => intervals.push(callback),
    clearInterval: () => {},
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
  async function press(node) {
    assert.ok(node, 'control not rendered');
    assert.notEqual(node.props.disabled, true, 'control is disabled');
    node.props.onPress();
    await new Promise(resolve => setImmediate(resolve));
    render();
  }
  render();
  return {
    sent, verified, routes, find,
    type(label, value) { find('Field', props => props.label === label).props.onChangeText(value); render(); },
    send: () => press(find('Action', props => props.title === 'Kirim Kode')),
    resend: () => press(find('Action', props => props.title === 'Kirim Ulang Kode')),
    verify: () => press(find('Pressable', props => props.accessibilityLabel === 'Verifikasi kode OTP')),
    advance(milliseconds) { now += milliseconds; intervals.forEach(callback => callback()); render(); },
  };
}

test('a successful resend replaces the stored recovery ticket', async () => {
  const f = screen([async () => challenge('ticket-1'), async () => challenge('ticket-2')]);
  f.type('Email', 'Student@Example.test');
  await f.send();
  f.advance(60000);
  await f.resend();
  f.type('Kode OTP', '123456');
  await f.verify();
  assert.deepEqual(f.sent, ['student@example.test', 'student@example.test']);
  assert.deepEqual(f.verified, [['ticket-2', '123456']]);
  assert.deepEqual(f.routes, ['/reset-password']);
});

test('after a lost response, resend_wait swaps in the ticket the server issued', async () => {
  const f = screen([
    async () => challenge('ticket-1'),
    // The server committed ticket-2 and queued its email, but the response never reached the app.
    async () => { throw new Error('Network request failed'); },
    async () => { throw new ApiError(429, { code: 'resend_wait', message: 'Tunggu sebelum mengirim kode lagi.',
      ...challenge('ticket-2', 42) }); },
  ]);
  f.type('Email', 'student@example.test');
  await f.send();
  f.advance(60000);
  await f.resend();
  await f.resend();
  assert.equal(f.find('Action', props => props.title === 'Kirim ulang dalam 42 detik')?.props.disabled, true);
  f.type('Kode OTP', '654321');
  await f.verify();
  assert.deepEqual(f.verified, [['ticket-2', '654321']]);
});

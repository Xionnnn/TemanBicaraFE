const assert = require('node:assert/strict');
const http = require('node:http');
const { once } = require('node:events');
const { afterEach, beforeEach, test } = require('node:test');
const { ApiError, authApi } = require('../src/auth/api.ts');
const { SessionController } = require('../src/auth/session.ts');

const account = { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', username: 'student', role: 'Student' };
const session = { account, credential: 'opaque-protected-credential' };
const verification = { verificationTicket: 'verify-ticket', email: 's***@example.test', resendAfter: 60 };
const recovery = { recoveryTicket: 'recover-ticket', email: verification.email, resendAfter: 60 };
const originalUrl = process.env.EXPO_PUBLIC_API_URL;

beforeEach(() => { process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test'; });
afterEach(() => {
  if (originalUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL;
  else process.env.EXPO_PUBLIC_API_URL = originalUrl;
});

function respond(t, body, status = 200, headers = {}) {
  return t.mock.method(globalThis, 'fetch', async () => new Response(
    status === 204 ? null : typeof body === 'string' ? body : JSON.stringify(body), { status, headers }));
}

test('all nine auth endpoints use the backend methods, bodies, bearer headers, and response contracts', async t => {
  const requests = [];
  const server = http.createServer(async (req, res) => {
    let text = '';
    for await (const chunk of req) text += chunk;
    requests.push({ path: req.url, method: req.method, body: text ? JSON.parse(text) : undefined,
      authorization: req.headers.authorization, accept: req.headers.accept });
    const bodies = { register: verification, 'resend-verification': verification, login: session, me: account,
      'forgot-password': recovery, 'verify-password-reset': { resetToken: 'reset-grant', expiresIn: 600 } };
    const name = req.url.split('/').at(-1);
    res.writeHead(name === 'register' || name === 'forgot-password' ? 202 : bodies[name] ? 200 : 204,
      { 'Content-Type': 'application/json' });
    res.end(bodies[name] ? JSON.stringify(bodies[name]) : undefined);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  process.env.EXPO_PUBLIC_API_URL = ` http://127.0.0.1:${server.address().port}/ `;
  const data = { username: account.username, password: 'test-password', confirmPassword: 'test-password',
    email: 'student@example.test', role: account.role };
  assert.deepEqual(await authApi.register(data), verification);
  assert.equal(await authApi.verify('verify-ticket', '123456'), undefined);
  assert.deepEqual(await authApi.resend('verify-ticket'), verification);
  assert.deepEqual(await authApi.login(data.username, data.password), session);
  assert.deepEqual(await authApi.me(session.credential), account);
  assert.equal(await authApi.revoke(session.credential), undefined);
  assert.deepEqual(await authApi.forgotPassword(data.email), recovery);
  assert.deepEqual(await authApi.verifyPasswordReset('recover-ticket', '654321'), { resetToken: 'reset-grant', expiresIn: 600 });
  assert.equal(await authApi.resetPassword('reset-grant', data.password, data.confirmPassword), undefined);
  assert.deepEqual(requests.map(({ path, method, body, authorization }) => [path, method, body, authorization]), [
    ['/auth/register', 'POST', data, undefined],
    ['/auth/verify-email', 'POST', { verificationTicket: 'verify-ticket', code: '123456' }, undefined],
    ['/auth/resend-verification', 'POST', { verificationTicket: 'verify-ticket' }, undefined],
    ['/auth/login', 'POST', { username: data.username, password: data.password }, undefined],
    ['/auth/me', 'GET', undefined, `Bearer ${session.credential}`],
    ['/auth/logout', 'POST', undefined, `Bearer ${session.credential}`],
    ['/auth/forgot-password', 'POST', { email: data.email }, undefined],
    ['/auth/verify-password-reset', 'POST', { recoveryTicket: 'recover-ticket', code: '654321' }, undefined],
    ['/auth/reset-password', 'POST', { resetToken: 'reset-grant', password: data.password, confirmPassword: data.password }, undefined],
  ]);
  assert.ok(requests.every(req => req.accept === 'application/json'));
});

test('backend validation details reach the existing form error message', async t => {
  respond(t, { code: 'invalid_input', message: 'Periksa kembali data yang Anda masukkan.',
    errors: { Email: ['Email tidak valid.', 'Email tidak valid.'], Username: ['Username terlalu pendek.', null] } }, 400);
  await assert.rejects(authApi.register({}), error => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.code, 'invalid_input');
    assert.match(error.message, /Email tidak valid\./);
    assert.match(error.message, /Username terlalu pendek\./);
    assert.equal(error.message.match(/Email tidak valid\./g).length, 1);
    assert.deepEqual(error.errors.Username, ['Username terlalu pendek.']);
    return true;
  });
});

test('unverified login and SMTP failure retain the challenge for continuing verification', async t => {
  for (const status of [403, 503]) {
    const mock = respond(t, { ...verification, code: status === 403 ? 'verification_required' : 'email_delivery_failed',
      message: 'Periksa email Anda.' }, status);
    await assert.rejects(authApi.login('student', 'test-password'), error => {
      assert.deepEqual(error.verification, verification);
      return true;
    });
    mock.mock.restore();
  }
});

test('recovery errors preserve their ticket and use Retry-After when the body omits the cooldown', async t => {
  respond(t, { recoveryTicket: recovery.recoveryTicket, email: recovery.email, code: 'resend_wait' }, 429, { 'Retry-After': '45' });
  await assert.rejects(authApi.forgotPassword('student@example.test'), error => {
    assert.deepEqual(error.recovery, { ...recovery, resendAfter: 45 });
    assert.equal(error.resendAfter, 45);
    return true;
  });
});

test('the backend rate limiter can return only a Retry-After header', async t => {
  respond(t, { code: 'rate_limited', message: 'Terlalu banyak percobaan. Tunggu satu menit.' }, 429, { 'Retry-After': '60' });
  await assert.rejects(authApi.resend('verify-ticket'), error => error.status === 429 && error.resendAfter === 60);
});

test('an HTTP-date Retry-After is converted to seconds', async t => {
  t.mock.method(Date, 'now', () => Date.UTC(2026, 10, 28, 0, 0, 0));
  respond(t, '', 429, { 'Retry-After': 'Sat, 28 Nov 2026 00:01:00 GMT' });
  await assert.rejects(authApi.resend('verify-ticket'), error => error.resendAfter === 60);
});

test('missing and invalid API configuration fails before sending credentials', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => { throw new Error('must not send'); });
  for (const value of ['', 'localhost:5210', 'ftp://api.test', 'https://user:pass@api.test', 'https://api.test?token=x', 'https://api.test#auth']) {
    process.env.EXPO_PUBLIC_API_URL = value;
    await assert.rejects(authApi.login('student', 'test-password'), error => error.code === 'invalid_configuration');
  }
  assert.equal(fetch.mock.callCount(), 0);
});

test('malformed or mismatched success bodies never become an authenticated account', async t => {
  for (const body of ['<html>proxy</html>', null, {}, { ...session, account: { ...account, id: '1' } },
    { ...session, account: { ...account, role: 'Admin' } }, { ...session, credential: '' }]) {
    const mock = respond(t, body);
    await assert.rejects(authApi.login('student', 'test-password'), error => error.code === 'invalid_response');
    mock.mock.restore();
  }
});

test('204 is accepted only for void endpoints, not a missing login or recovery response', async t => {
  respond(t, null, 204);
  assert.equal(await authApi.revoke(session.credential), undefined);
  await assert.rejects(authApi.login('student', 'test-password'), error => error.code === 'invalid_response');
  await assert.rejects(authApi.forgotPassword('student@example.test'), error => error.code === 'invalid_response');
});

test('invalid challenge delays, reset expiry, and non-JSON void responses are rejected', async t => {
  const cases = [
    [() => authApi.resend('verify-ticket'), { ...verification, resendAfter: -1 }],
    [() => authApi.forgotPassword('student@example.test'), { ...recovery, resendAfter: '60' }],
    [() => authApi.verifyPasswordReset('recover-ticket', '654321'), { resetToken: 'grant', expiresIn: 0 }],
    [() => authApi.me(session.credential), { ...account, role: 'Admin' }],
    [() => authApi.revoke(session.credential), '<html>proxy</html>'],
  ];
  for (const [invoke, body] of cases) {
    const mock = respond(t, body);
    await assert.rejects(invoke(), error => error.code === 'invalid_response');
    mock.mock.restore();
  }
});

test('non-JSON error pages retain their HTTP status and do not expose proxy HTML', async t => {
  respond(t, '<html>upstream details</html>', 401);
  await assert.rejects(authApi.me(session.credential), error => error.status === 401 && !error.message.includes('<html>'));
});

test('network failures and the 15-second request timeout have distinct error codes', async t => {
  const failed = t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('offline'); });
  await assert.rejects(authApi.login('student', 'test-password'), error => error.code === 'network_error');
  failed.mock.restore();
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.mock.method(globalThis, 'fetch', (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
  }));
  const pending = assert.rejects(authApi.login('student', 'test-password'), error => error.code === 'request_timeout');
  t.mock.timers.tick(15000);
  await pending;
});

test('a server 401 blocks online access while preserving the signed-in local account', async t => {
  let saved = { active: session, pendingRevocations: [] };
  const closed = [];
  const controller = new SessionController({
    load: async () => saved, save: async journal => { saved = journal; },
    open: async id => ({ database: { closeAsync: async () => closed.push(id) } }),
    me: authApi.me, revoke: authApi.revoke, isUnauthorized: error => error instanceof ApiError && error.status === 401,
  });
  await controller.restore();
  respond(t, { code: 'invalid_credential', message: 'Silakan masuk kembali untuk mengakses layanan online.' }, 401);
  await assert.rejects(controller.reconnect(), error => error.status === 401);
  assert.equal(controller.getSnapshot().phase, 'signedIn');
  assert.equal(controller.getSnapshot().onlineAccess, 'blocked');
  assert.deepEqual(controller.getSnapshot().account, account);
  assert.deepEqual(saved.active, session);
  assert.deepEqual(closed, []);
});

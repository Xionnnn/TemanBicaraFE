const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const { once } = require('node:events');
const { afterEach, beforeEach, test } = require('node:test');
const ts = require('typescript');
const originalLoader = require.extensions['.ts'];
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
const { classesApi } = require('../src/classes/api.ts');
const { ApiError } = require('../src/auth/api.ts');
if (originalLoader) require.extensions['.ts'] = originalLoader;
else delete require.extensions['.ts'];

const originalUrl = process.env.EXPO_PUBLIC_API_URL;
const classroom = { id: 42, className: 'Kelas A', studentCount: 1 };
const student = { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', username: 'Siswa', joinedAt: '2026-11-30T00:00:00Z' };
beforeEach(() => { process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test'; });
afterEach(() => {
  if (originalUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL;
  else process.env.EXPO_PUBLIC_API_URL = originalUrl;
});
function respond(t, body, status = 200) {
  return t.mock.method(globalThis, 'fetch', async () => new Response(status === 204 ? null
    : typeof body === 'string' ? body : JSON.stringify(body), { status }));
}

test('all five class operations use the server methods, routes, body and bearer identity', async t => {
  const requests = [];
  const server = http.createServer(async (req, res) => {
    let text = '';
    for await (const chunk of req) text += chunk;
    requests.push([req.method, req.url, req.headers.authorization, text ? JSON.parse(text) : undefined]);
    const body = req.method === 'DELETE' ? undefined : req.method === 'POST' ? classroom
      : req.url.endsWith('/students') ? [student] : [classroom];
    res.writeHead(req.method === 'DELETE' ? 204 : req.method === 'POST' ? 201 : 200, { 'Content-Type': 'application/json' });
    res.end(body === undefined ? undefined : JSON.stringify(body));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  process.env.EXPO_PUBLIC_API_URL = `http://127.0.0.1:${server.address().port}/`;
  assert.deepEqual(await classesApi.list('teacher-token'), [classroom]);
  assert.deepEqual(await classesApi.create('teacher-token', '  Kelas A  '), classroom);
  assert.deepEqual(await classesApi.students('teacher-token', 42), [student]);
  await classesApi.removeStudent('teacher-token', 42, student.id);
  await classesApi.leave('student-token', 42);
  assert.deepEqual(requests, [
    ['GET', '/me/classes', 'Bearer teacher-token', undefined],
    ['POST', '/classes', 'Bearer teacher-token', { className: 'Kelas A' }],
    ['GET', '/classes/42/students', 'Bearer teacher-token', undefined],
    ['DELETE', `/classes/42/students/${student.id}`, 'Bearer teacher-token', undefined],
    ['DELETE', '/me/classes/42', 'Bearer student-token', undefined],
  ]);
});

test('class summaries reject unsafe IDs, duplicate IDs, invalid counts, names and nonarrays', async t => {
  for (const body of [null, {}, '<html>proxy</html>', [classroom, classroom], [{ ...classroom, id: Number.MAX_SAFE_INTEGER + 1 }],
    [{ ...classroom, id: 0 }], [{ ...classroom, className: '' }], [{ ...classroom, studentCount: -1 }],
    [{ ...classroom, studentCount: '1' }]]) {
    const mock = respond(t, body);
    await assert.rejects(classesApi.list('token'), error => error.code === 'invalid_response');
    mock.mock.restore();
  }
  respond(t, []);
  assert.deepEqual(await classesApi.list('token'), []);
});

test('rosters reject malformed UUIDs, duplicate members and invalid timestamps', async t => {
  for (const body of [[student, student], [{ ...student, id: 'not-a-uuid' }], [{ ...student, username: '' }],
    [{ ...student, joinedAt: 'not-a-date' }], [{ ...student, joinedAt: '2026-11-30T00:00:00' }]]) {
    const mock = respond(t, body);
    await assert.rejects(classesApi.students('token', 42), error => error.code === 'invalid_response');
    mock.mock.restore();
  }
});

test('invalid outgoing route IDs fail before sending a request', async t => {
  const fetch = respond(t, []);
  for (const id of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, NaN]) {
    await assert.rejects(async () => classesApi.students('token', id), error => error.status === 400);
    await assert.rejects(async () => classesApi.leave('token', id), error => error.status === 400);
  }
  await assert.rejects(async () => classesApi.removeStudent('token', 42, '../other'), error => error.status === 400);
  assert.equal(fetch.mock.callCount(), 0);
});

test('400 validation, 401, empty 403, 404 and 409 remain actionable and mutations never auto-retry', async t => {
  for (const [status, body] of [[400, { code: 'invalid_input', errors: { ClassName: ['Nama tidak valid.'] } }],
    [401, { code: 'invalid_credential' }], [403, ''], [404, { code: 'class_not_found' }],
    [409, { code: 'class_name_exists', message: 'Nama kelas sudah digunakan.' }]]) {
    const fetch = respond(t, body, status);
    await assert.rejects(classesApi.create('token', 'Kelas A'), error => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, status);
      if (status === 400) assert.match(error.message, /Nama tidak valid/);
      if (status === 403) assert.match(error.message, /tidak memiliki akses/);
      return true;
    });
    assert.equal(fetch.mock.callCount(), 1);
    fetch.mock.restore();
  }
});

test('204 is valid for membership deletion but cannot replace a class or roster response', async t => {
  respond(t, null, 204);
  await classesApi.removeStudent('token', 42, student.id);
  await classesApi.leave('token', 42);
  await assert.rejects(classesApi.create('token', 'A'), error => error.code === 'invalid_response');
  await assert.rejects(classesApi.students('token', 42), error => error.code === 'invalid_response');
});

test('canceled reads abort fetch; already canceled requests never send credentials', async t => {
  let started;
  const ready = new Promise(resolve => { started = resolve; });
  const fetch = t.mock.method(globalThis, 'fetch', (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
    started();
  }));
  const abort = new AbortController();
  const pending = assert.rejects(classesApi.list('token', abort.signal), error => error.code === 'request_cancelled');
  await ready;
  abort.abort();
  await pending;
  await assert.rejects(classesApi.list('token', abort.signal), error => error.code === 'request_cancelled');
  assert.equal(fetch.mock.callCount(), 1);
});

test('class mutations have the shared 15-second timeout and do not resend on network failure', async t => {
  const offline = t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('offline'); });
  await assert.rejects(classesApi.create('token', 'A'), error => error.code === 'network_error');
  assert.equal(offline.mock.callCount(), 1);
  offline.mock.restore();
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const fetch = t.mock.method(globalThis, 'fetch', (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
  }));
  const pending = assert.rejects(classesApi.create('token', 'A'), error => error.code === 'request_timeout');
  t.mock.timers.tick(15000);
  await pending;
  assert.equal(fetch.mock.callCount(), 1);
});

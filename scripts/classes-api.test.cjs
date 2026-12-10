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
const { classCodeDeadline, remainingCodeSeconds, formatCodeTime } = require('../src/classes/codeTiming.ts');
const { ApiError } = require('../src/auth/api.ts');
if (originalLoader) require.extensions['.ts'] = originalLoader;
else delete require.extensions['.ts'];

const originalUrl = process.env.EXPO_PUBLIC_API_URL;
const classroom = { id: 42, className: 'Kelas A', studentCount: 1, createdAt: '2025-12-31T23:59:59Z' };
const student = { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', username: 'Siswa', joinedAt: '2026-11-30T00:00:00Z' };
const joinCode = { classId: 42, code: 'ABCD2345', serverTime: '2026-12-01T03:00:00+00:00', expiresAt: '2026-12-01T03:10:00+00:00' };
const activityStudent = { ...student, messageCount: 2, totalWords: 3, ignoredMessageCount: 1,
  words: [{ word: 'Mau', frequency: 2 }, { word: 'Air', frequency: 1 }] };
const activity = { classId: 42, className: 'Kelas A', metric: 'message_completed_card_occurrences',
  scope: 'current_membership', asOf: '2026-12-01T03:00:00+00:00', students: [activityStudent] };
beforeEach(() => { process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test'; });
afterEach(() => {
  if (originalUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL;
  else process.env.EXPO_PUBLIC_API_URL = originalUrl;
});
function respond(t, body, status = 200) {
  return t.mock.method(globalThis, 'fetch', async () => new Response(status === 204 ? null
    : typeof body === 'string' ? body : JSON.stringify(body), { status }));
}

test('all nine class operations use the server methods, routes, body and bearer identity', async t => {
  const requests = [];
  const server = http.createServer(async (req, res) => {
    let text = '';
    for await (const chunk of req) text += chunk;
    requests.push([req.method, req.url, req.headers.authorization, text ? JSON.parse(text) : undefined]);
    const body = req.method === 'DELETE' ? undefined : req.url.endsWith('/activity-summary') ? activity
      : req.url.endsWith('/join-code') ? joinCode : req.method === 'POST' ? classroom
      : req.url.endsWith('/students') ? [student] : [classroom];
    res.writeHead(req.method === 'DELETE' ? 204 : req.url === '/classes' && req.method === 'POST' ? 201 : 200, { 'Content-Type': 'application/json' });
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
  await classesApi.deleteClass('teacher-token', 42);
  assert.deepEqual(await classesApi.joinCode('teacher-token', 42), joinCode);
  assert.deepEqual(await classesApi.joinCode('teacher-token', 42, true), joinCode);
  assert.deepEqual(await classesApi.join('student-token', '  abcd2345  '), classroom);
  assert.deepEqual(await classesApi.activitySummary('teacher-token', 42), activity);
  assert.deepEqual(requests, [
    ['GET', '/me/classes', 'Bearer teacher-token', undefined],
    ['POST', '/classes', 'Bearer teacher-token', { className: 'Kelas A' }],
    ['GET', '/classes/42/students', 'Bearer teacher-token', undefined],
    ['DELETE', `/classes/42/students/${student.id}`, 'Bearer teacher-token', undefined],
    ['DELETE', '/me/classes/42', 'Bearer student-token', undefined],
    ['DELETE', '/classes/42', 'Bearer teacher-token', undefined],
    ['POST', '/classes/42/join-code', 'Bearer teacher-token', { regenerate: false }],
    ['POST', '/classes/42/join-code', 'Bearer teacher-token', { regenerate: true }],
    ['POST', '/me/classes/join', 'Bearer student-token', { code: 'ABCD2345' }],
    ['GET', '/classes/42/activity-summary', 'Bearer teacher-token', undefined],
  ]);
});

test('class summaries reject unsafe IDs, duplicate IDs, invalid counts, names, timestamps and nonarrays', async t => {
  for (const body of [null, {}, '<html>proxy</html>', [classroom, classroom], [{ ...classroom, id: Number.MAX_SAFE_INTEGER + 1 }],
    [{ ...classroom, id: 0 }], [{ ...classroom, className: '' }], [{ ...classroom, studentCount: -1 }],
    [{ ...classroom, studentCount: '1' }], [{ ...classroom, createdAt: undefined }],
    [{ ...classroom, createdAt: null }], [{ ...classroom, createdAt: 'not-a-date' }],
    [{ ...classroom, createdAt: '2025-12-31T23:59:59' }]]) {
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
    await assert.rejects(async () => classesApi.deleteClass('token', id), error => error.status === 400);
    await assert.rejects(async () => classesApi.joinCode('token', id), error => error.status === 400);
    await assert.rejects(async () => classesApi.activitySummary('token', id), error => error.status === 400);
  }
  await assert.rejects(async () => classesApi.removeStudent('token', 42, '../other'), error => error.status === 400);
  assert.equal(fetch.mock.callCount(), 0);
});

test('reports reject the wrong class, unsupported metric/scope, invalid times and duplicate students', async t => {
  for (const value of [null, {}, { ...activity, classId: 43 }, { ...activity, metric: 'asset_selected' },
    { ...activity, scope: 'unknown' }, { ...activity, asOf: 'not-a-date' }, { ...activity, students: null },
    { ...activity, students: [activityStudent, activityStudent] }]) {
    const mock = respond(t, value);
    await assert.rejects(classesApi.activitySummary('token', 42), error => error.code === 'invalid_response');
    mock.mock.restore();
  }
});

test('report counts must match the complete sorted word-frequency list', async t => {
  for (const changed of [{ id: 'not-a-uuid' }, { username: '' }, { joinedAt: '2026-11-30T00:00:00' },
    { messageCount: -1 }, { totalWords: 4 }, { totalWords: Number.MAX_SAFE_INTEGER + 1 }, { ignoredMessageCount: null },
    { messageCount: 4 }, { messageCount: 0 }, { words: [{ word: 'Mau', frequency: -3 }] },
    { words: [{ word: 'Mau', frequency: 3 }, { word: 'Mau', frequency: 1 }], totalWords: 4 },
    { words: [{ word: 'Air', frequency: 1 }, { word: 'Mau', frequency: 2 }] },
    { words: [{ word: 'Mau', frequency: 1 }, { word: 'Air', frequency: 1 }], totalWords: 2 },
    { words: [{ word: '', frequency: 3 }] }]) {
    const mock = respond(t, { ...activity, students: [{ ...activityStudent, ...changed }] });
    await assert.rejects(classesApi.activitySummary('token', 42), error => error.code === 'invalid_response');
    mock.mock.restore();
  }
});

test('empty reports and real zero-activity students remain valid without invented words', async t => {
  const empty = respond(t, { ...activity, students: [] });
  assert.deepEqual((await classesApi.activitySummary('token', 42)).students, []);
  empty.mock.restore();
  respond(t, { ...activity, students: [{ ...activityStudent, messageCount: 0, totalWords: 0, words: [] }] });
  const result = await classesApi.activitySummary('token', 42);
  assert.equal(result.students[0].ignoredMessageCount, 1);
  assert.deepEqual(result.students[0].words, []);
});

test('report errors retain access and pending statuses instead of becoming empty statistics', async t => {
  for (const [status, body] of [[401, { code: 'invalid_credential' }], [403, ''],
    [404, { code: 'class_not_found' }], [409, { code: 'class_teacher_conflict' }],
    [501, { code: 'contract_pending' }], [503, { code: 'service_unavailable' }]]) {
    const fetch = respond(t, body, status);
    await assert.rejects(classesApi.activitySummary('token', 42), error => error.status === status);
    assert.equal(fetch.mock.callCount(), 1);
    fetch.mock.restore();
  }
});

test('report cancellation, missing bodies and timeouts never return stale or fabricated results', async t => {
  const empty = respond(t, null, 204);
  await assert.rejects(classesApi.activitySummary('token', 42), error => error.code === 'invalid_response');
  empty.mock.restore();
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const fetch = t.mock.method(globalThis, 'fetch', (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
  }));
  const abort = new AbortController();
  const canceled = assert.rejects(classesApi.activitySummary('token', 42, abort.signal), error => error.code === 'request_cancelled');
  abort.abort();
  await canceled;
  const timeout = assert.rejects(classesApi.activitySummary('token', 42), error => error.code === 'request_timeout');
  t.mock.timers.tick(15000);
  await timeout;
  assert.equal(fetch.mock.callCount(), 2);
});

test('join-code responses reject another class, demo codes, malformed UTC times and invalid lifetimes', async t => {
  for (const body of [null, {}, { ...joinCode, classId: 43 }, { ...joinCode, classId: '42' },
    { ...joinCode, code: 'CONTOH' }, { ...joinCode, code: 'abcd2345' }, { ...joinCode, code: 'ABCD0123' },
    { ...joinCode, expiresAt: '2026-12-01T03:10:00' }, { ...joinCode, serverTime: 'not-a-date' },
    { ...joinCode, expiresAt: joinCode.serverTime }, { ...joinCode, expiresAt: '2026-12-01T03:11:00Z' }]) {
    const mock = respond(t, body);
    await assert.rejects(classesApi.joinCode('token', 42), error => error.code === 'invalid_response');
    mock.mock.restore();
  }
  respond(t, { ...joinCode, serverTime: '2026-12-01T03:09:00.1234567Z' });
  assert.equal((await classesApi.joinCode('token', 42)).code, joinCode.code);
});

test('invalid join input never sends a credential or mutates membership', async t => {
  const fetch = respond(t, classroom);
  for (const code of ['', '   ', 'CONTOH', 'ABCD0123', 'ABCD-2345', 'ABCD23456', 'A'.repeat(65)])
    await assert.rejects(async () => classesApi.join('token', code), error => error.code === 'invalid_input');
  assert.equal(fetch.mock.callCount(), 0);
});

test('joining rejects malformed summaries and 204 without claiming success', async t => {
  for (const [status, body] of [[204, null], [200, {}], [200, { ...classroom, id: 0 }],
    [200, { ...classroom, studentCount: -1 }], [200, '<html>proxy</html>']]) {
    const fetch = respond(t, body, status);
    await assert.rejects(classesApi.join('token', joinCode.code), error => error.code === 'invalid_response');
    assert.equal(fetch.mock.callCount(), 1);
    fetch.mock.restore();
  }
});

test('code and join errors preserve invalid-code, ownership and rate-limit contracts without retries', async t => {
  for (const [status, code] of [[400, 'invalid_class_code'], [401, 'invalid_credential'],
    [403, 'forbidden'], [404, 'class_not_found'], [409, 'class_teacher_conflict'], [501, 'contract_pending']]) {
    const fetch = respond(t, { code, message: 'Server message' }, status);
    for (const request of [() => classesApi.joinCode('token', 42, true), () => classesApi.join('token', joinCode.code)])
      await assert.rejects(request(), error => error.status === status && error.code === code);
    assert.equal(fetch.mock.callCount(), 2);
    fetch.mock.restore();
  }
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ code: 'rate_limited' }),
    { status: 429, headers: { 'Retry-After': '60' } }));
  await assert.rejects(classesApi.join('token', joinCode.code), error => error.status === 429 && error.resendAfter === 60);
  assert.equal(fetch.mock.callCount(), 1);
});

test('code regeneration and join cancellation/timeout never resend a mutation', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const fetch = t.mock.method(globalThis, 'fetch', (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
  }));
  for (const request of [(signal) => classesApi.joinCode('token', 42, true, signal),
    (signal) => classesApi.join('token', joinCode.code, signal)]) {
    const abort = new AbortController();
    const canceled = assert.rejects(request(abort.signal), error => error.code === 'request_cancelled');
    abort.abort();
    await canceled;
    const timed = assert.rejects(request(), error => error.code === 'request_timeout');
    t.mock.timers.tick(15000);
    await timed;
  }
  assert.equal(fetch.mock.callCount(), 4);
});

test('server-relative countdown subtracts latency, uses elapsed time and stops at expiry', () => {
  const deadline = classCodeDeadline(joinCode, 500, 2500);
  assert.equal(deadline, 600500);
  assert.equal(remainingCodeSeconds(deadline, 2500), 598);
  assert.equal(remainingCodeSeconds(deadline, 590500), 10);
  assert.equal(remainingCodeSeconds(deadline, deadline), 0);
  assert.equal(remainingCodeSeconds(deadline, deadline + 300000), 0);
  assert.equal(classCodeDeadline(joinCode, 0, 700000), 700000);
  assert.equal(formatCodeTime(600), '10:00');
  assert.equal(formatCodeTime(1), '00:01');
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
  await classesApi.deleteClass('token', 42);
  await assert.rejects(classesApi.create('token', 'A'), error => error.code === 'invalid_response');
  await assert.rejects(classesApi.students('token', 42), error => error.code === 'invalid_response');
});

test('class deletion preserves 404, ownership conflicts and permission errors without retrying', async t => {
  for (const [status, body] of [[401, { code: 'invalid_credential' }], [403, ''],
    [404, { code: 'class_not_found', message: 'Kelas tidak ditemukan atau tidak dapat diakses.' }],
    [409, { code: 'class_teacher_conflict', message: 'Data guru kelas tidak sesuai.' }]]) {
    const fetch = respond(t, body, status);
    await assert.rejects(classesApi.deleteClass('token', 42), error => {
      assert.equal(error.status, status);
      if (body.code) assert.equal(error.code, body.code);
      return true;
    });
    assert.equal(fetch.mock.callCount(), 1);
    fetch.mock.restore();
  }
});

test('class deletion never treats a pending or malformed success response as deletion', async t => {
  for (const [status, body] of [[200, {}], [202, {}], [200, ''], [200, '<html>proxy</html>']]) {
    const fetch = respond(t, body, status);
    await assert.rejects(classesApi.deleteClass('token', 42), error => error.code === 'invalid_response');
    assert.equal(fetch.mock.callCount(), 1);
    fetch.mock.restore();
  }
});

test('class deletion cancellation and timeout do not resend the mutation', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const fetch = t.mock.method(globalThis, 'fetch', (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
  }));
  const abort = new AbortController();
  const canceled = assert.rejects(classesApi.deleteClass('token', 42, abort.signal), error => error.code === 'request_cancelled');
  abort.abort();
  await canceled;
  const timed = assert.rejects(classesApi.deleteClass('token', 42), error => error.code === 'request_timeout');
  t.mock.timers.tick(15000);
  await timed;
  assert.equal(fetch.mock.callCount(), 2);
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

const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const { DatabaseSync } = require('node:sqlite');
const { randomUUID } = require('node:crypto');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
const { INITIAL_SCHEMA } = require('../src/database/schema.ts');
const { ActivityRecorder } = require('../src/activity/ActivityRecorder.ts');
const { beginActivitySession, endAccountActivity, endActivitySession, recordActivity } = require('../src/activity/activityStore.ts');
const { readHistory } = require('../src/activity/historyStore.ts');
const { withDatabase } = require('../src/database/workQueue.ts');
const { SessionController, AccountChangedError } = require('../src/auth/session.ts');
const { PlaybackController } = require('../src/speech/PlaybackController.ts');

const first = '2026-12-02T10:00:00.000Z';
const second = '2026-12-02T10:01:00.000Z';
const third = '2026-12-02T10:02:00.000Z';
const a = { assetId: randomUUID(), label: 'Saya', image: { path: `custom-images/${randomUUID()}.jpg`, sourceType: 'custom' } };
const b = { assetId: randomUUID(), label: 'Minum' };
function fixture(t) {
  const sql = new DatabaseSync(':memory:');
  sql.exec('PRAGMA foreign_keys=ON'); sql.exec(INITIAL_SCHEMA);
  t.after(() => sql.close());
  const db = {
    getFirstAsync: async (query, ...args) => sql.prepare(query).get(...args) ?? null,
    getAllAsync: async (query, ...args) => sql.prepare(query).all(...args),
    runAsync: async (query, ...args) => sql.prepare(query).run(...args),
    async withTransactionAsync(work) {
      sql.exec('BEGIN');
      try { await work(); sql.exec('COMMIT'); } catch (error) { sql.exec('ROLLBACK'); throw error; }
    },
  };
  const session = { id: randomUUID(), userId: randomUUID(), startedAt: first };
  let at = first;
  const failures = [];
  const run = work => withDatabase(db, () => work(db));
  const recorder = (overrides = {}) => new ActivityRecorder({ session, role: 'Student', uuid: randomUUID,
    now: () => at, run, onFailure: failure => failures.push(failure), ...overrides });
  const events = type => sql.prepare('SELECT * FROM event_logs WHERE event_type = ? ORDER BY rowid').all(type);
  return { db, sql, session, recorder, failures, run, events, time: value => { at = value; } };
}

test('student selections and completed messages persist ordered label/image snapshots for local history', async t => {
  const f = fixture(t); const recorder = f.recorder();
  await recorder.start();
  await recorder.select(a); await recorder.select(b); await recorder.select(a);
  f.time(second); await recorder.complete([a, b, a]);
  assert.equal(f.events('asset_selected').length, 3);
  assert.deepEqual(JSON.parse(f.events('asset_selected')[0].payload), { version: 1, ...a });
  const event = f.events('message_completed')[0];
  assert.equal(event.created_at, second); assert.equal(event.updated_at, second); assert.equal(event.received_at, null);
  const history = await readHistory(f.db, f.session.userId, second);
  assert.deepEqual(history.entries[0].items.map(item => item.label), ['Saya', 'Minum', 'Saya']);
  assert.deepEqual(history.entries[0].items[0].image, a.image);
  assert.equal((await readHistory(f.db, randomUUID(), second)).entries.length, 0);
});

test('empty requests, unchanged replay and editing A to B and back without completing B create no duplicate', async t => {
  const f = fixture(t); const r = f.recorder();
  assert.equal(r.complete([]), null);
  await r.complete([a]); await r.select(b); await r.complete([a]);
  assert.equal(f.events('message_completed').length, 1);
  await r.complete([b]); await r.complete([a]);
  assert.equal(f.events('message_completed').length, 3);
  await r.complete([{ ...a, label: 'Aku' }]);
  await r.complete([b, a]); await r.complete([a, b]);
  assert.equal(f.events('message_completed').length, 6);
});

test('clearing the strip resets repetition without removing earlier selections or messages', async t => {
  const f = fixture(t); const r = f.recorder();
  await r.select(a); await r.complete([a]); await r.clear(); await r.select(a); await r.complete([a]);
  assert.equal(f.events('message_completed').length, 2);
  assert.equal(f.events('asset_selected').length, 2);
});

test('accepted completions queue while storage is busy and retain their input snapshots', async t => {
  const f = fixture(t); const r = f.recorder();
  const item = structuredClone(a);
  const pending = r.complete([item]);
  const next = r.complete([b]);
  assert.ok(next);
  item.label = 'Changed later'; item.image.path = 'changed.jpg';
  await Promise.all([pending, next]);
  assert.deepEqual(JSON.parse(f.events('message_completed')[0].payload).items[0], a);
  assert.deepEqual(JSON.parse(f.events('message_completed')[1].payload).items[0], b);
});

test('audio starts and replays while activity writes are pending; accepted snapshots persist in order', async t => {
  const f = fixture(t); let release;
  const blocked = new Promise(resolve => { release = resolve; });
  const recorder = f.recorder({ run: work => f.run(async db => { await blocked; return work(db); }) });
  const calls = [], writes = [];
  const voice = { identifier: 'id-device', language: 'id-ID', name: 'Indonesia' };
  const engine = { maxLength: 4000, voices: async () => [voice], stop: async () => {},
    speak: (text, id, callbacks) => calls.push({ text, callbacks }) };
  const playback = new PlaybackController({ engine, eligible: () => true,
    readVoice: async () => voice.identifier, saveVoice: async () => {} });
  t.after(() => { release(); playback.setActive(false); });
  playback.setActive(true); await new Promise(resolve => setImmediate(resolve));
  assert.equal(playback.play(a.label, () => writes.push(recorder.complete([a]))), true);
  assert.equal(playback.play('duplicate'), false);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.length, 1); assert.equal(f.events('message_completed').length, 0);
  calls[0].callbacks.onDone();
  assert.equal(playback.play(b.label, () => writes.push(recorder.complete([b]))), true);
  await new Promise(resolve => setImmediate(resolve)); assert.equal(calls.length, 2);
  release(); await Promise.all(writes);
  assert.deepEqual(f.events('message_completed').map(row => JSON.parse(row.payload).items[0].label), [a.label, b.label]);
});

test('event/signature/session changes roll back together; a failed write may be retried', async t => {
  const f = fixture(t); const r = f.recorder(); await r.start();
  f.sql.exec("CREATE TRIGGER fail_signature BEFORE INSERT ON app_metadata BEGIN SELECT RAISE(ABORT, 'signature failure'); END");
  f.time(second); assert.equal(await r.complete([a]), false);
  assert.equal(f.events('message_completed').length, 0);
  assert.equal(f.sql.prepare('SELECT updated_at FROM sessions').get().updated_at, first);
  assert.equal(f.failures.length, 1);
  f.sql.exec('DROP TRIGGER fail_signature');
  assert.equal(await r.complete([a]), true);
  assert.equal(f.events('message_completed').length, 1);
});

test('a clear boundary survives its failed write and allows the reconstructed sentence to be recorded', async t => {
  const f = fixture(t); const r = f.recorder(); await r.complete([a]);
  f.sql.exec("CREATE TRIGGER fail_clear BEFORE DELETE ON app_metadata BEGIN SELECT RAISE(ABORT, 'clear failure'); END");
  assert.equal(await r.clear(), false);
  f.sql.exec('DROP TRIGGER fail_clear');
  await r.complete([a]);
  assert.equal(f.events('message_completed').length, 2);
});

test('a session remains open without an exit; normal exit closes it and a new entry starts a fresh signature', async t => {
  const f = fixture(t); const r = f.recorder(); await r.start(); await r.complete([a]);
  assert.equal(f.sql.prepare('SELECT ended_at FROM sessions').get().ended_at, null);
  f.time(second); await r.close();
  assert.equal(f.sql.prepare('SELECT ended_at FROM sessions').get().ended_at, second);
  assert.equal(await r.select(b), false); assert.equal(r.complete([b]), null);
  const next = f.recorder({ session: { ...f.session, id: randomUUID(), startedAt: third } });
  f.time(third); await next.start(); await next.complete([a]);
  assert.equal(f.events('message_completed').length, 2);
  assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM sessions').get().n, 2);
});

test('crash recovery closes only this account abandoned sessions at their last stored activity', async t => {
  const f = fixture(t); const old = f.recorder(); await old.start(); f.time(second); await old.select(a);
  const other = { id: randomUUID(), userId: randomUUID(), startedAt: first };
  await beginActivitySession(f.db, other);
  const next = f.recorder({ session: { ...f.session, id: randomUUID(), startedAt: third } });
  await next.start();
  assert.equal(f.sql.prepare('SELECT ended_at FROM sessions WHERE id = ?').get(f.session.id).ended_at, second);
  assert.equal(f.sql.prepare('SELECT ended_at FROM sessions WHERE id = ?').get(other.id).ended_at, null);
  assert.equal(await old.select(a), false);
});

test('teacher preview never opens sessions or records selections, completions or clears', async t => {
  const f = fixture(t); let calls = 0;
  const r = f.recorder({ role: 'Teacher', run: async () => { calls++; } });
  await r.start(); await r.select(a); assert.equal(r.complete([a]), null); await r.clear(); await r.close();
  assert.equal(calls, 0); assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM sessions').get().n, 0);
});

test('a failed exit write leaves recoverable history and the next entry closes at the last stored activity', async t => {
  const f = fixture(t); const r = f.recorder(); await r.start(); f.time(second); await r.complete([a]);
  f.sql.exec("CREATE TRIGGER fail_exit BEFORE UPDATE OF ended_at ON sessions BEGIN SELECT RAISE(ABORT, 'exit failure'); END");
  f.time(third); assert.equal(await r.close(), false);
  assert.equal(f.sql.prepare('SELECT ended_at FROM sessions').get().ended_at, null);
  f.sql.exec('DROP TRIGGER fail_exit');
  const next = f.recorder({ session: { ...f.session, id: randomUUID(), startedAt: third } });
  await next.start();
  assert.equal(f.sql.prepare('SELECT ended_at FROM sessions WHERE id = ?').get(f.session.id).ended_at, second);
  assert.equal((await readHistory(f.db, f.session.userId, third)).entries.length, 1);
});

test('stable event IDs are idempotent and conflicting payloads or wrong session ownership are rejected', async t => {
  const f = fixture(t); const event = { id: randomUUID(), at: first, type: 'message_completed', items: [a], resetId: randomUUID() };
  assert.equal(await recordActivity(f.db, f.session, event), true);
  assert.equal(await recordActivity(f.db, f.session, event), false);
  await assert.rejects(recordActivity(f.db, f.session, { ...event, items: [b] }), /conflict/);
  await assert.rejects(beginActivitySession(f.db, { ...f.session, userId: randomUUID() }), /no longer active/);
  await endActivitySession(f.db, { ...f.session, userId: randomUUID() }, second);
  assert.equal(f.sql.prepare('SELECT ended_at FROM sessions').get().ended_at, null);
});

test('unsupported legacy storage is left untouched when activity metadata is unavailable', async t => {
  const f = fixture(t); f.sql.exec('DROP TABLE app_metadata');
  const r = f.recorder(); assert.equal(await r.start(), false); assert.equal(await r.select(a), false);
  assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM sessions').get().n, 0);
  assert.equal(f.events('asset_selected').length, 0);
});

test('logout waits for accepted activity and closes its session before storage; late work cannot reach another account', async t => {
  const f = fixture(t); const account = { id: f.session.userId, username: 'Student', role: 'Student' };
  let closed = false;
  const controller = new SessionController({
    load: async () => ({ active: { account, credential: 'test' }, pendingRevocations: [] }), save: async () => {},
    open: async () => ({ database: { ...f.db, closeAsync: async () => { closed = true; } }, userId: account.id }),
    beforeClose: storage => withDatabase(storage.database, () => endAccountActivity(storage.database, storage.userId, third)),
    revoke: async () => {}, me: async () => account, isUnauthorized: () => false,
  });
  await controller.restore();
  const r = f.recorder({ run: work => controller.withAccount(account.id, storage => withDatabase(storage.database, () => work(storage.database))) });
  await r.start(); f.time(second); const completing = r.complete([a]); const logout = controller.logout();
  await completing; await logout;
  assert.ok(closed); assert.equal(f.events('message_completed').length, 1);
  assert.equal(f.sql.prepare('SELECT ended_at FROM sessions').get().ended_at, third);
  assert.equal(await r.select(b), false);
  assert.ok(f.failures.at(-1) instanceof AccountChangedError);
});

const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
const { SpeechController } = require('../src/speech/SpeechController.ts');
const { ActivityRecorder } = require('../src/activity/ActivityRecorder.ts');
const { DatabaseSync } = require('node:sqlite');
const { randomUUID } = require('node:crypto');
const { INITIAL_SCHEMA } = require('../src/database/schema.ts');
const { withDatabase } = require('../src/database/workQueue.ts');
const { readHistory } = require('../src/activity/historyStore.ts');

const items = () => [{ assetId: randomUUID(), label: 'Saya' }, { assetId: randomUUID(), label: 'mau minum' }];
const settle = () => new Promise(resolve => setImmediate(resolve));
function fixture() {
  const calls = []; const stops = [];
  const runtime = {
    speak(id, text, phase) {
      return new Promise((resolve, reject) => calls.push({ id, text, phase, resolve, reject }));
    },
    stop(id) { stops.push(id); },
  };
  const speech = new SpeechController(runtime, randomUUID);
  speech.setEnabled(true);
  return { speech, calls, stops };
}

test('empty, blank and inactive requests neither speak nor record activity', () => {
  const f = fixture(); let logged = 0; const log = () => { logged++; };
  assert.equal(f.speech.speak([], log), false);
  assert.equal(f.speech.speak([{ assetId: 'a', label: ' ' }], log), false);
  f.speech.setEnabled(false);
  assert.equal(f.speech.speak(items(), log), false);
  assert.equal(f.calls.length, 0); assert.equal(logged, 0);
});

test('accepted request freezes ordered labels, IDs, duplicate cards and image references', () => {
  const f = fixture(); const source = items();
  source[0].image = { path: 'custom-images/a.jpg', sourceType: 'custom' };
  source.push(source[0]); let logged;
  assert.equal(f.speech.speak(source, snapshot => { logged = snapshot; }), true);
  source[0].label = 'Changed'; source[0].image.path = 'changed.jpg'; source.reverse();
  assert.equal(f.calls[0].text, 'Saya mau minum Saya');
  assert.deepEqual(logged.map(item => item.label), ['Saya', 'mau minum', 'Saya']);
  assert.equal(logged[0].assetId, logged[2].assetId);
  assert.equal(logged[0].image.path, 'custom-images/a.jpg');
});

test('repeated taps are ignored throughout preparation, synthesis and playback', async () => {
  const f = fixture(); let logged = 0; const log = () => { logged++; };
  f.speech.speak(items(), log);
  assert.equal(f.speech.getSnapshot().phase, 'preparing');
  for (const phase of ['preparing', 'synthesizing', 'playing']) {
    if (phase !== 'preparing') f.calls[0].phase(phase);
    assert.equal(f.speech.speak(items(), log), false);
  }
  assert.equal(f.calls.length, 1); assert.equal(logged, 1);
  f.calls[0].resolve(); await settle();
  assert.equal(f.speech.getSnapshot().phase, 'idle');
  assert.equal(f.speech.speak(items(), log), true);
});

test('synchronous and asynchronous logging failures do not prevent speech', async () => {
  for (const log of [() => { throw Error('disk'); }, () => Promise.reject(Error('disk'))]) {
    const f = fixture(); f.speech.speak(items(), log);
    assert.equal(f.calls.length, 1);
    f.calls[0].phase('playing'); f.calls[0].resolve(); await settle();
    assert.equal(f.speech.getSnapshot().phase, 'idle');
  }
});

test('speech does not wait for pending activity persistence', () => {
  const f = fixture();
  f.speech.speak(items(), () => new Promise(() => {}));
  assert.equal(f.calls.length, 1);
});

for (const phase of ['preparing', 'synthesizing', 'playing']) {
  test(`clear cancels ${phase}; late status, failure and completion cannot affect next playback`, async () => {
    const f = fixture();
    f.speech.speak(items(), () => {});
    const first = f.calls[0];
    if (phase !== 'preparing') first.phase(phase);
    f.speech.stop();
    assert.deepEqual(f.stops, [first.id]);
    assert.equal(f.speech.getSnapshot().phase, 'idle');
    f.speech.speak([{ assetId: 'b', label: 'Baru' }], () => {});
    first.phase('playing'); first.reject(Error('Old error')); await settle();
    assert.deepEqual(f.speech.getSnapshot(), { phase: 'preparing', text: 'Baru', error: '' });
    f.calls[1].resolve(); await settle();
    assert.equal(f.speech.getSnapshot().phase, 'idle');
  });
}

test('background, blur or account invalidation cancels; reactivation never resumes old speech', async () => {
  const f = fixture(); f.speech.speak(items(), () => {});
  f.speech.setEnabled(false);
  assert.equal(f.stops.length, 1);
  assert.equal(f.speech.speak(items(), () => {}), false);
  f.speech.setEnabled(true);
  f.calls[0].phase('playing'); f.calls[0].resolve(); await settle();
  assert.equal(f.calls.length, 1); assert.equal(f.speech.getSnapshot().phase, 'idle');
  assert.equal(f.speech.speak(items(), () => {}), true);
});

test('native failure exposes a retryable error without another automatic utterance', async () => {
  const f = fixture(); f.speech.speak(items(), () => {});
  f.calls[0].reject(Error('Voice unavailable')); await settle();
  assert.equal(f.speech.getSnapshot().phase, 'error');
  assert.equal(f.speech.getSnapshot().error, 'Voice unavailable');
  assert.equal(f.calls.length, 1);
  assert.equal(f.speech.speak(items(), () => {}), true);
});

test('a destroyed native bridge cannot prevent clearing state or leaving the catalog', () => {
  const speech = new SpeechController({ speak: () => new Promise(() => {}), stop: () => { throw Error('Bridge destroyed'); } }, randomUUID);
  speech.setEnabled(true); speech.speak(items(), () => {});
  assert.doesNotThrow(() => speech.setEnabled(false));
  assert.deepEqual(speech.getSnapshot(), { phase: 'idle', text: '', error: '' });
  assert.equal(speech.speak(items(), () => {}), false);
});

function activityFixture(t, role = 'Student', beforeWrite = async () => {}) {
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
  const session = { id: randomUUID(), userId: randomUUID(), startedAt: new Date().toISOString() };
  const recorder = new ActivityRecorder({ role, session, uuid: randomUUID, now: () => new Date().toISOString(),
    run: work => withDatabase(db, async () => { await beforeWrite(); return work(db); }), onFailure: error => { throw error; } });
  return { ...fixture(), sql, db, recorder, session,
    count: () => sql.prepare("SELECT count(*) AS n FROM event_logs WHERE event_type='message_completed'").get().n };
}

test('real activity store: unchanged replay speaks twice but records once; clear allows another event', async t => {
  const f = activityFixture(t); await f.recorder.start(); const sentence = items();
  const play = async () => {
    f.speech.speak(sentence, snapshot => f.recorder.recordAcceptedMessage(snapshot));
    await settle(); f.calls.at(-1).resolve(); await settle();
  };
  await play(); await play();
  assert.equal(f.calls.length, 2); assert.equal(f.count(), 1);
  f.speech.stop(); await f.recorder.clear();
  await play();
  assert.equal(f.count(), 2);
  const history = await readHistory(f.db, f.session.userId, new Date().toISOString());
  assert.deepEqual(history.entries[0].items.map(item => item.label), ['Saya', 'mau minum']);
  await f.recorder.close();
});

test('real activity store: accepted but failed audio still means an output request', async t => {
  const f = activityFixture(t); await f.recorder.start();
  f.speech.speak(items(), snapshot => f.recorder.recordAcceptedMessage(snapshot));
  f.calls[0].reject(Error('Audio device failed')); await settle();
  assert.equal(f.count(), 1); assert.equal(f.speech.getSnapshot().phase, 'error');
  await f.recorder.close();
});

test('teacher preview speaks without creating student events or sessions', async t => {
  const f = activityFixture(t, 'Teacher'); await f.recorder.start();
  f.speech.speak(items(), snapshot => f.recorder.recordAcceptedMessage(snapshot));
  f.calls[0].resolve(); await settle();
  assert.equal(f.calls.length, 1); assert.equal(f.count(), 0);
  assert.equal(f.sql.prepare('SELECT count(*) AS n FROM sessions').get().n, 0);
  await f.recorder.close();
});

test('slow persistence cannot drop a later accepted sentence after the previous audio ends', async t => {
  let held = false; let release;
  const gate = new Promise(resolve => { release = resolve; });
  const f = activityFixture(t, 'Student', () => held ? gate : Promise.resolve());
  await f.recorder.start(); held = true;
  const first = items(); const second = items(); second[0].label = 'Kamu';
  const writes = [];
  const accepted = snapshot => { writes.push(f.recorder.recordAcceptedMessage(snapshot)); };
  f.speech.speak(first, accepted);
  f.calls[0].resolve(); await settle();
  assert.equal(f.speech.speak(second, accepted), true);
  assert.equal(f.calls.length, 2); assert.equal(f.count(), 0);
  release(); await Promise.all(writes);
  assert.equal(f.count(), 2);
  const events = f.sql.prepare("SELECT payload FROM event_logs WHERE event_type='message_completed' ORDER BY rowid").all();
  assert.deepEqual(events.map(event => JSON.parse(event.payload).items[0].label), ['Saya', 'Kamu']);
  f.calls[1].resolve(); await settle(); await f.recorder.close();
});

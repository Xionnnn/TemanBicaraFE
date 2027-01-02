const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const { DatabaseSync } = require('node:sqlite');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
const { PlaybackController } = require('../src/speech/PlaybackController.ts');
const { createExpoSpeechEngine, isIndonesian } = require('../src/speech/expoSpeechEngine.ts');
const { readVoicePreference, saveVoicePreference } = require('../src/speech/voicePreference.ts');
const { INITIAL_SCHEMA } = require('../src/database/schema.ts');
const { SessionController } = require('../src/auth/session.ts');
const { withDatabase } = require('../src/database/workQueue.ts');

const voice = { identifier: 'device-voice', name: 'Indonesia', language: 'id-ID' };
const english = { identifier: 'english', name: 'English', language: 'en-US' };
const tick = () => new Promise(resolve => setImmediate(resolve));
function deferred() { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; }
async function fixture(t, overrides = {}) {
  const calls = [], saved = [];
  let eligible = true;
  const engine = { maxLength: 4000, voices: async () => [english, voice], stop: async () => {},
    speak: (text, identifier, callbacks) => calls.push({ text, identifier, callbacks }) };
  const controller = new PlaybackController({ engine, eligible: () => eligible,
    readVoice: async () => voice.identifier, saveVoice: async id => { saved.push(id); }, ...overrides });
  controller.setActive(true); await tick();
  t.after(async () => { controller.setActive(false); await tick(); });
  return { controller, engine, calls, saved, eligible: value => { eligible = value; } };
}

test('adapter forwards Indonesian voice, fixed rate and callbacks without choosing an engine', async () => {
  const calls = [];
  const callbacks = { onStart() {}, onDone() {}, onStopped() {}, onError() {} };
  const adapter = createExpoSpeechEngine({ maxSpeechInputLength: 4000, getAvailableVoicesAsync: async () => [voice],
    speak: (...args) => calls.push(args), stop: async () => calls.push('stop') });
  assert.deepEqual(await adapter.voices(), [voice]);
  adapter.speak('Ahihi', voice.identifier, callbacks);
  assert.deepEqual(calls[0], ['Ahihi', { language: 'id', voice: voice.identifier, rate: 0.5, pitch: 1, ...callbacks }]);
  assert.equal(adapter.maxLength, 4000);
  await adapter.stop(); assert.equal(calls[1], 'stop');
  for (const language of ['id', 'id-ID', 'id_ID', 'in-ID', 'ind', 'ID-id']) assert.equal(isIndonesian({ ...voice, language }), true);
  assert.equal(isIndonesian(english), false);
});

test('shared adapter makes a new owner wait for the previous native stop', async () => {
  const pending = deferred(); const calls = [];
  const adapter = createExpoSpeechEngine({ maxSpeechInputLength: 4000,
    getAvailableVoicesAsync: async () => { calls.push('voices'); return [voice]; },
    speak() {}, stop: () => { calls.push('stop'); return pending.promise; } });
  const stopping = adapter.stop(); const listing = adapter.voices(); await tick();
  assert.deepEqual(calls, ['stop']);
  pending.resolve(); await stopping; await listing;
  assert.deepEqual(calls, ['stop', 'voices']);
});

test('initialization automatically selects the first Indonesian voice when a saved voice is missing, without speaking', async t => {
  const f = await fixture(t, { readVoice: async () => 'deleted-voice' });
  assert.deepEqual(f.controller.getSnapshot().voices, [voice]);
  assert.equal(f.controller.getSnapshot().selectedId, voice.identifier);
  assert.equal(f.calls.length, 0);
  f.controller.chooseVoice('english'); assert.equal(f.controller.getSnapshot().selectedId, voice.identifier);
  f.controller.chooseVoice(voice.identifier); await tick();
  assert.deepEqual(f.saved, [voice.identifier]);
  assert.equal(f.controller.play('Halo'), true); await tick();
  assert.equal(f.calls[0].identifier, voice.identifier);
});

test('a slow preference read does not prevent manual voice selection or playback', async t => {
  const pending = deferred();
  const f = await fixture(t, { readVoice: () => pending.promise });
  assert.equal(f.controller.getSnapshot().status, 'ready');
  f.controller.chooseVoice(voice.identifier);
  assert.equal(f.controller.play('Halo'), true); await tick();
  assert.equal(f.calls.length, 1);
  pending.resolve('missing'); await tick();
  assert.equal(f.controller.getSnapshot().selectedId, voice.identifier);
});

test('a failed preference read or save leaves voice selection usable', async t => {
  const f = await fixture(t, { readVoice: async () => { throw Error('disk'); }, saveVoice: async () => { throw Error('disk'); } });
  assert.equal(f.controller.getSnapshot().error, '');
  assert.equal(f.controller.getSnapshot().selectedId, voice.identifier);
  f.controller.chooseVoice(voice.identifier); await tick();
  assert.match(f.controller.getSnapshot().error, /belum tersimpan/);
  assert.equal(f.controller.play('Halo'), true); await tick(); assert.equal(f.calls.length, 1);
});

test('first use selects the first Indonesian entry, while an existing manual preference is retained', async t => {
  const second = { ...voice, identifier: 'second-indonesian' };
  const engine = { maxLength: 4000, voices: async () => [english, voice, second], stop: async () => {}, speak() {} };
  const firstUse = await fixture(t, { engine, readVoice: async () => null });
  assert.equal(firstUse.controller.getSnapshot().selectedId, voice.identifier);
  const returning = await fixture(t, { engine, readVoice: async () => second.identifier });
  assert.equal(returning.controller.getSnapshot().selectedId, second.identifier);
});

test('automatic-only mode ignores stored/manual choices and always uses the first available Indonesian voice', async t => {
  const second = { ...voice, identifier: 'second-indonesian' }; let reads = 0; const calls = [];
  const engine = { maxLength: 4000, voices: async () => [english, voice, second], stop: async () => {},
    speak: (text, identifier) => calls.push(identifier) };
  const f = await fixture(t, { engine, automaticVoice: true,
    readVoice: async () => { reads++; return second.identifier; } });
  assert.equal(reads, 0); assert.equal(f.controller.getSnapshot().selectedId, voice.identifier);
  f.controller.chooseVoice(second.identifier);
  assert.equal(f.controller.getSnapshot().selectedId, voice.identifier); assert.deepEqual(f.saved, []);
  engine.voices = async () => [english, second, voice];
  f.controller.play('Halo'); await tick(); assert.deepEqual(calls, [second.identifier]);
  assert.equal(f.controller.getSnapshot().selectedId, second.identifier);
});

test('a late stored preference never replaces a manual choice made during loading', async t => {
  const pending = deferred(); const second = { ...voice, identifier: 'second-indonesian' };
  const engine = { maxLength: 4000, voices: async () => [voice, second], stop: async () => {}, speak() {} };
  const f = await fixture(t, { engine, readVoice: () => pending.promise });
  f.controller.chooseVoice(second.identifier); pending.resolve(voice.identifier); await tick();
  assert.equal(f.controller.getSnapshot().selectedId, second.identifier);
});

test('when the selected voice disappears, playback uses the first remaining Indonesian voice', async t => {
  const f = await fixture(t); const replacement = { ...voice, identifier: 'replacement-indonesian' }; let accepted = 0;
  f.engine.voices = async () => [english, replacement];
  assert.equal(f.controller.play('Halo', () => { accepted++; }), true); await tick();
  assert.equal(accepted, 1); assert.equal(f.calls[0].identifier, replacement.identifier);
  assert.equal(f.controller.getSnapshot().selectedId, replacement.identifier);
});

for (const failing of [false, true]) test(`without a voice, silent mode shows normal playback states (voice list ${failing ? 'fails' : 'empty'})`, async t => {
  let accepted = 0;
  const calls = [];
  const engine = { maxLength: 4000, stop: async () => {}, speak: text => calls.push(text),
    voices: async () => { if (failing) throw Error('engine'); return [english]; } };
  const f = await fixture(t, { engine, automaticVoice: true, silentWithoutVoice: true });
  const seen = []; f.controller.subscribe(() => seen.push(f.controller.getSnapshot()));
  assert.equal(f.controller.getSnapshot().status, 'ready'); assert.equal(f.controller.getSnapshot().error, '');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const accept = () => { accepted++; };
  assert.equal(f.controller.play('Saya mau makan', accept), true); await tick();
  assert.equal(f.controller.getSnapshot().status, 'speaking');
  assert.equal(f.controller.getSnapshot().text, 'Saya mau makan');
  assert.equal(f.controller.play('Other', accept), false);
  assert.equal(accepted, 1);
  t.mock.timers.tick(14 * 140);
  assert.deepEqual(seen.map(state => state.status), ['starting', 'speaking', 'ready']);
  assert.ok(seen.every(state => state.error === ''));
  f.controller.play('Saya', accept); await tick();
  await f.controller.cancel(); assert.equal(f.controller.getSnapshot().status, 'ready');
  const count = seen.length; t.mock.timers.tick(60000); assert.equal(seen.length, count);
  assert.equal(accepted, 2); assert.equal(calls.length, 0);
  engine.voices = async () => [voice];
  f.controller.play('Halo', accept); await tick();
  assert.deepEqual(calls, ['Halo']); assert.equal(accepted, 3);
});

test('one accepted sentence blocks extra taps until done; unchanged replay can speak again', async t => {
  const f = await fixture(t); let accepted = 0;
  assert.equal(f.controller.play('Saya mau makan makan', () => { accepted++; }), true);
  assert.equal(f.controller.play('Other', () => { accepted++; }), false);
  await tick(); assert.equal(accepted, 1); assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].text, 'Saya mau makan makan');
  f.calls[0].callbacks.onStart(); assert.equal(f.controller.getSnapshot().status, 'speaking');
  assert.equal(f.controller.play('Other'), false);
  f.calls[0].callbacks.onDone(); assert.equal(f.controller.getSnapshot().status, 'ready');
  assert.equal(f.controller.play('Saya mau makan makan'), true); await tick();
  assert.equal(f.calls.length, 2);
});

test('empty and over-limit input never speak or record; exact platform limit is accepted', async t => {
  const f = await fixture(t); let accepted = 0;
  assert.equal(f.controller.play('  ', () => { accepted++; }), false);
  assert.equal(f.controller.play('a'.repeat(4001), () => { accepted++; }), false);
  assert.match(f.controller.getSnapshot().error, /terlalu panjang/);
  assert.equal(accepted, 0);
  assert.equal(f.controller.play('a'.repeat(4000)), true); await tick(); assert.equal(f.calls.length, 1);
});

for (const reason of ['clear', 'blur', 'background', 'logout', 'account switch']) {
  test(`${reason} while awaiting voice initialization cannot speak or record later`, async t => {
    const f = await fixture(t); const pending = deferred(); let accepted = 0;
    f.engine.voices = () => pending.promise;
    assert.equal(f.controller.play('Ahihi', () => { accepted++; }), true);
    if (reason === 'clear') await f.controller.cancel();
    else { f.eligible(false); f.controller.setActive(false); }
    pending.resolve([voice]); await tick();
    assert.equal(f.calls.length, 0); assert.equal(accepted, 0);
  });
}

test('cancel during native stop prevents a later speak and blocks new taps until stop settles', async t => {
  const f = await fixture(t); const pending = deferred();
  f.engine.stop = () => pending.promise;
  f.controller.play('first'); await tick();
  const cancellation = f.controller.cancel();
  assert.equal(f.controller.play('second'), false);
  pending.resolve(); await cancellation; await tick(); assert.equal(f.calls.length, 0);
  assert.equal(f.controller.play('second'), true); await tick(); assert.equal(f.calls.length, 1);
});

test('late callbacks cannot change a newer request and cancellation never auto-resumes', async t => {
  const f = await fixture(t);
  f.controller.play('first'); await tick(); const old = f.calls[0].callbacks;
  old.onStart(); await f.controller.cancel();
  old.onStart(); old.onDone(); old.onError(Error('late'));
  assert.equal(f.controller.getSnapshot().status, 'ready');
  f.controller.play('second'); await tick();
  old.onDone(); assert.equal(f.controller.getSnapshot().status, 'starting');
  f.calls[1].callbacks.onStart(); assert.equal(f.controller.getSnapshot().status, 'speaking');
  f.eligible(false); f.controller.setActive(false); await tick();
  f.eligible(true); f.controller.setActive(true); await tick(); assert.equal(f.calls.length, 2);
});

test('a voice removed before playback rejects the request without recording or language fallback', async t => {
  const f = await fixture(t); let accepted = 0; f.engine.voices = async () => [english];
  f.controller.play('Halo', () => { accepted++; }); await tick();
  assert.equal(f.calls.length, 0); assert.equal(accepted, 0);
  assert.equal(f.controller.getSnapshot().selectedId, null);
  assert.match(f.controller.getSnapshot().error, /tidak tersedia/);
});

test('recording exceptions do not suppress audio and audio errors permit an explicit retry', async t => {
  const f = await fixture(t);
  f.controller.play('Ahihi', () => { throw Error('disk'); }); await tick();
  assert.equal(f.calls.length, 1); assert.match(f.controller.getSnapshot().error, /Aktivitas/);
  f.calls[0].callbacks.onError(Error('engine')); await tick();
  assert.equal(f.controller.getSnapshot().status, 'error'); assert.equal(f.calls.length, 1);
  f.controller.play('Ahihi'); await tick(); assert.equal(f.calls.length, 2);
  f.calls[1].callbacks.onStopped(); assert.equal(f.controller.getSnapshot().status, 'ready');
});

test('initialization and start timeouts release the UI without auto-playing later', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = await fixture(t, { timeoutMs: 100 });
  const pending = deferred(); f.engine.voices = () => pending.promise;
  f.controller.play('first'); t.mock.timers.tick(101); await tick();
  assert.equal(f.controller.getSnapshot().status, 'error');
  pending.resolve([voice]); await tick(); assert.equal(f.calls.length, 0);
  f.engine.voices = async () => [voice];
  f.controller.play('second'); await tick(); assert.equal(f.calls.length, 1);
  t.mock.timers.tick(101); await tick(); assert.equal(f.controller.getSnapshot().status, 'error');
  f.calls[0].callbacks.onStart(); assert.equal(f.controller.getSnapshot().status, 'error');
});

test('slow or rejected stop cannot enqueue a new native utterance', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const pending = deferred(); let stops = 0;
  const adapter = createExpoSpeechEngine({ maxSpeechInputLength: 4000, getAvailableVoicesAsync: async () => [voice],
    speak: () => { throw Error('must not speak'); }, stop: () => { stops++; return pending.promise; } });
  const f = await fixture(t, { engine: adapter, timeoutMs: 100 });
  const cancellation = f.controller.cancel(); await tick(); t.mock.timers.tick(101); await cancellation;
  f.controller.play('retry'); t.mock.timers.tick(101); await tick();
  pending.resolve(); await tick();
  assert.equal(stops >= 1, true); assert.notEqual(f.controller.getSnapshot().status, 'speaking');
});

test('engine enumeration failure exposes a setup error and explicit refresh can recover', async t => {
  const engine = { maxLength: 4000, voices: async () => { throw Error('no engine'); }, stop: async () => {}, speak() {} };
  const f = await fixture(t, { engine }); assert.equal(f.controller.getSnapshot().status, 'error');
  engine.voices = async () => [voice]; await f.controller.refresh(); await tick();
  assert.equal(f.controller.getSnapshot().selectedId, voice.identifier);
});

test('voice preferences stay isolated in account databases without sync rows', async t => {
  function storage() {
    const sql = new DatabaseSync(':memory:'); sql.exec(INITIAL_SCHEMA); t.after(() => sql.close());
    return { sql, db: { getFirstAsync: async (q, ...args) => sql.prepare(q).get(...args),
      runAsync: async (q, ...args) => sql.prepare(q).run(...args) } };
  }
  const a = storage(), b = storage();
  assert.equal(await readVoicePreference(a.db), null);
  await saveVoicePreference(a.db, "device-'voice");
  assert.equal(await readVoicePreference(a.db), "device-'voice");
  assert.equal(await readVoicePreference(b.db), null);
  assert.equal(a.sql.prepare('SELECT COUNT(*) AS n FROM sync_outbox').get().n, 0);
  const userA = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', username: 'A', role: 'Student' };
  const userB = { ...userA, id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', username: 'B' };
  const sessions = new SessionController({ load: async () => ({ active: null, pendingRevocations: [] }), save: async () => {},
    open: async id => ({ database: { ...((id === userA.id ? a : b).db), closeAsync: async () => {} } }),
    revoke: async () => {}, me: async () => userA, isUnauthorized: () => false });
  await sessions.restore(); await sessions.signIn(async () => ({ credential: 'a', account: userA }));
  await sessions.signIn(async () => ({ credential: 'b', account: userB }));
  await assert.rejects(sessions.withAccount(userA.id, s => withDatabase(s.database, () => saveVoicePreference(s.database, 'late-a'))));
  assert.equal(await readVoicePreference(b.db), null);
});

test('saved voice survives closing and reopening the same database file', async t => {
  const path = require('node:path').join(require('node:os').tmpdir(), `temanbicara-voice-${require('node:crypto').randomUUID()}.db`);
  const sql = new DatabaseSync(path); sql.exec(INITIAL_SCHEMA);
  await saveVoicePreference({ runAsync: async (q, ...args) => sql.prepare(q).run(...args) }, voice.identifier);
  sql.close();
  const reopened = new DatabaseSync(path); t.after(() => { reopened.close(); fs.rmSync(path, { force: true }); });
  assert.equal(await readVoicePreference({ getFirstAsync: async (q, ...args) => reopened.prepare(q).get(...args) }), voice.identifier);
});

test('quick background/foreground transition refreshes after the pending stop without playback', async t => {
  const f = await fixture(t); const pending = deferred(); f.engine.stop = () => pending.promise;
  f.controller.setActive(false); f.controller.setActive(true);
  f.engine.voices = async () => [];
  pending.resolve(); await tick();
  assert.equal(f.controller.getSnapshot().status, 'ready');
  assert.equal(f.controller.getSnapshot().selectedId, null);
  assert.equal(f.calls.length, 0);
});

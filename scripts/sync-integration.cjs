const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const ts = require('typescript');

const url = new URL(process.env.EXPO_PUBLIC_API_URL || 'http://invalid');
const credential = process.env.TEMANBICARA_SYNC_TEST_CREDENTIAL;
const user = process.env.TEMANBICARA_SYNC_TEST_USER;
const teacherCredential = process.env.TEMANBICARA_SYNC_TEST_TEACHER_CREDENTIAL;
const teacherUser = process.env.TEMANBICARA_SYNC_TEST_TEACHER_USER;
const otherCredential = process.env.TEMANBICARA_SYNC_TEST_OTHER_CREDENTIAL;
const otherUser = process.env.TEMANBICARA_SYNC_TEST_OTHER_USER;
const classId = Number(process.env.TEMANBICARA_SYNC_TEST_CLASS);
const stamp = process.env.TEMANBICARA_SYNC_TEST_TIME;
if (!['127.0.0.1', 'localhost'].includes(url.hostname) || !credential || !user || !stamp
  || !teacherCredential || !teacherUser || !otherCredential || !otherUser || !Number.isSafeInteger(classId) || classId <= 0)
  throw new Error('Run through the disposable BE ClassChecks fixture with its explicit loopback URL, account credentials, class and clock.');

require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
const { INITIAL_SCHEMA } = require('../src/database/schema.ts');
const { withDatabase } = require('../src/database/workQueue.ts');
const { ActivityRecorder } = require('../src/activity/ActivityRecorder.ts');
const { readPendingBatch, acknowledgeBatch } = require('../src/sync/store.ts');
const { SyncCoordinator } = require('../src/sync/SyncCoordinator.ts');
const { sendSyncBatch } = require('../src/sync/api.ts');
const { classesApi } = require('../src/classes/api.ts');
const verifyTeacherReport = require('./teacher-report-render.cjs');

function wrap(sql) {
  return {
    getFirstAsync: async (query, ...args) => sql.prepare(query).get(...args) ?? null,
    getAllAsync: async (query, ...args) => sql.prepare(query).all(...args),
    runAsync: async (query, ...args) => sql.prepare(query).run(...args),
    async withTransactionAsync(work) {
      sql.exec('BEGIN'); try { await work(); sql.exec('COMMIT'); } catch (error) { sql.exec('ROLLBACK'); throw error; }
    },
  };
}
function deferred() { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; }

async function main() {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'temanbicara-sync-flow-'));
  const accounts = new Map();
  function open(id, initialize = false) {
    const sql = new DatabaseSync(path.join(folder, `${id}.db`));
    sql.exec('PRAGMA foreign_keys=ON'); if (initialize) sql.exec(INITIAL_SCHEMA);
    const fixture = { sql, db: wrap(sql) }; accounts.set(id, fixture); return fixture;
  }
  try {
    open(user, true); open(otherUser, true);
    const get = id => accounts.get(id);
    const read = id => withDatabase(get(id).db, () => readPendingBatch(get(id).db, id));
    let clock = Date.parse(stamp);
    const time = () => new Date(clock++).toISOString();
    const session = randomUUID(), otherSession = randomUUID(), lostAsset = randomUUID();
    function recorder(id, sessionId) {
      return new ActivityRecorder({ role: 'Student', session: { id: sessionId, userId: id, startedAt: time() },
        uuid: randomUUID, now: time, onFailure: error => { throw error; },
        run: work => withDatabase(get(id).db, () => work(get(id).db)) });
    }
    const cards = ['Saya', 'mau', 'minum'].map(label => ({ assetId: randomUUID(), label,
      image: { sourceType: 'custom', path: `custom-images/${randomUUID()}.jpg` } }));
    const asset = cards[2].assetId;
    for (const card of cards) get(user).sql.prepare(`INSERT INTO assets
      (id,asset_name,default_name,created_at,updated_at,path,source_type) VALUES (?,?,'',?,?,?,'custom')`)
      .run(card.assetId, card.label, stamp, stamp, card.image.path);
    const activity = recorder(user, session);
    await activity.start();
    for (const card of cards) await activity.select(card);
    await activity.complete(cards); await activity.complete(cards);
    assert.equal(get(user).sql.prepare("SELECT count(*) AS n FROM event_logs WHERE event_type='message_completed'").get().n, 1);
    const sent = []; let active = user, online = false, loseResponse = false, hold = null;
    const credentials = new Map([[user, credential], [otherUser, otherCredential]]);
    const sync = new SyncCoordinator({ account: () => active, foreground: () => true, online: async () => online, now: Date.now, uuid: randomUUID,
      read, acknowledge: (id, ops) => withDatabase(get(id).db, () => acknowledgeBatch(get(id).db, ops)),
      send: async (id, batch, ops, signal) => {
        await sendSyncBatch(credentials.get(id), batch, ops, signal); sent.push({ id, ops });
        if (hold) { const gate = hold; hold = null; gate.committed.resolve(); await gate.release.promise; }
        if (loseResponse) { loseResponse = false; throw Error('Simulated lost response after actual server commit'); }
      },
    });
    async function report(messages, total, frequencies) {
      const data = await classesApi.activitySummary(teacherCredential, classId);
      assert.equal(data.students.length, 1); const student = data.students[0];
      assert.equal(student.id, user); assert.equal(student.messageCount, messages); assert.equal(student.totalWords, total);
      assert.deepEqual(Object.fromEntries(student.words.map(word => [word.word, word.frequency])), frequencies);
      return data;
    }
    await sync.trigger(user); assert.equal(sent.length, 0); assert.ok((await read(user)).pending > 0);
    await report(0, 0, {});
    online = true; await new Promise(resolve => setImmediate(resolve)); assert.equal(sent.length, 0);
    await sync.trigger(user); assert.equal((await read(user)).pending, 0);
    await report(1, 3, { Saya: 1, mau: 1, minum: 1 });

    online = false; await activity.clear();
    const second = [cards[0], cards[2]];
    for (const card of second) await activity.select(card);
    await activity.complete(second); await activity.complete(second);
    const pendingBeforeReopen = await read(user);
    get(user).sql.close(); open(user);
    assert.deepEqual(await read(user), pendingBeforeReopen);
    await sync.trigger(user); assert.equal((await read(user)).pending, pendingBeforeReopen.pending);
    await report(1, 3, { Saya: 1, mau: 1, minum: 1 });
    online = true; const beforeReconnect = sent.length;
    await new Promise(resolve => setImmediate(resolve)); assert.equal(sent.length, beforeReconnect);

    const lateResponse = { committed: deferred(), release: deferred() }; hold = lateResponse;
    const upload = sync.trigger(user); await lateResponse.committed.promise;
    await report(2, 5, { Saya: 2, mau: 1, minum: 2 });
    active = otherUser; sync.cancel(); lateResponse.release.resolve(); await upload;
    assert.equal((await read(user)).pending, pendingBeforeReopen.pending);
    const other = recorder(otherUser, otherSession); await other.start();
    const privateCard = { assetId: randomUUID(), label: 'Other account private word' };
    await other.select(privateCard); await other.complete([privateCard]);
    await sync.trigger(otherUser); assert.equal((await read(otherUser)).pending, 0);
    assert.equal((await read(user)).pending, pendingBeforeReopen.pending);
    assert.ok(sent.filter(packet => packet.id === otherUser).every(packet => packet.ops.every(op =>
      op.entity !== 'session' || op.recordId === otherSession)));
    await report(2, 5, { Saya: 2, mau: 1, minum: 2 });
    active = user; sync.cancel(); await sync.trigger(user); assert.equal((await read(user)).pending, 0);
    for (const packet of sent.filter(packet => packet.id === user))
      await sendSyncBatch(credential, randomUUID(), packet.ops, new AbortController().signal);
    let actualReport = await report(2, 5, { Saya: 2, mau: 1, minum: 2 });
    get(user).sql.prepare('UPDATE assets SET asset_name=?,updated_at=? WHERE id=?').run('Nama diganti', time(), cards[0].assetId);
    get(user).sql.prepare('DELETE FROM assets WHERE id=?').run(asset);
    await sync.trigger(user);
    actualReport = await report(2, 5, { Saya: 2, mau: 1, minum: 2 });
    get(user).sql.prepare(`INSERT INTO assets (id,asset_name,default_name,created_at,updated_at,path,source_type)
      VALUES (?,'Lost response','',?,?,'custom-images/local.jpg','custom')`).run(lostAsset, stamp, stamp);
    loseResponse = true; await sync.trigger(user); assert.ok((await read(user)).pending > 0);
    get(user).sql.prepare('DELETE FROM assets WHERE id=?').run(lostAsset);
    await sync.trigger(user); assert.equal((await read(user)).pending, 0);
    await activity.close(); await sync.trigger(user);
    assert.equal(get(user).sql.prepare('SELECT count(*) AS n FROM event_logs').get().n, 7);
    assert.equal(get(user).sql.prepare('SELECT count(*) AS n FROM event_logs WHERE received_at IS NOT NULL').get().n, 0);
    assert.equal((await read(user)).pending, 0);
    assert.ok(sent.every(packet => !JSON.stringify(packet.ops).includes('custom-images')));
    let previewWrites = 0;
    const preview = new ActivityRecorder({ role: 'Teacher', session: { id: randomUUID(), userId: teacherUser, startedAt: time() },
      uuid: randomUUID, now: time, run: async () => { previewWrites++; }, onFailure: error => { throw error; } });
    await preview.start(); await preview.select(cards[0]); assert.equal(preview.complete(cards), null); await preview.clear(); await preview.close();
    assert.equal(previewWrites, 0);
    const renderCases = verifyTeacherReport(actualReport);
    process.stdout.write(JSON.stringify({ session, otherSession, asset, lostAsset, batches: sent.length, renderCases,
      cards: cards.map(({assetId,label}) => ({assetId,label})), messageCount: 2, totalWords: 5, frequencies: { Saya: 2, mau: 1, minum: 2 } }));
  } finally {
    for (const fixture of accounts.values()) fixture.sql.close();
    const resolved = path.resolve(folder);
    if (path.dirname(resolved) !== path.resolve(os.tmpdir()) || !path.basename(resolved).startsWith('temanbicara-sync-flow-'))
      throw Error('Unexpected SQLite fixture cleanup path');
    fs.rmSync(resolved, { recursive: true, force: true });
  }
}
main().catch(error => { process.stderr.write(String(error.stack || error)); process.exitCode = 1; });

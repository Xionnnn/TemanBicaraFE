const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { randomUUID } = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
const { INITIAL_SCHEMA, MIGRATION_3, migrateDatabase } = require('../src/database/schema.ts');
const { readPendingBatch, acknowledgeBatch } = require('../src/sync/store.ts');
const { SyncCoordinator } = require('../src/sync/SyncCoordinator.ts');
const { sendSyncBatch } = require('../src/sync/api.ts');
const { ApiError } = require('../src/auth/api.ts');
const { withDatabase } = require('../src/database/workQueue.ts');
const { subscribeDatabaseActions, notifyDatabaseAction } = require('../src/sync/actions.ts');

const stamp = '2026-12-02T12:00:00.000Z';
const user = randomUUID(), session = randomUUID(), asset = randomUUID();
function wrap(sql) {
  return {
    getFirstAsync: async (query, ...args) => sql.prepare(query).get(...args) ?? null,
    getAllAsync: async (query, ...args) => sql.prepare(query).all(...args),
    runAsync: async (query, ...args) => sql.prepare(query).run(...args), execAsync: async query => sql.exec(query),
    async withTransactionAsync(work) {
      sql.exec('BEGIN'); try { await work(); sql.exec('COMMIT'); } catch (error) { sql.exec('ROLLBACK'); throw error; }
    },
  };
}
function fixture(t, schema = INITIAL_SCHEMA) {
  const sql = new DatabaseSync(':memory:'); sql.exec('PRAGMA foreign_keys = ON'); if (schema) sql.exec(schema);
  t.after(() => sql.close());
  const db = wrap(sql);
  const addSession = (owner = user, id = session) => sql.prepare('INSERT INTO sessions VALUES (?, ?, ?, NULL, ?, ?)').run(id, owner, stamp, stamp, stamp);
  const addAsset = (id = asset, type = 'custom') => sql.prepare(`INSERT INTO assets
    (id, asset_name, default_name, created_at, updated_at, path, source_type) VALUES (?, 'Air', '', ?, ?, 'custom-images/local.jpg', ?)`)
    .run(id, stamp, stamp, type);
  const addEvent = (id = randomUUID()) => sql.prepare(`INSERT INTO event_logs
    (id, event_type, payload, created_at, updated_at, sessionid) VALUES (?, 'message_completed', ?, ?, ?, ?)`)
    .run(id, JSON.stringify({ version: 1, items: [{ assetId: asset, label: 'Air', image: { path: 'custom-images/local.jpg', sourceType: 'custom' } }] }), stamp, stamp, session);
  return { sql, db, addSession, addAsset, addEvent, read: () => withDatabase(db, () => readPendingBatch(db, user)),
    ack: operations => withDatabase(db, () => acknowledgeBatch(db, operations)) };
}
function coordinator(f, overrides = {}) {
  const state = { account: user, online: true, foreground: true, now: 0, sends: [] };
  const sync = new SyncCoordinator({ account: () => state.account, foreground: () => state.foreground,
    online: async () => state.online, now: () => state.now, uuid: randomUUID,
    read: () => f.read(), send: async (...args) => { state.sends.push(args); }, acknowledge: (_id, ops) => f.ack(ops), ...overrides });
  return { state, sync };
}
function deferred() { let resolve; const promise = new Promise(r => { resolve = r; }); return { resolve, promise }; }

test('v2 migration backfills existing sessions/events/custom assets while preserving all domain data', async t => {
  const f = fixture(t, INITIAL_SCHEMA.replace(MIGRATION_3, '')); f.sql.exec('PRAGMA user_version=2');
  f.addSession(); f.addAsset(); f.addAsset(randomUUID(), 'builtin'); f.addEvent();
  await f.db.withTransactionAsync(() => migrateDatabase(f.db));
  await f.db.withTransactionAsync(() => migrateDatabase(f.db));
  const pending = await f.read();
  assert.equal(pending.pending, 3); assert.deepEqual(pending.operations.map(op => op.entity), ['session','event','asset']);
  assert.equal(f.sql.prepare('PRAGMA user_version').get().user_version, 3);
  assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM assets').get().n, 2);
  assert.equal(f.sql.prepare('SELECT received_at FROM event_logs').get().received_at, null);
});

test('failed v3 migration rolls back triggers, outbox and user version without losing rows', async t => {
  const f = fixture(t, INITIAL_SCHEMA.replace(MIGRATION_3, '')); f.addSession(); f.sql.exec('PRAGMA user_version=2');
  f.sql.exec('CREATE TRIGGER sync_assets_delete AFTER DELETE ON assets BEGIN SELECT 1; END');
  await assert.rejects(f.db.withTransactionAsync(() => migrateDatabase(f.db)), /already exists/);
  assert.equal(f.sql.prepare('PRAGMA user_version').get().user_version, 2);
  assert.equal(f.sql.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name='sync_outbox'").get().n, 0);
  assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM sessions').get().n, 1);
});

test('domain mutation and durable outbox insertion commit or roll back together', async t => {
  const f = fixture(t);
  f.sql.exec("CREATE TRIGGER fail_outbox BEFORE INSERT ON sync_outbox BEGIN SELECT RAISE(ABORT, 'outbox full'); END");
  assert.throws(() => f.addSession(), /outbox full/);
  assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM sessions').get().n, 0);
  f.sql.exec('DROP TRIGGER fail_outbox'); f.addSession(); f.addEvent();
  assert.equal((await f.read()).pending, 2);
});

test('asset delete remains pending after its row disappears; builtin metadata and local dictionaries are excluded', async t => {
  const f = fixture(t); f.addAsset(); f.addAsset(randomUUID(), 'builtin');
  f.sql.prepare('INSERT INTO dictionaries (id,dictionary_name,created_at,updated_at,display_order,dictionary_color) VALUES (?,?,?,?,0,?)')
    .run(randomUUID(),'Local',stamp,stamp,'#D9D9D9');
  f.sql.prepare('DELETE FROM assets WHERE id=?').run(asset);
  const batch = await f.read();
  assert.deepEqual(batch.operations.map(op => [op.entity,op.action,op.recordId]), [['asset','delete',asset],['asset','delete',asset]]);
  assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM assets WHERE id=?').get(asset).n, 0);
});

test('transport projection excludes image paths, file URIs, receipt fields and client authority', async t => {
  const f = fixture(t); f.addSession(); f.addAsset(); f.addEvent();
  const batch = await f.read(); const wire = JSON.stringify(batch.operations);
  assert.ok(!wire.includes('local.jpg')); assert.ok(!wire.includes('sourceType":"custom"},"label'));
  assert.ok(!wire.includes('userId')); assert.ok(!wire.includes('receivedAt'));
  assert.deepEqual(batch.operations.find(op => op.entity==='event').data.payload, {version:1,items:[{assetId:asset,label:'Air'}]});
  f.sql.prepare('UPDATE event_logs SET received_at=?').run(stamp);
  assert.equal((await f.read()).pending, 3);
});

test('wrong session/event owners never reach the transport', async t => {
  const f = fixture(t); f.addSession(randomUUID()); f.addEvent(); const {sync,state}=coordinator(f);
  await sync.trigger(user); assert.equal(state.sends.length,0); assert.equal(sync.getSnapshot().phase,'pending');
  assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM sync_outbox').get().n,2);
});

test('pending deletes and stable operation IDs survive closing and reopening a real SQLite file', async t => {
  const folder=fs.mkdtempSync(path.join(os.tmpdir(),'temanbicara-sync-')); const file=path.join(folder,'local.db');
  t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));
  let sql=new DatabaseSync(file); sql.exec(INITIAL_SCHEMA);
  sql.prepare(`INSERT INTO assets (id,asset_name,default_name,created_at,updated_at,path,source_type) VALUES (?,'Air','',?,?,'local','custom')`).run(asset,stamp,stamp);
  sql.prepare('DELETE FROM assets WHERE id=?').run(asset);
  const before=await readPendingBatch(wrap(sql),user); sql.close(); sql=new DatabaseSync(file);
  try { assert.deepEqual(await readPendingBatch(wrap(sql),user),before); } finally {sql.close();}
});

test('offline actions keep pending data and connectivity returning alone does not send it', async t => {
  const f=fixture(t); f.addSession(); const {sync,state}=coordinator(f); state.online=false;
  await sync.trigger(user); assert.equal(sync.getSnapshot().phase,'offline'); assert.equal(state.sends.length,0);
  state.online=true; await new Promise(r=>setImmediate(r)); assert.equal(state.sends.length,0);
  await sync.trigger(user); assert.equal(state.sends.length,1); assert.equal((await f.read()).pending,0);
});

test('501, network failure and malformed success keep every operation for the next action', async t => {
  for(const failure of [new ApiError(501,{code:'contract_pending'}),new ApiError(503,{code:'network_error'}),new ApiError(503,{code:'invalid_response'})]) {
    const f=fixture(t); f.addSession(); const before=await f.read(); const {sync}=coordinator(f,{send:async()=>{throw failure;}});
    await sync.trigger(user); assert.deepEqual(await f.read(),before);
  }
});

test('multiple batches drain in order, while confirmations retain newer queued mutations', async t => {
  const f=fixture(t); for(let i=0;i<105;i++)f.addAsset(randomUUID());
  const batches=[];
  const {sync}=coordinator(f,{send:async(_id,_batch,ops)=>{batches.push(ops); if(batches.length===1) f.addAsset(randomUUID());}});
  await sync.trigger(user); assert.deepEqual(batches.map(b=>b.length),[100,6]);
  assert.equal((await f.read()).pending,0); assert.equal(new Set(batches.flat().map(op=>op.operationId)).size,106);
});

test('overlapping user actions coalesce into one active uploader', async t => {
  const f=fixture(t); f.addSession(); const gate=deferred(); let sends=0;
  const {sync}=coordinator(f,{send:async()=>{sends++;await gate.promise;}});
  const first=sync.trigger(user); await new Promise(r=>setImmediate(r)); const second=sync.trigger(user);
  f.addEvent(); gate.resolve(); await Promise.all([first,second]); assert.equal(sends,2); assert.equal((await f.read()).pending,0);
});

test('account cancellation aborts the request and ignores late success without acknowledging old data', async t => {
  const f=fixture(t); f.addSession(); const gate=deferred(); let signal;
  const {sync,state}=coordinator(f,{send:async(_id,_batch,_ops,value)=>{signal=value;await gate.promise;}});
  const pending=sync.trigger(user); await new Promise(r=>setImmediate(r)); state.account=randomUUID(); sync.cancel();
  assert.equal(signal.aborted,true); gate.resolve(); await pending; assert.equal((await f.read()).pending,1);
  await sync.trigger(user); assert.equal((await f.read()).pending,1);
});

test('backgrounding cancels work; foregrounding alone and constructor creation do not upload', async t => {
  const f=fixture(t); f.addSession(); const {sync,state}=coordinator(f); assert.equal(state.sends.length,0);
  state.foreground=false; await sync.trigger(user); assert.equal(state.sends.length,0);
  state.foreground=true; await new Promise(r=>setImmediate(r)); assert.equal(state.sends.length,0);
  await sync.trigger(user); assert.equal(state.sends.length,1);
});

test('429 cooldown is respected without a retry timer; another action after the deadline may retry', async t => {
  const f=fixture(t); f.addSession(); let attempts=0;
  const {sync,state}=coordinator(f,{send:async()=>{if(++attempts===1)throw new ApiError(429,{resendAfter:5});}});
  await sync.trigger(user); state.now=4999; await sync.trigger(user); assert.equal(attempts,1);
  state.now=5000; await sync.trigger(user); assert.equal(attempts,2); assert.equal((await f.read()).pending,0);
});

test('background cancellation preserves a received 429 cooldown until a later action after its deadline', async t => {
  const f = fixture(t); f.addSession(); let attempts = 0;
  const { sync, state } = coordinator(f, { send: async () => {
    if (++attempts === 1) throw new ApiError(429, { resendAfter: 60 });
  } });
  await sync.trigger(user);
  const before = await f.read();
  state.foreground = false; sync.cancel();
  state.now = 1000; state.foreground = true;
  await sync.trigger(user);
  assert.equal(attempts, 1);
  assert.equal(sync.getSnapshot().phase, 'blocked');
  assert.deepEqual(await f.read(), before);
  state.now = 60000;
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(attempts, 1);
  await sync.trigger(user);
  assert.equal(attempts, 2);
  assert.equal((await f.read()).pending, 0);
});

test('switching accounts preserves each cooldown without blocking a different account', async t => {
  const a = fixture(t); a.addSession();
  const b = fixture(t); const otherUser = randomUUID(); b.addSession(otherUser);
  const attempts = [];
  const { sync, state } = coordinator(a, {
    read: id => id === user ? a.read() : withDatabase(b.db, () => readPendingBatch(b.db, otherUser)),
    acknowledge: (id, operations) => id === user ? a.ack(operations) : b.ack(operations),
    send: async id => {
      attempts.push(id);
      if (id === user && attempts.filter(account => account === user).length === 1)
        throw new ApiError(429, { resendAfter: 60 });
    },
  });
  await sync.trigger(user);
  sync.cancel(); state.account = otherUser; state.now = 1000;
  await sync.trigger(otherUser);
  assert.equal((await b.read()).pending, 0);
  sync.cancel(); state.account = user;
  await sync.trigger(user);
  assert.deepEqual(attempts, [user, otherUser]);
  assert.equal(sync.getSnapshot().phase, 'blocked');
  assert.equal((await a.read()).pending, 1);
  state.now = 60000; await sync.trigger(user);
  assert.deepEqual(attempts, [user, otherUser, user]);
  assert.equal((await a.read()).pending, 0);
});

test('outbox confirmation failure retains stable operations for a later action', async t => {
  const f=fixture(t); f.addSession(); const before=await f.read();
  const {sync}=coordinator(f,{acknowledge:async()=>{throw Error('disk full');}}); await sync.trigger(user);
  assert.deepEqual(await f.read(),before);
});

test('batch byte limit handles multibyte labels without discarding oversized records', async t => {
  const f=fixture(t); f.addAsset(); f.addAsset(randomUUID());
  f.sql.prepare('UPDATE assets SET asset_name=?').run('界'.repeat(100000));
  const batch=await f.read(); assert.equal(batch.operations.length,1); assert.equal(batch.pending,4);
  assert.ok(Buffer.byteLength(JSON.stringify(batch.operations),'utf8')<512*1024);
});

test('action subscription dispatches only explicit account actions and cleans up listeners',()=>{
  const ids=[]; const unsubscribe=subscribeDatabaseActions(id=>ids.push(id)); assert.deepEqual(ids,[]);
  notifyDatabaseAction(user); unsubscribe(); notifyDatabaseAction(user); assert.deepEqual(ids,[user]);
});

test('batch transport uses existing bearer route; only an empty 204 completes delivery',async t=>{
  const previous=process.env.EXPO_PUBLIC_API_URL; process.env.EXPO_PUBLIC_API_URL='http://127.0.0.1:5210';
  t.after(()=>{if(previous===undefined)delete process.env.EXPO_PUBLIC_API_URL;else process.env.EXPO_PUBLIC_API_URL=previous;});
  const requests=[]; let response=()=>new Response(null,{status:204});
  t.mock.method(globalThis,'fetch',async(url,options)=>{requests.push({url,options});return response();});
  await sendSyncBatch('opaque',randomUUID(),[],new AbortController().signal);
  assert.equal(requests[0].url,'http://127.0.0.1:5210/sync/batches'); assert.equal(requests[0].options.headers.Authorization,'Bearer opaque');
  assert.equal(JSON.parse(requests[0].options.body).version,1);
  response=()=>new Response('{}',{status:200}); await assert.rejects(sendSyncBatch('opaque',randomUUID(),[],new AbortController().signal),e=>e.code==='invalid_response');
  response=()=>new Response(JSON.stringify({code:'contract_pending'}),{status:501});
  await assert.rejects(sendSyncBatch('opaque',randomUUID(),[],new AbortController().signal),e=>e.status===501);
});

test('old queued asset snapshots always project the latest Hot DB metadata and keep operation IDs', async t => {
  const f=fixture(t); f.addAsset(); const before=await f.read();
  f.sql.prepare('UPDATE assets SET asset_name=?, updated_at=? WHERE id=?').run('Nama terbaru','2026-12-01T12:00:00.000Z',asset);
  const current=await f.read();
  assert.equal(current.operations[0].operationId,before.operations[0].operationId);
  assert.ok(current.operations.every(op=>op.action==='upsert' && op.data.assetName==='Nama terbaru'));
  assert.ok(current.operations.every(op=>op.data.updatedAt==='2026-12-01T12:00:00.000Z'));
});

test('an unacknowledged upload re-reads deletion from Hot DB on the next action', async t => {
  const f=fixture(t); f.addAsset(); const attempts=[]; let fail=true;
  const {sync}=coordinator(f,{send:async(_id,_batch,ops)=>{attempts.push(ops);if(fail)throw Error('response lost');}});
  await sync.trigger(user); f.sql.prepare('DELETE FROM assets WHERE id=?').run(asset); fail=false;
  await sync.trigger(user);
  assert.equal(attempts[0][0].action,'upsert'); assert.ok(attempts[1].every(op=>op.action==='delete'));
  assert.equal((await f.read()).pending,0);
});

test('a pending delete beyond the first batch still suppresses all older asset upserts', async t => {
  const f=fixture(t); f.addAsset();
  for(let i=0;i<105;i++)f.sql.prepare('UPDATE assets SET asset_name=? WHERE id=?').run('Nama '+i,asset);
  f.sql.prepare('DELETE FROM assets WHERE id=?').run(asset);
  const batches=[];const {sync}=coordinator(f,{send:async(_id,_batch,ops)=>batches.push(ops)});
  await sync.trigger(user);
  assert.deepEqual(batches.map(ops=>ops.length),[100,7]);
  assert.ok(batches.flat().every(op=>op.action==='delete')); assert.equal((await f.read()).pending,0);
});

test('deletion during an in-flight successful upload remains queued and is sent afterwards', async t => {
  const f=fixture(t);f.addAsset();const attempts=[];
  const {sync}=coordinator(f,{send:async(_id,_batch,ops)=>{attempts.push(ops);if(attempts.length===1)f.sql.prepare('DELETE FROM assets WHERE id=?').run(asset);}});
  await sync.trigger(user);
  assert.deepEqual(attempts.map(ops=>ops[0].action),['upsert','delete']);assert.equal((await f.read()).pending,0);
});

test('an oversized current Hot DB asset stays queued without dropping older operation IDs', async t => {
  const f=fixture(t);f.addAsset();f.sql.prepare('UPDATE assets SET asset_name=? WHERE id=?').run('界'.repeat(200000),asset);
  await assert.rejects(f.read(),/transport limit/); assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM sync_outbox').get().n,2);
});

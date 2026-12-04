const assert = require('node:assert/strict');
const fs = require('node:fs');
const { randomUUID } = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const ts = require('typescript');

const url = new URL(process.env.EXPO_PUBLIC_API_URL || 'http://invalid');
const credential = process.env.TEMANBICARA_SYNC_TEST_CREDENTIAL;
const user = process.env.TEMANBICARA_SYNC_TEST_USER;
const stamp = process.env.TEMANBICARA_SYNC_TEST_TIME;
if (!['127.0.0.1', 'localhost'].includes(url.hostname) || !credential || !user || !stamp)
  throw new Error('Run through the isolated BE ClassChecks fixture; explicit loopback URL, fixture credential/user/time are required.');

require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
const { INITIAL_SCHEMA } = require('../src/database/schema.ts');
const { readPendingBatch, acknowledgeBatch } = require('../src/sync/store.ts');
const { SyncCoordinator } = require('../src/sync/SyncCoordinator.ts');
const { sendSyncBatch } = require('../src/sync/api.ts');

async function main() {
  const sql = new DatabaseSync(':memory:');
  try {
    sql.exec('PRAGMA foreign_keys=ON'); sql.exec(INITIAL_SCHEMA);
    const db = {
      getFirstAsync: async (query, ...args) => sql.prepare(query).get(...args) ?? null,
      getAllAsync: async (query, ...args) => sql.prepare(query).all(...args),
      runAsync: async (query, ...args) => sql.prepare(query).run(...args),
      async withTransactionAsync(work) {
        sql.exec('BEGIN'); try { await work(); sql.exec('COMMIT'); } catch(error) { sql.exec('ROLLBACK'); throw error; }
      },
    };
    const session = randomUUID(), asset = randomUUID(), lostAsset = randomUUID();
    sql.prepare('INSERT INTO sessions VALUES (?, ?, ?, NULL, ?, ?)').run(session, user, stamp, stamp, stamp);
    const addAsset = id => sql.prepare(`INSERT INTO assets
      (id,asset_name,default_name,created_at,updated_at,path,source_type) VALUES (?,'Air','',?,?,'custom-images/local.jpg','custom')`).run(id,stamp,stamp);
    addAsset(asset);
    const image = { sourceType: 'custom', path: 'file:///custom-images/local.jpg' };
    for (const [kind,payload] of [
      ['asset_selected',{version:1,assetId:asset,label:'Air',image}],
      ['message_completed',{version:1,items:[{assetId:asset,label:'Air',image},{assetId:asset,label:'Air',image}]}],
    ]) sql.prepare('INSERT INTO event_logs (id,event_type,payload,created_at,updated_at,sessionid) VALUES (?,?,?,?,?,?)')
      .run(randomUUID(),kind,JSON.stringify(payload),stamp,stamp,session);
    const sent=[]; let online=false; let loseResponse=false;
    const sync = new SyncCoordinator({ account:()=>user, foreground:()=>true, online:async()=>online, now:Date.now, uuid:randomUUID,
      read:()=>readPendingBatch(db,user), acknowledge:(_user,ops)=>acknowledgeBatch(db,ops),
      send:async(_user,batch,ops,signal)=>{
        await sendSyncBatch(credential,batch,ops,signal); sent.push(ops);
        if(loseResponse){loseResponse=false;throw Error('Simulated lost response after real PostgreSQL commit');}
      },
    });
    await sync.trigger(user); assert.equal(sent.length,0); assert.equal((await readPendingBatch(db,user)).pending,4);
    online=true; await sync.trigger(user);
    assert.equal((await readPendingBatch(db,user)).pending,0); assert.equal(sent.length,1);
    await sendSyncBatch(credential,randomUUID(),sent[0],new AbortController().signal);
    assert.ok(!JSON.stringify(sent[0]).includes('custom-images'));
    sql.prepare('UPDATE assets SET asset_name=? WHERE id=?').run('Nama terbaru',asset);
    sql.prepare('DELETE FROM assets WHERE id=?').run(asset);
    await sync.trigger(user); assert.equal((await readPendingBatch(db,user)).pending,0);
    assert.ok(sent[1].every(op=>op.entity==='asset' && op.action==='delete'));
    addAsset(lostAsset); loseResponse=true;
    await sync.trigger(user); assert.equal((await readPendingBatch(db,user)).pending,1);
    sql.prepare('DELETE FROM assets WHERE id=?').run(lostAsset);
    await sync.trigger(user); assert.equal((await readPendingBatch(db,user)).pending,0);
    assert.ok(sent.at(-1).every(op=>op.action==='delete'));
    assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM event_logs WHERE received_at IS NOT NULL').get().n,0);
    process.stdout.write(JSON.stringify({session,asset,lostAsset,batches:sent.length}));
  } finally {sql.close();}
}
main().catch(error=>{process.stderr.write(String(error.stack || error));process.exitCode=1;});

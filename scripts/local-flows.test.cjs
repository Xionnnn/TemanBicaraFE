const assert = require('node:assert/strict');
const { test } = require('node:test');
const { DatabaseSync } = require('node:sqlite');
const { INITIAL_SCHEMA, MIGRATION_2, MIGRATION_3, migrateDatabase } = require('../src/database/schema.ts');
const { addWordToDictionary, changeAsset, deleteDictionary, loadCatalog, saveDictionary } = require('../src/catalog/catalogStore.ts');
const { parseMessage, readHistory } = require('../src/activity/historyStore.ts');
const { withDatabase } = require('../src/database/workQueue.ts');

const ids = Array.from({ length: 9 }, (_, n) => `${n + 1}`.repeat(8) + '-1111-4111-8111-' + `${n + 1}`.repeat(12));
const stamp = '2026-12-01T12:00:00.000Z';
const now = () => stamp;
const starter = { dictionaries: [{ id: ids[0], name: 'Awal', color: '#D9D9D9' }], dummyCards: {} };
const picture = { uri: 'file:///cache/picture.jpg', extension: '.jpg' };

function setup(t, schema = INITIAL_SCHEMA) {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  sql.exec('PRAGMA foreign_keys = ON');
  if (schema) sql.exec(schema);
  const db = {
    getFirstAsync: async (query, ...args) => sql.prepare(query).get(...args) ?? null,
    getAllAsync: async (query, ...args) => sql.prepare(query).all(...args),
    runAsync: async (query, ...args) => sql.prepare(query).run(...args),
    execAsync: async query => sql.exec(query),
    async withTransactionAsync(work) {
      sql.exec('BEGIN');
      try { await work(); sql.exec('COMMIT'); } catch (e) { sql.exec('ROLLBACK'); throw e; }
    },
    async withExclusiveTransactionAsync() { throw Error('Transaction connection has no foreign-key configuration'); },
  };
  const paths = new Map();
  const files = { copyIn: async (uri, path) => paths.set(path, uri), remove: path => paths.delete(path) };
  return { sql, db, files, paths };
}
const dictionary = (id = ids[1], overrides = {}) => ({ dictionaryId: id, name: 'Baru', color: '#ABCDEF',
  image: picture, imageId: ids[6], position: 0, ...overrides });
const word = (id, label, dictionaryId = ids[0]) => ({ kind: 'new', assetId: id, label, dictionaryId, image: picture });
const change = (assetId, overrides = {}) => ({ assetId, action: 'update', label: 'Baru', image: null, imageId: ids[7], ...overrides });
const load = db => loadCatalog(db, starter, path => 'file:///account/' + path, now);
const migrate = db => db.withTransactionAsync(() => migrateDatabase(db));
function message(sql, id, at, items, user = 'account-a', type = 'message_completed') {
  sql.prepare('INSERT OR IGNORE INTO sessions VALUES (?, ?, ?, NULL, ?, ?)').run(user, user, at, at, at);
  sql.prepare('INSERT INTO event_logs (id, event_type, payload, created_at, updated_at, sessionid) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, type, JSON.stringify({ version: 1, items }), at, at, user);
}

test('v1 migration preserves labels, memberships, files and occurrence/receipt timestamps', async t => {
  const { db, sql } = setup(t, INITIAL_SCHEMA.replace(MIGRATION_3, '').replace(MIGRATION_2, ''));
  sql.exec('PRAGMA user_version = 1');
  sql.prepare('INSERT INTO assets VALUES (?, ?, ?, ?, ?, ?, ?)').run(ids[2], 'Nama', 'Asli', stamp, stamp, 'builtin.png', 'builtin');
  sql.prepare('INSERT INTO dictionaries VALUES (?, ?, ?, ?, ?, ?)').run(ids[0], 'Tetap', stamp, stamp, 0, '#112233');
  sql.prepare('INSERT INTO assets_dictionaries VALUES (?, ?, ?)').run(ids[2], ids[0], 0);
  message(sql, 'history', stamp, [{ assetId: ids[2], label: 'Nama Lama' }]);
  sql.prepare('UPDATE event_logs SET received_at = ?').run(stamp);
  await migrate(db);
  await migrate(db);
  assert.equal(sql.prepare('PRAGMA user_version').get().user_version, 3);
  assert.equal(sql.prepare('SELECT builtin_path FROM assets').get().builtin_path, 'builtin.png');
  assert.equal(sql.prepare('SELECT received_at FROM event_logs').get().received_at, stamp);
  assert.equal(sql.prepare('SELECT display_order FROM assets_dictionaries').get().display_order, 0);
  assert.equal(JSON.parse(sql.prepare('SELECT payload FROM event_logs').get().payload).items[0].label, 'Nama Lama');
});

test('a failed migration rolls back added columns and keeps the old version and rows', async t => {
  const { db, sql } = setup(t, INITIAL_SCHEMA.replace(MIGRATION_3, '').replace(MIGRATION_2, ''));
  sql.exec("PRAGMA user_version = 1; CREATE TABLE app_metadata (key TEXT); INSERT INTO app_metadata VALUES ('keep')");
  await assert.rejects(migrate(db), /already exists/);
  assert.equal(sql.prepare('PRAGMA user_version').get().user_version, 1);
  assert.equal(sql.prepare('SELECT key FROM app_metadata').get().key, 'keep');
  assert.equal(sql.prepare('PRAGMA table_info(assets)').all().some(c => c.name === 'builtin_path'), false);
});

test('failed dictionary persistence removes its copied image and leaves tab order untouched', async t => {
  const { db, sql, files, paths } = setup(t);
  await load(db);
  sql.exec("CREATE TRIGGER fail_dictionary BEFORE INSERT ON dictionaries BEGIN SELECT RAISE(ABORT, 'write failure'); END");
  await assert.rejects(saveDictionary(db, files, dictionary(), true, now), /write failure/);
  assert.equal(paths.size, 0);
  assert.deepEqual((await load(db)).dictionaries.map(d => [d.name, d.displayOrder]), [['Awal', 0]]);
});

test('failed asset edit rolls back history enrichment, label and path together', async t => {
  const { db, sql, files, paths } = setup(t);
  await load(db);
  await addWordToDictionary(db, files, starter, word(ids[2], 'Air'), now);
  message(sql, 'history', stamp, [{ assetId: ids[2], label: 'Historis' }]);
  const payload = sql.prepare('SELECT payload FROM event_logs').get().payload;
  const path = sql.prepare('SELECT path FROM assets').get().path;
  sql.exec("CREATE TRIGGER fail_asset BEFORE UPDATE ON assets BEGIN SELECT RAISE(ABORT, 'write failure'); END");
  await assert.rejects(changeAsset(db, files, starter, change(ids[2], { image: picture }), now), /write failure/);
  assert.equal(sql.prepare('SELECT payload FROM event_logs').get().payload, payload);
  assert.equal(sql.prepare('SELECT path FROM assets').get().path, path);
  assert.deepEqual([...paths.keys()], [path]);
});

test('pre-ERD data stays untouched for online access; catalog writes and newer schemas are rejected', async t => {
  const { db, sql } = setup(t, 'CREATE TABLE assets (id TEXT, label TEXT); INSERT INTO assets VALUES (1, \'Keep\'); PRAGMA user_version = 1');
  await migrate(db);
  await assert.rejects(load(db), e => e.code === 'legacy_schema');
  assert.equal(sql.prepare('SELECT label FROM assets').get().label, 'Keep');
  assert.equal(sql.prepare('PRAGMA user_version').get().user_version, 1);
  sql.exec('PRAGMA user_version = 99');
  await assert.rejects(migrate(db), /newer/);
  assert.equal(sql.prepare('PRAGMA user_version').get().user_version, 99);
});

test('dictionary creation saves its image first and moves existing tabs down', async t => {
  const { db, sql, files, paths } = setup(t);
  await load(db);
  await saveDictionary(db, files, dictionary(ids[1], { position: 5 }), true, now);
  await saveDictionary(db, files, dictionary(ids[1], { position: 5 }), true, now);
  const catalog = await load(db);
  assert.deepEqual(catalog.dictionaries.map(d => [d.name, d.displayOrder]), [['Baru', 0], ['Awal', 1]]);
  assert.equal(paths.size, 1);
  assert.ok(catalog.dictionaries[0].imageUri.endsWith('.jpg'));
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM dictionaries').get().n, 2);
});

test('dictionary edits reorder atomically and deletion does not recreate starter tabs', async t => {
  const { db, sql, files } = setup(t);
  await load(db);
  await saveDictionary(db, files, dictionary(), true, now);
  await saveDictionary(db, files, dictionary(ids[1], { name: 'Diubah', color: '#112233', image: null, position: 1 }), false, now);
  assert.deepEqual((await load(db)).dictionaries.map(d => [d.name, d.color]), [['Awal', '#D9D9D9'], ['Diubah', '#112233']]);
  await addWordToDictionary(db, files, starter, word(ids[2], 'Tetap'), now);
  await deleteDictionary(db, ids[0]);
  await deleteDictionary(db, ids[1]);
  assert.equal((await load(db)).dictionaries.length, 0);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM assets').get().n, 1);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM assets_dictionaries').get().n, 0);
});

test('rename applies across dictionaries, while duplicate rejection rolls back the image copy', async t => {
  const { db, sql, files, paths } = setup(t);
  await load(db);
  await saveDictionary(db, files, dictionary(), true, now);
  await addWordToDictionary(db, files, starter, word(ids[2], 'Air'), now);
  await addWordToDictionary(db, files, starter, { kind: 'existing', assetId: ids[2], dictionaryId: ids[1] }, now);
  await changeAsset(db, files, starter, change(ids[2], { label: 'Minum' }), now);
  let catalog = await load(db);
  assert.equal(catalog.assetsByDictionary[ids[0]][0].name, 'Minum');
  assert.equal(catalog.assetsByDictionary[ids[1]][0].name, 'Minum');
  await addWordToDictionary(db, files, starter, word(ids[3], 'Makan'), now);
  const oldPaths = [...paths.keys()];
  await assert.rejects(changeAsset(db, files, starter, change(ids[2], { label: 'makan', image: picture }), now), e => e.code === 'duplicate_word');
  assert.deepEqual([...paths.keys()], oldPaths);
  assert.equal(sql.prepare('SELECT asset_name FROM assets WHERE id = ?').get(ids[2]).asset_name, 'Minum');
});

test('image replacement and deletion preserve historical labels, pictures and files', async t => {
  const { db, sql, files, paths } = setup(t);
  await load(db);
  await addWordToDictionary(db, files, starter, word(ids[2], 'Air'), now);
  const oldPath = sql.prepare('SELECT path FROM assets').get().path;
  message(sql, 'first', stamp, [{ assetId: ids[2], label: 'Air Lama' }, { assetId: ids[2], label: 'Air Lama' }]);
  await changeAsset(db, files, starter, change(ids[2], { label: 'Air Baru', image: picture }), now);
  let history = await readHistory(db, 'account-a', stamp);
  assert.deepEqual(history.entries[0].items.map(i => [i.label, i.image.path]), [['Air Lama', oldPath], ['Air Lama', oldPath]]);
  await changeAsset(db, files, starter, change(ids[2], { action: 'delete' }), now);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM assets').get().n, 0);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM assets_dictionaries').get().n, 0);
  assert.ok(paths.has(oldPath));
  history = await readHistory(db, 'account-a', stamp);
  assert.equal(history.entries[0].items[0].image.path, oldPath);
});

test('builtin reset restores its original path/name and rejects custom reset or builtin deletion', async t => {
  const { db, sql, files } = setup(t);
  await load(db);
  sql.prepare(`INSERT INTO assets (id, asset_name, default_name, created_at, updated_at, path, source_type, builtin_path)
    VALUES (?, 'Edit', 'Asli', ?, ?, 'changed.png', 'builtin', 'original.png')`).run(ids[2], stamp, stamp);
  await changeAsset(db, files, starter, change(ids[2], { action: 'reset' }), now);
  assert.deepEqual({ ...sql.prepare('SELECT asset_name, path FROM assets WHERE id = ?').get(ids[2]) }, { asset_name: 'Asli', path: 'original.png' });
  await assert.rejects(changeAsset(db, files, starter, change(ids[2], { action: 'delete' }), now), e => e.code === 'invalid_request');
  await addWordToDictionary(db, files, starter, word(ids[3], 'Kustom'), now);
  await assert.rejects(changeAsset(db, files, starter, change(ids[3], { action: 'reset' }), now), e => e.code === 'invalid_request');
});

test('unknown account asset IDs cannot be edited or deleted', async t => {
  const a = setup(t); const b = setup(t);
  await load(a.db); await load(b.db);
  await addWordToDictionary(a.db, a.files, starter, word(ids[2], 'Privat'), now);
  await assert.rejects(changeAsset(b.db, b.files, starter, change(ids[2]), now), e => e.code === 'missing_asset');
  assert.equal(a.sql.prepare('SELECT asset_name FROM assets').get().asset_name, 'Privat');
});

test('history restricts to this account and 72 hours, preserves order/repetition and skips invalid payloads', async t => {
  const { db, sql } = setup(t);
  const items = [{ assetId: 'a', label: 'Saya' }, { assetId: 'a', label: 'Saya' }];
  message(sql, 'old', '2026-11-28T11:59:59.999Z', items);
  message(sql, 'boundary', '2026-11-28T12:00:00.000Z', items);
  message(sql, 'new', stamp, items);
  message(sql, 'other', stamp, items, 'account-b');
  message(sql, 'selection', stamp, items, 'account-a', 'asset_selected');
  message(sql, 'invalid', stamp, [{ assetId: 'a' }]);
  const page = await readHistory(db, 'account-a', stamp);
  assert.deepEqual(page.entries.map(e => e.id), ['new', 'boundary']);
  assert.deepEqual(page.entries[0].items.map(i => i.label), ['Saya', 'Saya']);
  assert.equal(page.ignored, 1);
  assert.equal(parseMessage('{"version":2,"items":[]}'), null);
});

test('history pagination returns every event exactly once, including equal timestamps', async t => {
  const { db, sql } = setup(t);
  for (let i = 0; i < 105; i++) message(sql, String(i).padStart(3, '0'), stamp, [{ assetId: 'x', label: 'Kata' }]);
  const all = [];
  let cursor = null;
  do { const page = await readHistory(db, 'account-a', stamp, cursor); all.push(...page.entries); cursor = page.next; } while (cursor);
  assert.equal(all.length, 105);
  assert.equal(new Set(all.map(e => e.id)).size, 105);
});

test('account database work is serialized and a failed write does not poison later reads', async () => {
  const db = {};
  const order = [];
  const first = withDatabase(db, async () => { await new Promise(r => setTimeout(r, 10)); order.push('write'); throw Error('failed'); });
  const next = withDatabase(db, async () => { order.push('read'); return 7; });
  await assert.rejects(first);
  assert.equal(await next, 7);
  assert.deepEqual(order, ['write', 'read']);
});

test('catalog writes retain foreign-key enforcement on their transaction connection', async t => {
  const { db, sql, files, paths } = setup(t);
  await load(db);
  const run = db.runAsync;
  db.runAsync = async (query, ...args) => {
    if (query.includes('INSERT INTO assets_dictionaries')) args[0] = 'missing-parent';
    return run(query, ...args);
  };
  await assert.rejects(addWordToDictionary(db, files, starter, word(ids[2], 'Kata'), now), /FOREIGN KEY/);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM assets').get().n, 0);
  assert.equal(paths.size, 0);
  assert.equal(sql.prepare('PRAGMA foreign_keys').get().foreign_keys, 1);
});

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const { test } = require('node:test');
const { INITIAL_SCHEMA, MIGRATION_2, MIGRATION_3, migrateDatabase } = require('../src/database/schema.ts');
const { loadCatalog, deleteDictionary, changeAsset, addWordToDictionary } = require('../src/catalog/catalogStore.ts');
const manifest = require('../assets/pecs/catalog.json');
const starter = { dictionaries: manifest.dictionaries, dummyCards: {}, builtin: manifest };
const timestamp = '2026-12-10T08:00:00.000Z';
const now = () => timestamp;
const customId = '11111111-1111-4111-8111-111111111111';
const imageId = '22222222-2222-4222-8222-222222222222';
const sessionId = '33333333-3333-4333-8333-333333333333';
const eventId = '44444444-4444-4444-8444-444444444444';
const files = { copyIn: async () => {}, remove() {} };
const load = (db, catalog = starter) => loadCatalog(db, catalog, p => `file:///account/${p}`, now);

function setup(t, schema = INITIAL_SCHEMA) {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  sql.exec('PRAGMA foreign_keys = ON');
  sql.exec(schema);
  const db = {
    getFirstAsync: async (query, ...args) => sql.prepare(query).get(...args) ?? null,
    getAllAsync: async (query, ...args) => sql.prepare(query).all(...args),
    runAsync: async (query, ...args) => sql.prepare(query).run(...args),
    execAsync: async query => sql.exec(query),
    async withTransactionAsync(work) {
      sql.exec('BEGIN');
      try { await work(); sql.exec('COMMIT'); } catch (error) { sql.exec('ROLLBACK'); throw error; }
    },
  };
  return { sql, db };
}
function custom(sql, dictionaryId, name) {
  sql.prepare(`INSERT INTO assets (id, asset_name, default_name, created_at, updated_at, path, source_type)
    VALUES (?, ?, '', ?, ?, ?, 'custom')`).run(customId, name, timestamp, timestamp, `custom-images/${customId}.png`);
  sql.prepare('INSERT INTO assets_dictionaries VALUES (?, ?, 0)').run(customId, dictionaryId);
}
const count = (sql, table) => sql.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count;
const protectedError = error => error.code === 'protected_dictionary';

test('all 98 bundled pictures match the manifest, static registry and Cold UUID seed', () => {
  assert.equal(manifest.assets.length, 98);
  assert.equal(manifest.dictionaries.length, 14);
  assert.equal(new Set(manifest.assets.map(asset => asset.id)).size, 98);
  assert.equal(new Set(manifest.assets.map(asset => asset.name.toLowerCase())).size, 98);
  const registry = fs.readFileSync(path.resolve(__dirname, '../src/catalog/builtinImages.ts'), 'utf8');
  const seed = fs.readFileSync(path.resolve(__dirname, 'cold-db-builtin-assets.sql'), 'utf8');
  for (const dictionary of manifest.dictionaries) assert.doesNotMatch(dictionary.name, /^\d+[.\s_-]/);
  for (const asset of manifest.assets) {
    assert.match(asset.id, /^[\da-f]{8}-[\da-f]{4}-5[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/);
    assert.equal(asset.name, path.parse(asset.path).name);
    assert.ok(manifest.dictionaries.some(dictionary => dictionary.id === asset.dictionaryId));
    const bytes = fs.readFileSync(path.resolve(__dirname, '../assets/pecs', asset.path));
    const extension = path.extname(asset.path).toLowerCase();
    if (extension === '.png') {
      assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', asset.path);
    } else if (extension === '.jpg' || extension === '.jpeg') {
      assert.equal(bytes.subarray(0, 3).toString('hex'), 'ffd8ff', asset.path);
    } else if (extension === '.webp') {
      assert.equal(bytes.subarray(0, 4).toString('ascii'), 'RIFF', asset.path);
      assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WEBP', asset.path);
    } else {
      assert.fail(`Unsupported builtin image extension: ${asset.path}`);
    }
    assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256);
    assert.ok(registry.includes(`require(${JSON.stringify('../../assets/pecs/' + asset.path)})`));
    assert.ok(seed.includes(`'${asset.id}'::uuid, '${asset.name.replace(/'/g, "''")}'`));
  }
});

test('new accounts seed 13 ordered categories plus an undeletable aggregate, once, with no pending asset uploads', async t => {
  const { sql, db } = setup(t);
  const catalog = await load(db);
  assert.deepEqual(catalog.dictionaries.map(d => d.name), manifest.dictionaries.map(d => d.name));
  assert.equal(catalog.assets.length, 98);
  assert.equal(catalog.assetsByDictionary[manifest.defaultDictionaryId].length, 98);
  assert.equal(catalog.dictionaries.find(d => d.id === manifest.defaultDictionaryId).isProtected, true);
  for (const dictionary of manifest.dictionaries) {
    assert.ok(catalog.dictionaries.find(d => d.id === dictionary.id).imagePath);
    if (!dictionary.protected) assert.deepEqual(catalog.assetsByDictionary[dictionary.id].map(a => a.id),
      manifest.assets.filter(a => a.dictionaryId === dictionary.id).map(a => a.id));
  }
  const before = sql.prepare('SELECT * FROM assets ORDER BY id').all();
  await load(db);
  assert.deepEqual(sql.prepare('SELECT * FROM assets ORDER BY id').all(), before);
  assert.equal(count(sql, 'assets_dictionaries'), 196);
  assert.equal(count(sql, 'dictionaries'), 14);
  assert.equal(count(sql, 'sync_outbox'), 0);
});

test('existing account content, custom covers, order and same-word cards survive the content upgrade', async t => {
  const { sql, db } = setup(t);
  const dictionary = manifest.dictionaries.find(d => d.name === 'Kebutuhan');
  const asset = manifest.assets.find(a => a.dictionaryId === dictionary.id);
  sql.prepare(`INSERT INTO dictionaries (id, dictionary_name, created_at, updated_at, display_order, dictionary_color, dictionary_image_path)
    VALUES (?, 'Kamus Pribadi', ?, ?, 7, '#123456', 'custom-images/cover.png')`).run(dictionary.id, timestamp, timestamp);
  sql.exec("INSERT INTO app_metadata VALUES ('catalog_initialized', '1')");
  custom(sql, dictionary.id, asset.name.toUpperCase());
  const before = sql.prepare('SELECT * FROM assets WHERE id = ?').get(customId);
  const queueBefore = sql.prepare('SELECT * FROM sync_outbox').all();
  const catalog = await load(db);
  assert.deepEqual(sql.prepare('SELECT * FROM assets WHERE id = ?').get(customId), before);
  assert.deepEqual(sql.prepare('SELECT * FROM sync_outbox').all(), queueBefore);
  assert.equal(catalog.dictionaries[0].name, 'Kamus Pribadi');
  assert.equal(catalog.dictionaries[0].color, '#123456');
  assert.equal(catalog.dictionaries[0].displayOrder, 7);
  assert.equal(catalog.dictionaries[0].imagePath, 'custom-images/cover.png');
  assert.equal(catalog.assetsByDictionary[dictionary.id][0].id, customId);
  assert.ok(!catalog.assetsByDictionary[dictionary.id].some(a => a.id === asset.id));
  assert.ok(catalog.assetsByDictionary[manifest.defaultDictionaryId].some(a => a.id === asset.id));
  assert.equal(catalog.assets.length, 99);
});

test('aggregate deletion and direct custom/existing-word insertion are rejected without changing rows', async t => {
  const { sql, db } = setup(t);
  await load(db);
  await assert.rejects(deleteDictionary(db, manifest.defaultDictionaryId), protectedError);
  await assert.rejects(addWordToDictionary(db, files, starter, { kind: 'new', dictionaryId: manifest.defaultDictionaryId,
    assetId: customId, label: 'Kata Baru', image: { uri: 'file:///picked.png', extension: '.png' } }, now), protectedError);
  const category = manifest.dictionaries[0];
  await addWordToDictionary(db, files, starter, { kind: 'new', dictionaryId: category.id,
    assetId: customId, label: 'Kata Baru', image: { uri: 'file:///picked.png', extension: '.png' } }, now);
  await assert.rejects(addWordToDictionary(db, files, starter, { kind: 'existing', assetId: customId,
    dictionaryId: manifest.defaultDictionaryId, label: 'Kata Baru' }, now), protectedError);
  assert.equal((await load(db)).assetsByDictionary[manifest.defaultDictionaryId].length, 98);
  assert.equal(count(sql, 'assets'), 99);
});

test('category deletion keeps default assets and is not undone on reload or a later pack version', async t => {
  const { sql, db } = setup(t);
  await load(db);
  const id = manifest.dictionaries[0].id;
  await deleteDictionary(db, id);
  await load(db);
  const catalog = await load(db, { ...starter, builtin: { ...manifest, version: 'next-test-version' } });
  assert.ok(!catalog.dictionaries.some(d => d.id === id));
  assert.equal(catalog.assetsByDictionary[manifest.defaultDictionaryId].length, 98);
  assert.equal(count(sql, 'assets'), 98);
  assert.equal(count(sql, 'dictionaries'), 13);
  await assert.rejects(deleteDictionary(db, manifest.defaultDictionaryId), protectedError);
});

test('builtin edits, reset and activity preserve historical labels and shared UUIDs without uploading builtin metadata', async t => {
  const { sql, db } = setup(t);
  await load(db);
  const asset = manifest.assets[0];
  sql.prepare('INSERT INTO sessions (id, user_id, started_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
    .run(sessionId, 'account-a', timestamp, timestamp, timestamp);
  const payload = { version: 1, items: [{ assetId: asset.id, label: asset.name }] };
  sql.prepare(`INSERT INTO event_logs (id, event_type, payload, created_at, updated_at, sessionid)
    VALUES (?, 'message_completed', ?, ?, ?, ?)`).run(eventId, JSON.stringify(payload), timestamp, timestamp, sessionId);
  await changeAsset(db, files, starter, { assetId: asset.id, action: 'update', imageId, label: 'Nama Pribadi', image: null }, now);
  let catalog = await load(db);
  assert.equal(catalog.assetsByDictionary[asset.dictionaryId].find(a => a.id === asset.id).name, 'Nama Pribadi');
  assert.equal(catalog.assetsByDictionary[manifest.defaultDictionaryId].find(a => a.id === asset.id).name, 'Nama Pribadi');
  const recorded = JSON.parse(sql.prepare('SELECT payload FROM event_logs WHERE id = ?').get(eventId).payload);
  assert.equal(recorded.items[0].label, asset.name);
  assert.deepEqual(recorded.items[0].image, { path: asset.path, sourceType: 'builtin' });
  await changeAsset(db, files, starter, { assetId: asset.id, action: 'reset', imageId, label: '', image: null }, now);
  await assert.rejects(changeAsset(db, files, starter, { assetId: asset.id, action: 'delete', imageId, label: '', image: null }, now),
    error => error.code === 'invalid_request');
  catalog = await load(db);
  assert.equal(catalog.assets.find(a => a.id === asset.id).name, asset.name);
  assert.equal(catalog.assets.find(a => a.id === asset.id).path, asset.path);
  assert.equal(sql.prepare("SELECT COUNT(*) AS count FROM sync_outbox WHERE entity_type = 'asset'").get().count, 0);
});

test('account A personalizations never modify account B defaults', async t => {
  const a = setup(t), b = setup(t);
  await load(a.db); await load(b.db);
  const asset = manifest.assets[0];
  await changeAsset(a.db, files, starter, { assetId: asset.id, action: 'update', imageId, label: 'Hanya A', image: null }, now);
  assert.equal((await load(a.db)).assets.find(item => item.id === asset.id).name, 'Hanya A');
  assert.equal((await load(b.db)).assets.find(item => item.id === asset.id).name, asset.name);
});

test('failed seeding rolls back the complete pack and retries cleanly', async t => {
  const { sql, db } = setup(t);
  sql.exec(`CREATE TRIGGER fail_seed BEFORE INSERT ON assets WHEN NEW.id = '${manifest.assets[2].id}'
    BEGIN SELECT RAISE(ABORT, 'seed failure'); END`);
  await assert.rejects(load(db), /seed failure/);
  for (const table of ['dictionaries', 'assets', 'assets_dictionaries', 'app_metadata', 'sync_outbox']) assert.equal(count(sql, table), 0);
  sql.exec('DROP TRIGGER fail_seed');
  assert.equal((await load(db)).assets.length, 98);
});

test('supported v1 account upgrades keep existing data before applying the builtin pack', async t => {
  const { sql, db } = setup(t, INITIAL_SCHEMA.replace(MIGRATION_2, '').replace(MIGRATION_3, ''));
  sql.exec('PRAGMA user_version = 1');
  const category = manifest.dictionaries.find(d => d.legacyName === 'Aktivitas');
  sql.prepare('INSERT INTO dictionaries VALUES (?, ?, ?, ?, 0, ?)').run(category.id, 'Aktivitas', timestamp, timestamp, '#123456');
  custom(sql, category.id, 'Kata Lama');
  await db.withTransactionAsync(() => migrateDatabase(db));
  const catalog = await load(db);
  assert.equal(sql.prepare('PRAGMA user_version').get().user_version, 3);
  assert.equal(catalog.assets.length, 99);
  assert.equal(catalog.dictionaries.find(d => d.id === category.id).name, 'Kegiatan');
  assert.ok(catalog.assetsByDictionary[category.id].some(a => a.id === customId));
});

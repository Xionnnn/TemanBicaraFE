// Catalog rules and SQLite access for one account's database.
// Only type imports here, so the Node tests can load this file directly.
import type { SQLiteDatabase } from 'expo-sqlite';
import type { AssetChange, Catalog, CatalogAsset, CatalogDictionary, DictionarySave, WordRequest } from './types';

// Account operations are serialized by withDatabase; keep writes on the connection with foreign_keys enabled.
function catalogTransaction(db: SQLiteDatabase, work: (transaction: SQLiteDatabase) => Promise<void>) {
  return db.withTransactionAsync(() => work(db));
}

export type CatalogErrorCode =
  | 'missing_image'
  | 'missing_label'
  | 'duplicate_word'
  | 'missing_dictionary'
  | 'missing_asset'
  | 'protected_dictionary'
  | 'invalid_request'
  | 'legacy_schema';

export class CatalogError extends Error {
  code: CatalogErrorCode;

  constructor(code: CatalogErrorCode) {
    super(`Catalog error: ${code}`);
    this.name = 'CatalogError';
    this.code = code;
  }
}

export type StarterCatalog = {
  dictionaries: readonly { id: string; name: string; color: string; imagePath?: string;
    legacyName?: string; protected?: boolean }[];
  // Dummy cards per starter kamus ID, shown after saved cards and never stored.
  dummyCards: Readonly<Record<string, readonly CatalogAsset[]>>;
  builtin?: {
    version: string;
    defaultDictionaryId: string;
    assets: readonly { id: string; name: string; path: string; dictionaryId: string }[];
  };
};

/** File operations limited to the active account's custom-images folder. */
export type CustomImageFiles = {
  copyIn(sourceUri: string, relativePath: string): Promise<void>;
  remove(relativePath: string): void;
};

// ---- Word rules -------------------------------------------------------------

/** Two words match when they are equal after trimming, ignoring letter case. */
export function wordKey(label: string): string {
  return label.trim().toLowerCase();
}

/** The card in this kamus that already uses the word, if any. */
export function findWordInDictionary(
  cards: readonly CatalogAsset[],
  label: string,
): CatalogAsset | undefined {
  const key = wordKey(label);
  return key ? cards.find((card) => wordKey(card.name) === key) : undefined;
}

/**
 * Saved assets whose word is not in this kamus yet and contains the typed text.
 * Assets with the same name are all listed. An exact match comes first; empty text lists all.
 */
export function findWordSuggestions(
  assets: readonly CatalogAsset[],
  cards: readonly CatalogAsset[],
  typed: string,
): CatalogAsset[] {
  // By word, not ID: a copy of "Makan" here has a new ID but still blocks another "Makan".
  const usedWords = new Set(cards.map((card) => wordKey(card.name)));
  const key = wordKey(typed);
  return assets
    .filter((asset) => !usedWords.has(wordKey(asset.name)) && wordKey(asset.name).includes(key))
    .sort((a, b) => Number(wordKey(b.name) === key) - Number(wordKey(a.name) === key)
      || a.name.localeCompare(b.name));
}

/** Names of the kamus that hold each saved asset, in tab order. Dummy cards are skipped. */
export function dictionaryNamesByAsset(catalog: Catalog): Map<string, string[]> {
  const names = new Map<string, string[]>();
  for (const dictionary of catalog.dictionaries) {
    for (const card of catalog.assetsByDictionary[dictionary.id] ?? []) {
      if (card.dummy) continue;
      names.set(card.id, [...(names.get(card.id) ?? []), dictionary.name]);
    }
  }
  return names;
}

// ---- Image paths ------------------------------------------------------------

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CUSTOM_IMAGE_PATH = /^custom-images\/[0-9a-f-]{36}\.[a-z0-9]{1,5}$/;
const EXTENSIONS = new Set(['.jpg', '.png', '.webp', '.gif', '.heic', '.heif', '.bmp']);
const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/heic': '.heic',
  'image/heif': '.heif',
  'image/bmp': '.bmp',
};

/** File extension for a picked image, from its file name or MIME type. */
export function imageExtension(uri: string, mimeType?: string | null): string {
  const name = uri.split(/[?#]/)[0].split('/').pop() ?? '';
  const dot = name.lastIndexOf('.');
  const fromName = dot >= 0 ? name.slice(dot).toLowerCase().replace('.jpeg', '.jpg') : '';
  if (EXTENSIONS.has(fromName)) return fromName;
  return MIME_EXTENSIONS[(mimeType ?? '').toLowerCase()] ?? '.jpg';
}

/** Stored path of a custom image, relative to the account's profile directory. */
export function customImagePath(assetId: string, extension: string): string {
  const safeExtension = EXTENSIONS.has(extension) ? extension : '.jpg';
  return `custom-images/${assetId.toLowerCase()}${safeExtension}`;
}

export function isCustomImagePath(path: string): boolean {
  return CUSTOM_IMAGE_PATH.test(path);
}

// ---- Loading ----------------------------------------------------------------

type DictionaryRow = {
  id: string;
  dictionary_name: string;
  dictionary_color: string;
  display_order: number;
  dictionary_image_path: string | null;
  is_protected: number;
};
type AssetRow = {
  id: string;
  asset_name: string;
  default_name: string;
  path: string;
  source_type: 'builtin' | 'custom';
};
type LinkRow = { assetsid: string; dictionariesid: string };

// Columns of the latest Hot ERD that this feature reads or writes.
const REQUIRED_COLUMNS: Record<string, readonly string[]> = {
  assets: ['id', 'asset_name', 'default_name', 'created_at', 'updated_at', 'path', 'source_type'],
  dictionaries: ['id', 'dictionary_name', 'created_at', 'updated_at', 'display_order', 'dictionary_color'],
  assets_dictionaries: ['assetsid', 'dictionariesid', 'display_order'],
};

/** Databases created before the October 27 schema update cannot be used yet. */
async function assertCurrentSchema(db: SQLiteDatabase): Promise<void> {
  for (const [table, columns] of Object.entries(REQUIRED_COLUMNS)) {
    // `table` comes from the constant above, never from input.
    const rows = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
    const present = new Set(rows.map((row) => row.name));
    if (!columns.every((column) => present.has(column))) throw new CatalogError('legacy_schema');
  }
}

/** Adds the starter kamus once, while the account has no kamus at all. */
async function ensureStarterDictionaries(
  db: SQLiteDatabase,
  starter: StarterCatalog,
  now: () => string,
): Promise<void> {
  if (starter.builtin) return;
  if (await db.getFirstAsync("SELECT value FROM app_metadata WHERE key = 'catalog_initialized'")) return;
  await catalogTransaction(db, async (txn) => {
    if (await txn.getFirstAsync("SELECT value FROM app_metadata WHERE key = 'catalog_initialized'")) return;
    const count = (await txn.getFirstAsync<{ count: number }>('SELECT COUNT(*) AS count FROM dictionaries'))?.count ?? 0;
    const timestamp = now();
    for (const [index, dictionary] of (count === 0 ? starter.dictionaries : []).entries()) {
      await txn.runAsync(
        `INSERT INTO dictionaries
         (id, dictionary_name, created_at, updated_at, display_order, dictionary_color)
         VALUES (?, ?, ?, ?, ?, ?)`,
        dictionary.id, dictionary.name, timestamp, timestamp, index, dictionary.color,
      );
    }
    await txn.runAsync("INSERT INTO app_metadata (key, value) VALUES ('catalog_initialized', '1')");
  });
}

async function ensureBuiltinCatalog(db: SQLiteDatabase, starter: StarterCatalog, now: () => string): Promise<void> {
  const pack = starter.builtin;
  if (!pack) return;
  const versionKey = 'builtin_catalog_version';
  if ((await db.getFirstAsync<{ value: string }>('SELECT value FROM app_metadata WHERE key = ?', versionKey))?.value === pack.version) return;
  await catalogTransaction(db, async txn => {
    if ((await txn.getFirstAsync<{ value: string }>('SELECT value FROM app_metadata WHERE key = ?', versionKey))?.value === pack.version) return;
    const timestamp = now();
    for (const dictionary of starter.dictionaries) {
      const key = `builtin_dictionary:${dictionary.id}`;
      const seeded = await txn.getFirstAsync('SELECT value FROM app_metadata WHERE key = ?', key);
      const existing = await txn.getFirstAsync<{ id: string }>('SELECT id FROM dictionaries WHERE id = ?', dictionary.id);
      // A deleted category stays deleted on later content updates. The aggregate is permanent.
      if (!existing && (!seeded || dictionary.protected)) {
        const last = await txn.getFirstAsync<{ position: number }>('SELECT COALESCE(MAX(display_order), -1) + 1 AS position FROM dictionaries');
        await txn.runAsync(`INSERT INTO dictionaries
          (id, dictionary_name, created_at, updated_at, display_order, dictionary_color, dictionary_image_path)
          VALUES (?, ?, ?, ?, ?, ?, ?)`, dictionary.id, dictionary.name, timestamp, timestamp,
          last?.position ?? 0, dictionary.color, dictionary.imagePath ?? null);
      } else if (existing && !seeded) {
        await txn.runAsync(`UPDATE dictionaries SET dictionary_image_path = COALESCE(dictionary_image_path, ?),
          dictionary_name = CASE WHEN dictionary_name = ? THEN ? ELSE dictionary_name END WHERE id = ?`,
          dictionary.imagePath ?? null, dictionary.legacyName ?? dictionary.name, dictionary.name, dictionary.id);
      }
      await txn.runAsync('INSERT OR IGNORE INTO app_metadata (key, value) VALUES (?, ?)', key, '1');
      if (dictionary.protected) await txn.runAsync(
        'INSERT OR REPLACE INTO app_metadata (key, value) VALUES (?, ?)', `protected_dictionary:${dictionary.id}`, '1');
    }
    const available = new Set((await txn.getAllAsync<{ id: string }>('SELECT id FROM dictionaries')).map(row => row.id));
    for (const asset of pack.assets) {
      const existing = await txn.getFirstAsync<{ source_type: string }>('SELECT source_type FROM assets WHERE id = ?', asset.id);
      if (existing && existing.source_type !== 'builtin') throw new CatalogError('invalid_request');
      await txn.runAsync(`INSERT INTO assets
        (id, asset_name, default_name, created_at, updated_at, path, source_type, builtin_path)
        VALUES (?, ?, ?, ?, ?, ?, 'builtin', ?) ON CONFLICT (id) DO NOTHING`,
        asset.id, asset.name, asset.name, timestamp, timestamp, asset.path, asset.path);
      for (const dictionaryId of [asset.dictionaryId, pack.defaultDictionaryId]) {
        if (!available.has(dictionaryId)) continue;
        const linked = await txn.getFirstAsync('SELECT assetsid FROM assets_dictionaries WHERE assetsid = ? AND dictionariesid = ?', asset.id, dictionaryId);
        if (linked) continue;
        // Keep a user's same-word card in its category. The builtin remains available in asset default.
        const labels = await txn.getAllAsync<{ asset_name: string }>(`SELECT a.asset_name FROM assets a
          JOIN assets_dictionaries ad ON ad.assetsid = a.id WHERE ad.dictionariesid = ?`, dictionaryId);
        const current = await txn.getFirstAsync<{ asset_name: string }>('SELECT asset_name FROM assets WHERE id = ?', asset.id);
        if (dictionaryId !== pack.defaultDictionaryId && labels.some(row => wordKey(row.asset_name) === wordKey(current!.asset_name))) continue;
        const last = await txn.getFirstAsync<{ position: number }>(
          'SELECT COALESCE(MAX(display_order), -1) + 1 AS position FROM assets_dictionaries WHERE dictionariesid = ?', dictionaryId);
        await txn.runAsync('INSERT INTO assets_dictionaries (assetsid, dictionariesid, display_order) VALUES (?, ?, ?)',
          asset.id, dictionaryId, last?.position ?? 0);
      }
    }
    await txn.runAsync('INSERT OR REPLACE INTO app_metadata (key, value) VALUES (?, ?)', versionKey, pack.version);
    await txn.runAsync("INSERT OR IGNORE INTO app_metadata (key, value) VALUES ('catalog_initialized', '1')");
  });
}

async function assertEditableDictionary(db: SQLiteDatabase, dictionaryId: string): Promise<void> {
  if (await db.getFirstAsync('SELECT value FROM app_metadata WHERE key = ?', `protected_dictionary:${dictionaryId}`))
    throw new CatalogError('protected_dictionary');
}

export async function loadCatalog(
  db: SQLiteDatabase,
  starter: StarterCatalog,
  resolveImageUri: (path: string) => string | undefined,
  now: () => string,
): Promise<Catalog> {
  await assertCurrentSchema(db);
  await ensureStarterDictionaries(db, starter, now);
  await ensureBuiltinCatalog(db, starter, now);

  const dictionaryRows = await db.getAllAsync<DictionaryRow>(
    `SELECT id, dictionary_name, dictionary_color, display_order, dictionary_image_path,
       EXISTS(SELECT 1 FROM app_metadata WHERE key = 'protected_dictionary:' || dictionaries.id) AS is_protected
     FROM dictionaries ORDER BY display_order, created_at, id`,
  );
  const assetRows = await db.getAllAsync<AssetRow>(
    `SELECT id, asset_name, default_name, path, source_type
     FROM assets ORDER BY created_at DESC, id`,
  );
  const linkRows = await db.getAllAsync<LinkRow>(
    `SELECT assetsid, dictionariesid
     FROM assets_dictionaries ORDER BY dictionariesid, display_order, assetsid`,
  );

  const assets: CatalogAsset[] = assetRows.map((row) => ({
    id: row.id,
    name: row.asset_name,
    defaultName: row.default_name,
    sourceType: row.source_type,
    path: row.path,
    imageUri: isCustomImagePath(row.path)
      ? resolveImageUri(row.path) : undefined,
  }));
  const assetsById = new Map(assets.map((asset) => [asset.id, asset]));

  const dictionaries: CatalogDictionary[] = dictionaryRows.map((row) => ({
    id: row.id,
    name: row.dictionary_name,
    color: row.dictionary_color,
    displayOrder: row.display_order,
    imagePath: row.dictionary_image_path ?? undefined,
    imageUri: row.dictionary_image_path ? resolveImageUri(row.dictionary_image_path) : undefined,
    isProtected: !!row.is_protected,
  }));
  const assetsByDictionary: Catalog['assetsByDictionary'] = {};
  for (const dictionary of dictionaries) assetsByDictionary[dictionary.id] = [];
  for (const link of linkRows) {
    const asset = assetsById.get(link.assetsid);
    if (asset) assetsByDictionary[link.dictionariesid]?.push(asset);
  }
  for (const dictionary of dictionaries) {
    assetsByDictionary[dictionary.id].push(...(starter.dummyCards[dictionary.id] ?? []));
  }

  return { dictionaries, assetsByDictionary, assets };
}

// ---- Saving -----------------------------------------------------------------

/** Rejects a word that this kamus already shows, as a saved or a dummy card. */
async function assertWordFree(
  db: SQLiteDatabase,
  starter: StarterCatalog,
  dictionaryId: string,
  label: string,
): Promise<void> {
  const dictionary = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM dictionaries WHERE id = ?', dictionaryId,
  );
  if (!dictionary) throw new CatalogError('missing_dictionary');
  await assertEditableDictionary(db, dictionaryId);

  const rows = await db.getAllAsync<{ asset_name: string }>(
    `SELECT a.asset_name FROM assets_dictionaries AS ad
     JOIN assets AS a ON a.id = ad.assetsid
     WHERE ad.dictionariesid = ?`,
    dictionaryId,
  );
  const names = [
    ...rows.map((row) => row.asset_name),
    ...(starter.dummyCards[dictionaryId] ?? []).map((card) => card.name),
  ];
  const key = wordKey(label);
  if (names.some((name) => wordKey(name) === key)) throw new CatalogError('duplicate_word');
}

/** Puts the asset first in the kamus and moves the other cards down one place. */
async function linkFirst(db: SQLiteDatabase, assetId: string, dictionaryId: string): Promise<void> {
  await db.runAsync(
    'UPDATE assets_dictionaries SET display_order = display_order + 1 WHERE dictionariesid = ?',
    dictionaryId,
  );
  await db.runAsync(
    'INSERT INTO assets_dictionaries (assetsid, dictionariesid, display_order) VALUES (?, ?, 0)',
    assetId, dictionaryId,
  );
}

/** Deletes an image copied by a failed attempt, unless an asset row uses it. */
async function removeUnsavedImage(
  db: SQLiteDatabase,
  files: CustomImageFiles,
  assetId: string,
  path: string,
): Promise<void> {
  try {
    const saved = await db.getFirstAsync<{ id: string }>('SELECT id FROM assets WHERE id = ?', assetId);
    if (!saved) files.remove(path);
  } catch {
    // If the database cannot confirm, keep the file. An unused file is safer than a missing one.
  }
}

async function createWord(
  db: SQLiteDatabase,
  files: CustomImageFiles,
  starter: StarterCatalog,
  request: Extract<WordRequest, { kind: 'new' }>,
  now: () => string,
): Promise<{ label: string }> {
  const label = request.label.trim();
  if (!label) throw new CatalogError('missing_label');
  if (!request.image) throw new CatalogError('missing_image');
  if (!UUID.test(request.assetId)) throw new CatalogError('invalid_request');

  // The form keeps one ID across retries. If an earlier attempt committed, it is already saved.
  const saved = await db.getFirstAsync<{ asset_name: string }>(
    'SELECT asset_name FROM assets WHERE id = ?', request.assetId,
  );
  if (saved) return { label: saved.asset_name };

  await assertWordFree(db, starter, request.dictionaryId, label);

  // The path uses the new asset ID, so it cannot belong to another asset.
  const path = customImagePath(request.assetId, request.image.extension);
  try {
    await files.copyIn(request.image.uri, path);
    await catalogTransaction(db, async (txn) => {
      // Checked again here: another save may have added the word since the first check.
      await assertWordFree(txn, starter, request.dictionaryId, label);
      const timestamp = now();
      await txn.runAsync(
        `INSERT INTO assets
         (id, asset_name, default_name, created_at, updated_at, path, source_type)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        request.assetId, label, '', timestamp, timestamp, path, 'custom',
      );
      await linkFirst(txn, request.assetId, request.dictionaryId);
    });
  } catch (error) {
    await removeUnsavedImage(db, files, request.assetId, path);
    throw error;
  }
  return { label };
}

async function linkExistingWord(
  db: SQLiteDatabase,
  starter: StarterCatalog,
  request: Extract<WordRequest, { kind: 'existing' }>,
): Promise<{ label: string }> {
  let label = '';
  await catalogTransaction(db, async (txn) => {
    // Looked up in this account's database only, so another account's ID is not found.
    const asset = await txn.getFirstAsync<{ asset_name: string }>(
      'SELECT asset_name FROM assets WHERE id = ?', request.assetId,
    );
    if (!asset) throw new CatalogError('missing_asset');
    label = asset.asset_name;
    // Also covers an asset that is already linked, since its own name is in the kamus.
    await assertWordFree(txn, starter, request.dictionaryId, asset.asset_name);
    await linkFirst(txn, request.assetId, request.dictionaryId);
  });
  return { label };
}

/**
 * Puts a word first in a kamus: a saved asset gets only a new membership, while a
 * new word is stored as a custom asset with its picked image copied in first.
 */
export function addWordToDictionary(
  db: SQLiteDatabase,
  files: CustomImageFiles,
  starter: StarterCatalog,
  request: WordRequest,
  now: () => string,
): Promise<{ label: string }> {
  return request.kind === 'existing'
    ? linkExistingWord(db, starter, request)
    : createWord(db, files, starter, request, now);
}

async function compactOrder(db: SQLiteDatabase, dictionaryId?: string): Promise<void> {
  if (dictionaryId) {
    const rows = await db.getAllAsync<{ assetsid: string }>(
      'SELECT assetsid FROM assets_dictionaries WHERE dictionariesid = ? ORDER BY display_order, assetsid', dictionaryId);
    for (const [index, row] of rows.entries()) await db.runAsync(
      'UPDATE assets_dictionaries SET display_order = ? WHERE dictionariesid = ? AND assetsid = ?', index, dictionaryId, row.assetsid);
  } else {
    const rows = await db.getAllAsync<{ id: string }>('SELECT id FROM dictionaries ORDER BY display_order, created_at, id');
    for (const [index, row] of rows.entries()) await db.runAsync('UPDATE dictionaries SET display_order = ? WHERE id = ?', index, row.id);
  }
}

async function discardUnreferencedImage(db: SQLiteDatabase, files: CustomImageFiles, path: string) {
  try {
    const row = await db.getFirstAsync(`SELECT id FROM assets WHERE path = ?
      UNION ALL SELECT id FROM dictionaries WHERE dictionary_image_path = ? LIMIT 1`, path, path);
    if (!row) files.remove(path);
  } catch { /* Keep the file when persistence cannot be checked. */ }
}

export async function saveDictionary(db: SQLiteDatabase, files: CustomImageFiles, request: DictionarySave,
  create: boolean, now: () => string): Promise<void> {
  if (!request.name.trim()) throw new CatalogError('missing_label');
  if (!/^#[\da-f]{6}$/i.test(request.color) || !UUID.test(request.dictionaryId)
    || !UUID.test(request.imageId) || !Number.isInteger(request.position) || request.position < 0)
    throw new CatalogError('invalid_request');
  if (create && !request.image) throw new CatalogError('missing_image');
  if (create && await db.getFirstAsync('SELECT id FROM dictionaries WHERE id = ?', request.dictionaryId)) return;
  const path = request.image ? customImagePath(request.imageId, request.image.extension) : null;
  try {
    if (path && request.image) await files.copyIn(request.image.uri, path);
    await catalogTransaction(db, async txn => {
      const existing = await txn.getFirstAsync<{ id: string }>('SELECT id FROM dictionaries WHERE id = ?', request.dictionaryId);
      if (create && existing) return;
      if (!create && !existing) throw new CatalogError('missing_dictionary');
      const rows = await txn.getAllAsync<{ id: string }>('SELECT id FROM dictionaries ORDER BY display_order, created_at, id');
      const ids = rows.map(row => row.id).filter(id => id !== request.dictionaryId);
      ids.splice(create ? 0 : Math.min(request.position, ids.length), 0, request.dictionaryId);
      const timestamp = now();
      if (create) await txn.runAsync(`INSERT INTO dictionaries
        (id, dictionary_name, dictionary_color, display_order, dictionary_image_path, created_at, updated_at)
        VALUES (?, ?, ?, 0, ?, ?, ?)`, request.dictionaryId, request.name.trim(), request.color.toUpperCase(), path, timestamp, timestamp);
      else await txn.runAsync(`UPDATE dictionaries SET dictionary_name = ?, dictionary_color = ?,
        dictionary_image_path = COALESCE(?, dictionary_image_path), updated_at = ? WHERE id = ?`,
        request.name.trim(), request.color.toUpperCase(), path, timestamp, request.dictionaryId);
      for (const [index, id] of ids.entries()) await txn.runAsync(
        'UPDATE dictionaries SET display_order = ?, updated_at = ? WHERE id = ?', index, timestamp, id);
    });
  } catch (error) {
    if (path) await discardUnreferencedImage(db, files, path);
    throw error;
  }
}

export async function deleteDictionary(db: SQLiteDatabase, dictionaryId: string): Promise<void> {
  await catalogTransaction(db, async txn => {
    await assertEditableDictionary(txn, dictionaryId);
    await txn.runAsync('DELETE FROM assets_dictionaries WHERE dictionariesid = ?', dictionaryId);
    await txn.runAsync('DELETE FROM dictionaries WHERE id = ?', dictionaryId);
    await compactOrder(txn);
    await txn.runAsync("INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('catalog_initialized', '1')");
  });
}

async function preserveHistoryPictures(db: SQLiteDatabase, asset: AssetRow, timestamp: string) {
  const rows = await db.getAllAsync<{ id: string; payload: string }>(
    "SELECT id, payload FROM event_logs WHERE event_type = 'message_completed'");
  for (const row of rows) {
    let payload;
    try { payload = JSON.parse(row.payload); } catch { continue; }
    if (payload?.version !== 1 || !Array.isArray(payload.items)) continue;
    let changed = false;
    for (const item of payload.items) {
      if (item && item.assetId === asset.id && !item.image) {
        item.image = { path: asset.path, sourceType: asset.source_type };
        changed = true;
      }
    }
    if (changed) await db.runAsync('UPDATE event_logs SET payload = ?, updated_at = ? WHERE id = ?', JSON.stringify(payload), timestamp, row.id);
  }
}

export async function changeAsset(db: SQLiteDatabase, files: CustomImageFiles, starter: StarterCatalog,
  request: AssetChange, now: () => string): Promise<void> {
  if (request.action === 'update' && !request.label.trim()) throw new CatalogError('missing_label');
  if (!UUID.test(request.imageId)) throw new CatalogError('invalid_request');
  const path = request.action === 'update' && request.image ? customImagePath(request.imageId, request.image.extension) : null;
  try {
    if (path && request.image) await files.copyIn(request.image.uri, path);
    await catalogTransaction(db, async txn => {
      const asset = await txn.getFirstAsync<AssetRow & { builtin_path: string | null }>('SELECT * FROM assets WHERE id = ?', request.assetId);
      if (!asset) throw new CatalogError('missing_asset');
      if (request.action === 'reset' && asset.source_type !== 'builtin') throw new CatalogError('invalid_request');
      if (request.action === 'delete' && asset.source_type !== 'custom') throw new CatalogError('invalid_request');
      const links = await txn.getAllAsync<{ dictionariesid: string }>('SELECT dictionariesid FROM assets_dictionaries WHERE assetsid = ?', asset.id);
      const label = request.action === 'reset' ? asset.default_name : request.label.trim();
      if (request.action !== 'delete') {
        if (!label) throw new CatalogError('missing_label');
        for (const link of links) {
          const others = await txn.getAllAsync<{ asset_name: string }>(`SELECT a.asset_name FROM assets a
            JOIN assets_dictionaries ad ON ad.assetsid = a.id WHERE ad.dictionariesid = ? AND a.id <> ?`, link.dictionariesid, asset.id);
          if (others.some(other => wordKey(other.asset_name) === wordKey(label))
            || (starter.dummyCards[link.dictionariesid] ?? []).some(card => wordKey(card.name) === wordKey(label)))
            throw new CatalogError('duplicate_word');
        }
      }
      const timestamp = now();
      await preserveHistoryPictures(txn, asset, timestamp);
      if (request.action === 'delete') {
        await txn.runAsync('DELETE FROM assets_dictionaries WHERE assetsid = ?', asset.id);
        await txn.runAsync('DELETE FROM assets WHERE id = ?', asset.id);
        for (const link of links) await compactOrder(txn, link.dictionariesid);
      } else {
        const nextPath = request.action === 'reset' ? asset.builtin_path : path ?? asset.path;
        if (!nextPath) throw new CatalogError('invalid_request');
        await txn.runAsync('UPDATE assets SET asset_name = ?, path = ?, updated_at = ? WHERE id = ?', label, nextPath, timestamp, asset.id);
      }
    });
  } catch (error) {
    if (path) await discardUnreferencedImage(db, files, path);
    throw error;
  }
}

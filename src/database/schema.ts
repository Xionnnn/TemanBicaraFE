import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_VERSION = 3;

export const MIGRATION_2 = `
  ALTER TABLE dictionaries ADD COLUMN dictionary_image_path TEXT;
  ALTER TABLE assets ADD COLUMN builtin_path TEXT;
  UPDATE assets SET builtin_path = path WHERE source_type = 'builtin';
  CREATE TABLE app_metadata (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
`;

const trackedTables = [
  { table: 'sessions', entity: 'session', fields: ['id', 'user_id', 'started_at', 'ended_at', 'created_at', 'updated_at'],
    payload: (row: string) => `json_object('id', ${row}.id, 'userId', ${row}.user_id, 'startedAt', ${row}.started_at,
      'endedAt', ${row}.ended_at, 'createdAt', ${row}.created_at, 'updatedAt', ${row}.updated_at)` },
  { table: 'event_logs', entity: 'event', fields: ['id', 'event_type', 'payload', 'created_at', 'updated_at', 'sessionid'],
    payload: (row: string) => `json_object('id', ${row}.id, 'userId', (SELECT user_id FROM sessions WHERE id = ${row}.sessionid),
      'eventType', ${row}.event_type, 'payload', json(${row}.payload), 'createdAt', ${row}.created_at,
      'updatedAt', ${row}.updated_at, 'sessionId', ${row}.sessionid)` },
  { table: 'assets', entity: 'asset', fields: ['id', 'asset_name', 'default_name', 'source_type', 'created_at', 'updated_at'],
    payload: (row: string) => `json_object('id', ${row}.id, 'assetName', ${row}.asset_name, 'defaultName', ${row}.default_name,
      'sourceType', ${row}.source_type, 'createdAt', ${row}.created_at, 'updatedAt', ${row}.updated_at)` },
];

export const MIGRATION_3 = `
  CREATE TABLE sync_outbox (
    sequence INTEGER PRIMARY KEY AUTOINCREMENT,
    operation_id TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(16)))),
    entity_type TEXT NOT NULL CHECK (entity_type IN ('session', 'event', 'asset')),
    entity_id TEXT NOT NULL,
    operation TEXT NOT NULL CHECK (operation IN ('upsert', 'delete')),
    payload TEXT NOT NULL CHECK (json_valid(payload)),
    enqueued_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
` + trackedTables.map(({ table, entity, fields, payload }) => `
  CREATE TRIGGER sync_${table}_insert AFTER INSERT ON ${table}
  ${entity === 'asset' ? "WHEN NEW.source_type = 'custom'" : ''}
  BEGIN INSERT INTO sync_outbox (entity_type, entity_id, operation, payload)
    VALUES ('${entity}', NEW.id, 'upsert', ${payload('NEW')}); END;
  CREATE TRIGGER sync_${table}_update AFTER UPDATE OF ${fields.join(', ')} ON ${table}
  WHEN ${entity === 'asset' ? "NEW.source_type = 'custom' AND " : ''}(${fields.map(field => `NEW.${field} IS NOT OLD.${field}`).join(' OR ')})
  BEGIN INSERT INTO sync_outbox (entity_type, entity_id, operation, payload)
    VALUES ('${entity}', NEW.id, 'upsert', ${payload('NEW')}); END;
  INSERT INTO sync_outbox (entity_type, entity_id, operation, payload)
    SELECT '${entity}', saved.id, 'upsert', ${payload('saved')} FROM ${table} saved
    ${entity === 'asset' ? "WHERE saved.source_type = 'custom'" : ''};
`).join('') + `
  CREATE TRIGGER sync_assets_delete AFTER DELETE ON assets WHEN OLD.source_type = 'custom'
  BEGIN INSERT INTO sync_outbox (entity_type, entity_id, operation, payload)
    VALUES ('asset', OLD.id, 'delete', ${trackedTables[2].payload('OLD')}); END;
`;

export const INITIAL_SCHEMA = `
  CREATE TABLE sessions (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    started_at TEXT NOT NULL,
    ended_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE event_logs (
    id TEXT PRIMARY KEY NOT NULL,
    event_type TEXT NOT NULL
      CHECK (event_type IN ('asset_selected', 'message_completed')),
    payload TEXT NOT NULL CHECK (json_valid(payload)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    received_at TEXT,
    sessionid TEXT NOT NULL REFERENCES sessions(id)
  );

  CREATE TABLE assets (
    id TEXT PRIMARY KEY NOT NULL,
    asset_name TEXT NOT NULL,
    default_name TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    path TEXT NOT NULL,
    source_type TEXT NOT NULL CHECK (source_type IN ('builtin', 'custom'))
  );

  CREATE TABLE dictionaries (
    id TEXT PRIMARY KEY NOT NULL,
    dictionary_name TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    display_order INTEGER NOT NULL CHECK (display_order >= 0),
    dictionary_color TEXT NOT NULL
  );

  CREATE TABLE assets_dictionaries (
    assetsid TEXT NOT NULL REFERENCES assets(id),
    dictionariesid TEXT NOT NULL REFERENCES dictionaries(id),
    display_order INTEGER NOT NULL CHECK (display_order >= 0),
    PRIMARY KEY (assetsid, dictionariesid)
  );

  CREATE INDEX event_logs_session_created
    ON event_logs(sessionid, created_at);
  CREATE INDEX assets_dictionaries_dictionary_display_order
    ON assets_dictionaries(dictionariesid, display_order);
` + MIGRATION_2 + MIGRATION_3;

export async function migrateDatabase(transaction: SQLiteDatabase): Promise<void> {
  const version = (await transaction.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version ?? 0;
  if (version > DATABASE_VERSION) throw new Error('This database was created by a newer version of TemanBicara.');
  if (version === DATABASE_VERSION) return;
  if (version === 0) await transaction.execAsync(INITIAL_SCHEMA);
  else {
    if (version < 2) {
      const columns = await transaction.getAllAsync<{ name: string }>('PRAGMA table_info(assets)');
      // Keep pre-ERD accounts open for online features; the catalog's schema guard rejects their legacy labels.
      if (!columns.some(column => column.name === 'default_name')) return;
      await transaction.execAsync(MIGRATION_2);
    }
    await transaction.execAsync(MIGRATION_3);
  }
  await transaction.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}

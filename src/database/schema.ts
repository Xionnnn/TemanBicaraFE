import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_VERSION = 2;

export const MIGRATION_2 = `
  ALTER TABLE dictionaries ADD COLUMN dictionary_image_path TEXT;
  ALTER TABLE assets ADD COLUMN builtin_path TEXT;
  UPDATE assets SET builtin_path = path WHERE source_type = 'builtin';
  CREATE TABLE app_metadata (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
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
` + MIGRATION_2;

export async function migrateDatabase(transaction: SQLiteDatabase): Promise<void> {
  const version = (await transaction.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version ?? 0;
  if (version > DATABASE_VERSION) throw new Error('This database was created by a newer version of TemanBicara.');
  if (version === DATABASE_VERSION) return;
  if (version === 0) await transaction.execAsync(INITIAL_SCHEMA);
  else {
    const columns = await transaction.getAllAsync<{ name: string }>('PRAGMA table_info(assets)');
    // Keep pre-ERD accounts open for online features; the catalog's schema guard rejects their legacy labels.
    if (!columns.some(column => column.name === 'default_name')) return;
    await transaction.execAsync(MIGRATION_2);
  }
  await transaction.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}

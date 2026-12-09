import type { SQLiteDatabase } from 'expo-sqlite';

const key = 'speech.voice.v1';

export async function readVoicePreference(db: SQLiteDatabase): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM app_metadata WHERE key = ?', key);
  return row?.value || null;
}

export async function saveVoicePreference(db: SQLiteDatabase, identifier: string): Promise<void> {
  if (!identifier.trim()) throw new Error('Voice identifier is required.');
  await db.runAsync('INSERT OR REPLACE INTO app_metadata (key, value) VALUES (?, ?)', key, identifier);
}

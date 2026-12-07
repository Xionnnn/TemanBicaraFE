import type { SQLiteDatabase } from 'expo-sqlite';
import type { HistoryItem } from './historyStore';

export type ActivitySession = { id: string; userId: string; startedAt: string };
const signatureKey = (sessionId: string) => `activity.last_message:${sessionId}`;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function requireTime(value: string) {
  if (!Number.isFinite(Date.parse(value))) throw new Error('Invalid activity timestamp.');
}

function requireSession(session: ActivitySession) {
  if (!uuid.test(session.id) || !uuid.test(session.userId)) throw new Error('Invalid activity identity.');
  requireTime(session.startedAt);
}

function requireItems(items: readonly HistoryItem[]) {
  if (!items.length || items.some(item => !uuid.test(item.assetId) || !item.label.trim()
    || (item.image && (!item.image.path || !['builtin', 'custom'].includes(item.image.sourceType)))))
    throw new Error('Invalid activity items.');
}

async function closeSessions(db: SQLiteDatabase, userId: string, endedAt?: string) {
  const open = await db.getAllAsync<{ id: string; updated_at: string }>(
    'SELECT id, updated_at FROM sessions WHERE user_id = ? AND ended_at IS NULL', userId);
  for (const session of open) {
    const end = endedAt && Date.parse(endedAt) > Date.parse(session.updated_at) ? endedAt : session.updated_at;
    await db.runAsync('UPDATE sessions SET ended_at = ?, updated_at = ? WHERE id = ? AND user_id = ?', end, end, session.id, userId);
    await db.runAsync('DELETE FROM app_metadata WHERE key = ?', signatureKey(session.id));
  }
}

async function ensureSession(db: SQLiteDatabase, session: ActivitySession) {
  await db.getFirstAsync('SELECT key FROM app_metadata LIMIT 1');
  const current = await db.getFirstAsync<{ user_id: string; ended_at: string | null }>(
    'SELECT user_id, ended_at FROM sessions WHERE id = ?', session.id);
  if (current) {
    if (current.user_id !== session.userId || current.ended_at !== null) throw new Error('Activity session is no longer active.');
    return;
  }
  // An earlier process cannot report its exit time; retain its last persisted activity time.
  await closeSessions(db, session.userId);
  await db.runAsync('INSERT INTO sessions (id, user_id, started_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    session.id, session.userId, session.startedAt, session.startedAt, session.startedAt);
}

export async function beginActivitySession(db: SQLiteDatabase, session: ActivitySession) {
  requireSession(session);
  await db.withTransactionAsync(() => ensureSession(db, session));
}

export async function endActivitySession(db: SQLiteDatabase, session: ActivitySession, endedAt: string) {
  requireSession(session); requireTime(endedAt);
  await db.withTransactionAsync(async () => {
    await db.runAsync(`UPDATE sessions SET ended_at = CASE WHEN julianday(updated_at) > julianday(?) THEN updated_at ELSE ? END,
      updated_at = CASE WHEN julianday(updated_at) > julianday(?) THEN updated_at ELSE ? END
      WHERE id = ? AND user_id = ? AND ended_at IS NULL`, endedAt, endedAt, endedAt, endedAt, session.id, session.userId);
    await db.runAsync('DELETE FROM app_metadata WHERE key = ? AND EXISTS (SELECT 1 FROM sessions WHERE id = ? AND user_id = ?)',
      signatureKey(session.id), session.id, session.userId);
  });
}

export async function endAccountActivity(db: SQLiteDatabase, userId: string, endedAt: string) {
  requireTime(endedAt);
  await db.withTransactionAsync(() => closeSessions(db, userId, endedAt));
}

async function touchSession(db: SQLiteDatabase, session: ActivitySession, at: string) {
  await db.runAsync(`UPDATE sessions SET updated_at = ? WHERE id = ? AND user_id = ? AND julianday(updated_at) < julianday(?)`,
    at, session.id, session.userId, at);
}

export async function resetMessageSignature(db: SQLiteDatabase, session: ActivitySession, at: string) {
  requireSession(session); requireTime(at);
  await db.withTransactionAsync(async () => {
    await ensureSession(db, session);
    await db.runAsync('DELETE FROM app_metadata WHERE key = ?', signatureKey(session.id));
    await touchSession(db, session, at);
  });
}

export async function recordActivity(db: SQLiteDatabase, session: ActivitySession, event: {
  id: string; at: string; type: 'asset_selected' | 'message_completed'; items: readonly HistoryItem[]; resetId: string;
}): Promise<boolean> {
  requireSession(session); requireTime(event.at); requireItems(event.items);
  if (!uuid.test(event.id) || !uuid.test(event.resetId) || !['asset_selected', 'message_completed'].includes(event.type)
    || (event.type === 'asset_selected' && event.items.length !== 1)) throw new Error('Invalid activity event.');
  const payload = JSON.stringify(event.type === 'message_completed' ? { version: 1, items: event.items }
    : { version: 1, ...event.items[0] });
  const signature = JSON.stringify([event.resetId, event.items.map(item => [item.assetId, item.label])]);
  let saved = false;
  await db.withTransactionAsync(async () => {
    await ensureSession(db, session);
    const existing = await db.getFirstAsync<{ sessionid: string; event_type: string; payload: string; created_at: string }>(
      'SELECT sessionid, event_type, payload, created_at FROM event_logs WHERE id = ?', event.id);
    if (existing) {
      if (existing.sessionid !== session.id || existing.event_type !== event.type || existing.payload !== payload || existing.created_at !== event.at)
        throw new Error('Activity event identity conflict.');
      return;
    }
    if (event.type === 'message_completed') {
      const last = await db.getFirstAsync<{ value: string }>('SELECT value FROM app_metadata WHERE key = ?', signatureKey(session.id));
      if (last?.value === signature) return;
    }
    await db.runAsync(`INSERT INTO event_logs (id, event_type, payload, created_at, updated_at, received_at, sessionid)
      VALUES (?, ?, ?, ?, ?, NULL, ?)`, event.id, event.type, payload, event.at, event.at, session.id);
    if (event.type === 'message_completed') await db.runAsync(
      'INSERT OR REPLACE INTO app_metadata (key, value) VALUES (?, ?)', signatureKey(session.id), signature);
    await touchSession(db, session, event.at);
    saved = true;
  });
  return saved;
}

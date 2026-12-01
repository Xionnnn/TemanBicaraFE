import type { SQLiteDatabase } from 'expo-sqlite';

export type HistoryImage = { path: string; sourceType: 'builtin' | 'custom' };
export type HistoryItem = { assetId: string; label: string; image?: HistoryImage };
export type HistoryEntry = { id: string; createdAt: string; items: HistoryItem[] };
export type HistoryCursor = { time: number; id: string };
export type HistoryPage = { entries: HistoryEntry[]; ignored: number; next: HistoryCursor | null };

export function parseMessage(payload: string): HistoryItem[] | null {
  try {
    const data = JSON.parse(payload);
    if (data?.version !== 1 || !Array.isArray(data.items) || !data.items.length) return null;
    const items: HistoryItem[] = [];
    for (const item of data.items) {
      if (typeof item?.assetId !== 'string' || !item.assetId.trim() || typeof item.label !== 'string' || !item.label.trim()) return null;
      const image = item.image && typeof item.image.path === 'string'
        && (item.image.sourceType === 'builtin' || item.image.sourceType === 'custom') ? item.image as HistoryImage : undefined;
      items.push({ assetId: item.assetId, label: item.label, image });
    }
    return items;
  } catch { return null; }
}

export async function readHistory(db: SQLiteDatabase, userId: string, windowEnd: string,
  cursor: HistoryCursor | null = null): Promise<HistoryPage> {
  const cutoff = new Date(Date.parse(windowEnd) - 72 * 60 * 60 * 1000).toISOString();
  const rows = await db.getAllAsync<{ id: string; created_at: string; payload: string; time: number }>(`
    SELECT e.id, e.created_at, e.payload, julianday(e.created_at) AS time FROM event_logs e
    JOIN sessions s ON s.id = e.sessionid WHERE s.user_id = ? AND e.event_type = 'message_completed'
      AND julianday(e.created_at) >= julianday(?) AND julianday(e.created_at) <= julianday(?)
      AND (? IS NULL OR julianday(e.created_at) < ? OR (julianday(e.created_at) = ? AND e.id < ?))
    ORDER BY julianday(e.created_at) DESC, e.id DESC LIMIT 51`,
  userId, cutoff, windowEnd, cursor?.time ?? null, cursor?.time ?? null, cursor?.time ?? null, cursor?.id ?? '');
  const entries: HistoryEntry[] = [];
  let ignored = 0;
  const pictures = new Map<string, HistoryImage | null>();
  for (const row of rows.slice(0, 50)) {
    const items = parseMessage(row.payload);
    if (items) {
      for (const item of items) {
        if (item.image) continue;
        if (!pictures.has(item.assetId)) {
          const asset = await db.getFirstAsync<{ path: string; source_type: 'builtin' | 'custom' }>(
            'SELECT path, source_type FROM assets WHERE id = ?', item.assetId);
          pictures.set(item.assetId, asset ? { path: asset.path, sourceType: asset.source_type } : null);
        }
        item.image = pictures.get(item.assetId) ?? undefined;
      }
      entries.push({ id: row.id, createdAt: row.created_at, items });
    } else ignored++;
  }
  const last = rows[49];
  return { entries, ignored, next: rows.length > 50 ? { id: last.id, time: last.time } : null };
}

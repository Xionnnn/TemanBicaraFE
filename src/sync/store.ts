import type { SQLiteDatabase } from 'expo-sqlite';

export type SyncOperation = {
  operationId: string; entity: 'session' | 'event' | 'asset'; action: 'upsert' | 'delete';
  recordId: string; data: Record<string, unknown>;
};
export type PendingBatch = { operations: SyncOperation[]; pending: number };
type Row = { operation_id: string; entity_type: SyncOperation['entity']; entity_id: string;
  operation: SyncOperation['action']; payload: string; current_asset: string | null };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const text = (value: unknown): value is string => typeof value === 'string' && !!value.trim();
const time = (value: unknown) => text(value) && Number.isFinite(Date.parse(value));

function word(value: unknown) {
  if (!value || typeof value !== 'object') throw new Error('Invalid activity snapshot.');
  const item = value as Record<string, unknown>;
  if (!text(item.assetId) || !text(item.label)) throw new Error('Invalid activity snapshot.');
  return { assetId: item.assetId, label: item.label };
}

function operation(row: Row, userId: string): SyncOperation {
  let saved = JSON.parse(row.payload);
  let action = row.operation;
  if (!saved || typeof saved !== 'object' || saved.id !== row.entity_id || !uuid.test(row.entity_id)
    || !/^[0-9a-f]{32}$/.test(row.operation_id) || !['upsert', 'delete'].includes(row.operation))
    throw new Error('Invalid pending synchronization data.');
  if (row.entity_type === 'asset') {
    // Reproject pending asset IDs from Hot DB so retries cannot send an already-deleted local asset as an upsert.
    action = row.current_asset === null ? 'delete' : 'upsert';
    if (row.current_asset !== null) saved = JSON.parse(row.current_asset);
    if (saved.id !== row.entity_id) throw new Error('Invalid current asset identity.');
  }
  if (!time(saved.createdAt) || !time(saved.updatedAt)) throw new Error('Invalid synchronization timestamp.');
  let data: Record<string, unknown>;
  if (row.entity_type === 'session') {
    if (row.operation !== 'upsert' || saved.userId?.toLowerCase() !== userId.toLowerCase()
      || !time(saved.startedAt) || (saved.endedAt !== null && !time(saved.endedAt))) throw new Error('Invalid session owner or timestamps.');
    data = { startedAt: saved.startedAt, endedAt: saved.endedAt, createdAt: saved.createdAt, updatedAt: saved.updatedAt };
  } else if (row.entity_type === 'event') {
    if (row.operation !== 'upsert' || saved.userId?.toLowerCase() !== userId.toLowerCase() || !uuid.test(saved.sessionId)
      || saved.payload?.version !== 1) throw new Error('Invalid event owner or reference.');
    let payload;
    if (saved.eventType === 'asset_selected') payload = { version: 1, ...word(saved.payload) };
    else if (saved.eventType === 'message_completed' && Array.isArray(saved.payload.items) && saved.payload.items.length)
      payload = { version: 1, items: saved.payload.items.map(word) };
    else throw new Error('Unsupported activity payload.');
    data = { sessionId: saved.sessionId, eventType: saved.eventType, payload, createdAt: saved.createdAt, updatedAt: saved.updatedAt };
  } else if (row.entity_type === 'asset') {
    if (saved.sourceType !== 'custom' || !text(saved.assetName) || typeof saved.defaultName !== 'string')
      throw new Error('Invalid custom asset metadata.');
    data = { assetName: saved.assetName, defaultName: saved.defaultName, sourceType: saved.sourceType,
      createdAt: saved.createdAt, updatedAt: saved.updatedAt };
  } else throw new Error('Unsupported synchronization entity.');
  return { operationId: row.operation_id, entity: row.entity_type, action, recordId: row.entity_id, data };
}

export async function readPendingBatch(db: SQLiteDatabase, userId: string): Promise<PendingBatch> {
  const pending = (await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM sync_outbox'))?.n ?? 0;
  const rows = await db.getAllAsync<Row>(`SELECT q.operation_id, q.entity_type, q.entity_id, q.operation, q.payload,
    CASE WHEN a.id IS NULL THEN NULL ELSE json_object('id', a.id, 'assetName', a.asset_name,
      'defaultName', a.default_name, 'sourceType', a.source_type, 'createdAt', a.created_at, 'updatedAt', a.updated_at) END AS current_asset
    FROM sync_outbox q LEFT JOIN assets a ON q.entity_type = 'asset' AND a.id = q.entity_id
    ORDER BY q.sequence LIMIT 100`);
  const operations: SyncOperation[] = [];
  let bytes = 1024;
  for (const row of rows) {
    const item = operation(row, userId);
    let size = 1;
    for (const character of JSON.stringify(item)) {
      const point = character.codePointAt(0)!;
      size += point > 0xffff ? 4 : point > 0x7ff ? 3 : point > 0x7f ? 2 : 1;
    }
    if (bytes + size > 512 * 1024) {
      if (!operations.length) throw new Error('A pending record exceeds the current transport limit.');
      break;
    }
    bytes += size; operations.push(item);
  }
  return { pending, operations };
}

export async function acknowledgeBatch(db: SQLiteDatabase, operations: readonly SyncOperation[]) {
  await db.withTransactionAsync(async () => {
    for (const item of operations) await db.runAsync('DELETE FROM sync_outbox WHERE operation_id = ?', item.operationId);
  });
}

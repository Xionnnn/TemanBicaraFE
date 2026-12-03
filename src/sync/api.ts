import { apiRequest } from '../auth/api';
import type { SyncOperation } from './store';

// Provisional: the current Cold endpoint returns 501 and implements no successful ingestion contract.
export function sendSyncBatch(credential: string, batchId: string, operations: SyncOperation[], signal: AbortSignal) {
  return apiRequest('/sync/batches', (value: unknown): value is void => value === undefined,
    { version: 1, batchId, operations }, credential, 'POST', signal);
}

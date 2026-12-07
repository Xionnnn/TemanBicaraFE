import { apiRequest } from '../auth/api';
import type { SyncOperation } from './store';

// The server commits the whole UUID batch before returning an empty 204.
export function sendSyncBatch(credential: string, batchId: string, operations: SyncOperation[], signal: AbortSignal) {
  return apiRequest('/sync/batches', (value: unknown): value is void => value === undefined,
    { version: 1, batchId, operations }, credential, 'POST', signal);
}

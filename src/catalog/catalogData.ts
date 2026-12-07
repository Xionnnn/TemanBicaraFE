import type { UserDatabase } from '../database/database';
import { addWordToDictionary, changeAsset, deleteDictionary, loadCatalog, saveDictionary } from './catalogStore';
import { withDatabase } from '../database/workQueue';
import { customImageFiles, customImageUri } from './imageStorage';
import { STARTER_CATALOG } from './starterCatalog';
import type { AssetChange, Catalog, DictionarySave, WordRequest } from './types';
import { notifyDatabaseAction } from '../sync/actions';

const now = () => new Date().toISOString();

/**
 * Reads the account's kamus and saved words from its SQLite database.
 * Starter tabs are initialized once; picture cards always come from saved rows.
 */
export function loadAccountCatalog(storage: UserDatabase): Promise<Catalog> {
  return withDatabase(storage.database, () => loadCatalog(storage.database, STARTER_CATALOG, (path) => customImageUri(storage, path), now));
}

/** Commits the word locally before notifying the action-driven sync coordinator. */
export async function saveAccountWord(storage: UserDatabase, request: WordRequest): Promise<{ label: string }> {
  const result = await withDatabase(storage.database, () => addWordToDictionary(storage.database, customImageFiles(storage), STARTER_CATALOG, request, now));
  if (request.kind === 'new') notifyDatabaseAction(storage.userId);
  return result;
}

export function saveAccountDictionary(storage: UserDatabase, request: DictionarySave, create: boolean) {
  return withDatabase(storage.database, () => saveDictionary(storage.database, customImageFiles(storage), request, create, now));
}
export function deleteAccountDictionary(storage: UserDatabase, id: string) {
  return withDatabase(storage.database, () => deleteDictionary(storage.database, id));
}
export async function changeAccountAsset(storage: UserDatabase, request: AssetChange) {
  await withDatabase(storage.database, () => changeAsset(storage.database, customImageFiles(storage), STARTER_CATALOG, request, now));
  notifyDatabaseAction(storage.userId);
}

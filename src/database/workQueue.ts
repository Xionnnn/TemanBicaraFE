import type { SQLiteDatabase } from 'expo-sqlite';

const queues = new WeakMap<SQLiteDatabase, Promise<unknown>>();

export function withDatabase<T>(database: SQLiteDatabase, work: () => Promise<T>): Promise<T> {
  const result = (queues.get(database) ?? Promise.resolve()).then(work);
  queues.set(database, result.catch(() => undefined));
  return result;
}

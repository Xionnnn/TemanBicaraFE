const listeners = new Set<(accountId: string) => void>();

export function subscribeDatabaseActions(listener: (accountId: string) => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function notifyDatabaseAction(accountId: string) {
  listeners.forEach(listener => listener(accountId));
}

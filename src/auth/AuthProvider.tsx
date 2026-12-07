import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type PropsWithChildren } from 'react';
import { openUserDatabase, type UserDatabase } from '../database/database';
import { ApiError, authApi, type Verification, type PasswordResetGrant } from './api';
import { SessionController } from './session';
import { sessionStorage } from './storage';
import { endAccountActivity } from '../activity/activityStore';
import { withDatabase } from '../database/workQueue';
import { randomUUID } from 'expo-crypto';
import { SyncCoordinator } from '../sync/SyncCoordinator';
import { acknowledgeBatch, readPendingBatch } from '../sync/store';
import { sendSyncBatch } from '../sync/api';
import { subscribeDatabaseActions } from '../sync/actions';

const controller = new SessionController<UserDatabase>({ ...sessionStorage, open: openUserDatabase,
  beforeClose: storage => withDatabase(storage.database,
    () => endAccountActivity(storage.database, storage.userId, new Date().toISOString()))
    // A failed final write is recovered from the last stored activity on the next catalog entry.
    .catch(() => undefined),
  revoke: authApi.revoke, me: authApi.me,
  isUnauthorized: (error) => error instanceof ApiError && error.status === 401 });

const sync = new SyncCoordinator({
  account: () => controller.getSnapshot().phase === 'signedIn' ? controller.getSnapshot().account?.id ?? null : null,
  foreground: () => AppState.currentState === 'active',
  online: async () => (await NetInfo.fetch()).isConnected === true,
  now: Date.now, uuid: randomUUID,
  read: accountId => controller.withAccount(accountId, storage => withDatabase(storage.database,
    () => readPendingBatch(storage.database, storage.userId))),
  send: (accountId, batchId, operations, signal) => controller.withCredential(accountId,
    (credential, accountSignal) => sendSyncBatch(credential, batchId, operations, accountSignal), signal),
  acknowledge: (accountId, operations) => controller.withAccount(accountId, storage => withDatabase(storage.database,
    () => acknowledgeBatch(storage.database, operations))),
});

export function useSyncStatus() {
  return useSyncExternalStore(sync.subscribe, sync.getSnapshot, sync.getSnapshot);
}

const AuthContext = createContext<{
  controller: SessionController<UserDatabase>;
  snapshot: ReturnType<SessionController['getSnapshot']>;
  online: boolean;
  verification: Verification | null;
  setVerification: (verification: Verification | null) => void;
  passwordResetGrant: PasswordResetGrant | null;
  setPasswordResetGrant: (grant: PasswordResetGrant | null) => void;
} | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const snapshot = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot);
  const [online, setOnline] = useState(false);
  const [verification, setVerification] = useState<Verification | null>(null);
  const [passwordResetGrant, setPasswordResetGrant] = useState<PasswordResetGrant | null>(null);
  const connecting = useRef(false);

  useEffect(() => {
    const unsubscribeActions = subscribeDatabaseActions(accountId => {
      const active = controller.getSnapshot().account?.id;
      if (active?.toLowerCase() === accountId.toLowerCase()) void sync.trigger(active);
    });
    const unsubscribeAccount = controller.subscribe(() => {
      const current = controller.getSnapshot();
      if (current.phase !== 'signedIn' || sync.getSnapshot().accountId !== current.account?.id) sync.cancel();
    });
    const subscription = AppState.addEventListener('change', state => { if (state !== 'active') sync.cancel(); });
    return () => { unsubscribeActions(); unsubscribeAccount(); subscription.remove(); sync.cancel(); };
  }, []);

  useEffect(() => {
    let mounted = true;
    const reconnect = async () => {
      const phase = controller.getSnapshot().phase;
      if (!mounted || phase === 'loading' || phase === 'error' || connecting.current) return;
      connecting.current = true;
      try { await controller.reconnect(); } catch { /* Local access survives API failure. */ }
      finally { connecting.current = false; }
    };
    void controller.restore().catch(() => undefined);
    const unsubscribe = NetInfo.addEventListener((state) => {
      const connected = state.isConnected === true;
      if (mounted) setOnline(connected);
      if (connected) void reconnect();
    });
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void NetInfo.fetch().then((network) => {
        if (network.isConnected) void reconnect();
      });
    });
    return () => { mounted = false; unsubscribe(); subscription.remove(); };
  }, []);

  useEffect(() => {
    if (!online || snapshot.phase === 'loading' || snapshot.phase === 'error' || connecting.current) return;
    connecting.current = true;
    void controller.reconnect().catch(() => undefined).finally(() => { connecting.current = false; });
  }, [online, snapshot.phase]);

  return <AuthContext.Provider value={{ controller, snapshot, online, verification, setVerification,
    passwordResetGrant, setPasswordResetGrant }}>
    {children}
  </AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('AuthProvider is required.');
  return context;
}

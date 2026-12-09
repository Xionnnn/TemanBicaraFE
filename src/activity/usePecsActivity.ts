import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { useAuth } from '../auth/AuthProvider';
import { AccountChangedError } from '../auth/session';
import { withDatabase } from '../database/workQueue';
import { ActivityRecorder } from './ActivityRecorder';
import type { HistoryItem } from './historyStore';
import { notifyDatabaseAction } from '../sync/actions';

export function usePecsActivity(accountId: string, resetSentence: () => void) {
  const { controller } = useAuth();
  const current = useRef<ActivityRecorder | null>(null);
  const [error, setError] = useState('');
  useFocusEffect(useCallback(() => {
    resetSentence(); setError('');
    const role = controller.getSnapshot().account?.role;
    if (!role) return;
    const recorder = new ActivityRecorder({ role,
      session: { id: randomUUID(), userId: accountId, startedAt: new Date().toISOString() },
      uuid: randomUUID, now: () => new Date().toISOString(),
      run: work => controller.withAccount(accountId, async storage => {
        const result = await withDatabase(storage.database, () => work(storage.database));
        notifyDatabaseAction(accountId);
        return result;
      }),
      onFailure: failure => {
        if (current.current === recorder && !(failure instanceof AccountChangedError))
          setError('Sebagian aktivitas belum tersimpan. Anda tetap dapat menyusun kalimat. Tekan tombol suara lagi untuk mencoba menyimpan kalimat.');
      },
    });
    current.current = recorder;
    void recorder.start();
    return () => {
      current.current = null;
      void recorder.close();
    };
  }, [accountId, controller, resetSentence]));
  return { error,
    select: (item: HistoryItem) => { void current.current?.select(item); },
    complete: (items: readonly HistoryItem[]) => {
      if (controller.getSnapshot().account?.role === 'Teacher') return items.length > 0;
      return current.current?.recordAcceptedMessage(items);
    },
    clear: () => { void current.current?.clear(); },
  };
}

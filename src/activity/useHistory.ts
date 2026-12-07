import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../auth/AuthProvider';
import { customImageUri } from '../catalog/imageStorage';
import { resolveAssetImage } from '../catalog/images';
import { withDatabase } from '../database/workQueue';
import { readHistory, type HistoryCursor } from './historyStore';
import type { ImageSourcePropType } from 'react-native';

export type HistoryViewEntry = { id: string; createdAt: string; items: { label: string; image?: ImageSourcePropType }[] };

export function useHistory(accountId: string) {
  const { controller } = useAuth();
  const [entries, setEntries] = useState<HistoryViewEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ignored, setIgnored] = useState(0);
  const [next, setNext] = useState<HistoryCursor | null>(null);
  const restart = useRef<() => void>(() => undefined);
  const pending = useRef(Promise.resolve());
  const active = useRef(0);
  const working = useRef(false);
  const end = useRef('');
  const load = useCallback(async (cursor: HistoryCursor | null, generation: number) => {
    if (working.current) return;
    working.current = true; setLoading(true); setError('');
    try {
      const page = await controller.withAccount(accountId, storage => withDatabase(storage.database, async () => {
        const result = await readHistory(storage.database, storage.userId, end.current, cursor);
        return { ...result, entries: result.entries.map(entry => ({ ...entry, items: entry.items.map(item => ({
          label: item.label,
          image: item.image ? resolveAssetImage({ id: item.assetId, name: item.label, defaultName: '',
            path: item.image.path, sourceType: item.image.sourceType,
            imageUri: customImageUri(storage, item.image.path) }) : undefined,
        })) })) };
      }));
      if (generation !== active.current) return;
      setEntries(previous => cursor ? [...previous, ...page.entries] : page.entries);
      setIgnored(previous => (cursor ? previous : 0) + page.ignored);
      setNext(page.next);
    } catch { if (generation === active.current) setError('Riwayat belum dapat dimuat. Coba lagi.'); }
    finally { working.current = false; if (generation === active.current) setLoading(false); }
  }, [accountId, controller]);
  useFocusEffect(useCallback(() => {
    const start = () => {
      const generation = ++active.current;
      end.current = new Date().toISOString();
      setEntries([]); setNext(null); setIgnored(0); setLoading(true);
      pending.current = pending.current.then(async () => {
        if (generation === active.current) await load(null, generation);
      });
    };
    restart.current = start;
    start();
    return () => { ++active.current; };
  }, [load]));
  return { entries, loading, error, ignored, hasMore: next !== null,
    retry: () => restart.current(), more: () => {
      if (next && !working.current) pending.current = load(next, active.current);
    } };
}

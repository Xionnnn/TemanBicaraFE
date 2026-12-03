import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { ApiError } from '../auth/api';
import { AccountChangedError } from '../auth/session';
import { notifyDatabaseAction } from '../sync/actions';

type Operation<T> = (credential: string, signal: AbortSignal) => Promise<T>;
type QueryState<T> = { data?: T; loading: boolean; error: string };

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Data kelas belum dapat diakses. Coba lagi.';
}

export function useClassQuery<T>(accountId: string, load: Operation<T>) {
  const { controller } = useAuth();
  const [state, setState] = useState<QueryState<T>>({ loading: true, error: '' });
  const mounted = useRef(false);
  const request = useRef<AbortController | null>(null);
  const sequence = useRef(0);
  const refresh = useCallback(async (userAction = true) => {
    if (!mounted.current) return;
    if (userAction) notifyDatabaseAction(accountId);
    request.current?.abort();
    const abort = new AbortController();
    request.current = abort;
    const current = ++sequence.current;
    setState((previous) => ({ ...previous, loading: true, error: '' }));
    try {
      const data = await controller.withCredential(accountId, load, abort.signal);
      if (mounted.current && current === sequence.current) setState({ data, loading: false, error: '' });
    } catch (error) {
      if (mounted.current && current === sequence.current && !(error instanceof AccountChangedError))
        setState((previous) => ({ ...previous, loading: false, error: errorMessage(error) }));
    }
  }, [accountId, controller, load]);
  useEffect(() => {
    mounted.current = true;
    void refresh();
    return () => { mounted.current = false; request.current?.abort(); };
  }, [refresh]);
  const update = useCallback((change: (data: T) => T) => {
    if (mounted.current) setState((previous) => previous.data === undefined ? previous
      : { ...previous, data: change(previous.data) });
  }, []);
  return { ...state, refresh, update };
}

export function useClassMutation(accountId: string,
  uncertainMessage = 'Status perubahan belum dapat dipastikan. Tutup dialog dan perbarui daftar sebelum mencoba lagi.') {
  const { controller } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mounted = useRef(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; request.current?.abort(); };
  }, []);
  const run = async <T,>(operation: Operation<T>): Promise<{ ok: true; value: T } | { ok: false; error?: unknown }> => {
    if (!mounted.current || request.current) return { ok: false };
    notifyDatabaseAction(accountId);
    const abort = new AbortController();
    request.current = abort;
    setBusy(true);
    setError('');
    try {
      const value = await controller.withCredential(accountId, operation, abort.signal);
      return mounted.current ? { ok: true, value } : { ok: false };
    } catch (error) {
      if (mounted.current && !(error instanceof AccountChangedError)) {
        const uncertain = error instanceof ApiError && ['network_error', 'request_timeout', 'invalid_response'].includes(error.code);
        setError(errorMessage(error) + (uncertain
          ? `\n${uncertainMessage}` : ''));
      }
      return { ok: false, error: mounted.current ? error : undefined };
    } finally {
      request.current = null;
      if (mounted.current) setBusy(false);
    }
  };
  return { busy, error, clearError: () => setError(''), run };
}

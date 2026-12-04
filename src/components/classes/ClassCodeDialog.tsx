import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { AppDialog, DialogButton } from '../AppDialog';
import { classesApi } from '../../classes/api';
import { useClassMutation, useClassQuery } from '../../classes/useClassRequests';
import { classCodeDeadline, formatCodeTime, remainingCodeSeconds } from '../../classes/codeTiming';
import { useCodeCountdown } from '../../classes/useCodeCountdown';

export function ClassCodeDialog({ accountId, classId, className, onClose }:
  { accountId: string; classId: number; className: string; onClose: () => void }) {
  const requestCode = useCallback(async (credential: string, signal: AbortSignal, regenerate = false) => {
    const startedAt = performance.now();
    const code = await classesApi.joinCode(credential, classId, regenerate, signal);
    return { ...code, deadline: classCodeDeadline(code, startedAt, performance.now()) };
  }, [classId]);
  const load = useCallback((credential: string, signal: AbortSignal) => requestCode(credential, signal), [requestCode]);
  const query = useClassQuery(accountId, load);
  const { refresh: refreshCode } = query;
  const mutation = useClassMutation(accountId,
    'Kode mungkin sudah diganti. Tekan Ambil Kode Aktif untuk memeriksa kode yang berlaku.');
  const seconds = useCodeCountdown(query.data?.deadline ?? 0);
  const busy = query.loading || mutation.busy;
  const error = mutation.error || query.error;
  const shownCode = !busy && !error ? query.data : undefined;
  const canCopy = !!shownCode && seconds > 0;
  const [copyState, setCopyState] = useState<{ source: typeof query.data; status: 'copying' | 'copied' | 'failed' }>();
  const copyStatus = copyState && copyState.source === shownCode ? copyState.status : 'idle';
  const copySequence = useRef({ value: 0 });
  const copying = copyStatus === 'copying';
  useEffect(() => {
    const sequence = copySequence.current;
    sequence.value++;
    return () => { sequence.value++; };
  }, [accountId, classId, query.data, query.loading, mutation.busy, error]);
  function refresh() { mutation.clearError(); void refreshCode(); }
  async function copy() {
    if (!shownCode || busy || copying) return;
    if (remainingCodeSeconds(shownCode.deadline, performance.now()) === 0) { refresh(); return; }
    const current = ++copySequence.current.value;
    setCopyState({ source: shownCode, status: 'copying' });
    try {
      const copied = await Clipboard.setStringAsync(shownCode.code);
      if (current === copySequence.current.value) setCopyState({ source: shownCode, status: copied ? 'copied' : 'failed' });
    } catch {
      if (current === copySequence.current.value) setCopyState({ source: shownCode, status: 'failed' });
    }
  }
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active' && !mutation.busy) void refreshCode(false);
    });
    return () => listener.remove();
  }, [mutation.busy, refreshCode]);
  async function renew() {
    const result = await mutation.run((credential, signal) => requestCode(credential, signal, true));
    if (result.ok) query.update(() => result.value);
  }
  function close() { if (!mutation.busy) onClose(); }
  return (
    <AppDialog title="Kode Kelas" description={`Masukkan kode kelas melalui perangkat siswa untuk ${className}.`}
      onClose={close}>
      {busy && <Text accessibilityLiveRegion="polite" style={styles.note}>
        {mutation.busy ? 'Membuat kode baru…' : 'Mengambil kode kelas…'}
      </Text>}
      {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      {shownCode && <View style={styles.codeBox}>
        <Text selectable accessibilityLabel={seconds > 0 ? `Kode kelas ${shownCode.code}` : 'Kode kelas kedaluwarsa'}
          style={styles.code}>{seconds > 0 ? shownCode.code : 'Kedaluwarsa'}</Text>
        <Text accessibilityLabel={`Sisa waktu kode ${formatCodeTime(seconds)}`} style={styles.time}>
          {formatCodeTime(seconds)}
        </Text>
      </View>}
      <Text style={styles.note}>{seconds === 0 && shownCode
        ? 'Kode sudah kedaluwarsa. Buat kode baru agar siswa dapat bergabung.'
        : 'Kode berlaku selama 10 menit sejak dibuat. Kode baru akan menggantikan kode sebelumnya.'}</Text>
      <DialogButton label={canCopy ? 'Salin kode kelas' : 'Ambil kode aktif'} disabled={busy || copying}
        state={{ busy: copying }} onPress={() => { if (canCopy) void copy(); else refresh(); }} style={styles.button}>
        <Text style={styles.buttonText}>{copying ? 'Menyalin…' : canCopy ? 'Salin Kode' : 'Ambil Kode Aktif'}</Text>
      </DialogButton>
      {canCopy && (copyStatus === 'copied' || copyStatus === 'failed') &&
        <Text accessibilityLiveRegion="polite" style={copyStatus === 'failed' ? styles.error : styles.note}>
          {copyStatus === 'copied' ? 'Kode berhasil disalin.' : 'Kode gagal disalin. Coba lagi.'}
        </Text>}
      <DialogButton label="Buat kode kelas baru" disabled={busy || copying || !query.data || !!error}
        state={{ busy: mutation.busy }} onPress={() => { void renew(); }} style={styles.button}>
        <Text style={styles.buttonText}>Buat Kode Baru</Text>
      </DialogButton>
      <DialogButton label="Keluar dari kode kelas" disabled={mutation.busy} onPress={close} style={styles.button}>
        <Text style={styles.buttonText}>Keluar</Text>
      </DialogButton>
    </AppDialog>
  );
}

const styles = StyleSheet.create({
  codeBox: { padding: 16, gap: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: '#525252', borderRadius: 8 },
  code: { fontSize: 23, fontWeight: '700', textAlign: 'center', color: '#111827' },
  time: { color: '#4B5563', fontSize: 16, textAlign: 'center' },
  note: { fontSize: 14, lineHeight: 21, textAlign: 'center', color: '#4B5563' },
  error: { fontSize: 15, lineHeight: 22, color: '#9B1C1C' },
  button: { backgroundColor: '#BDBDBD', borderColor: '#525252', padding: 12, minHeight: 52 },
  buttonText: { color: '#111827', fontWeight: '700', fontSize: 16, textAlign: 'center' },
});

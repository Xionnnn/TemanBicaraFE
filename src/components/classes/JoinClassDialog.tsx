import { useState } from 'react';
import { Keyboard, StyleSheet, Text, TextInput } from 'react-native';
import { ApiError } from '../../auth/api';
import { classesApi, isClassCode, normalizeClassCode, type ClassSummary } from '../../classes/api';
import { useClassMutation } from '../../classes/useClassRequests';
import { useCodeCountdown } from '../../classes/useCodeCountdown';
import { AppDialog, DialogActions, DialogButton } from '../AppDialog';

export function JoinClassDialog({ accountId, onClose, onJoined }:
  { accountId: string; onClose: () => void; onJoined: (classroom: ClassSummary) => void }) {
  const mutation = useClassMutation(accountId);
  const [code, setCode] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [focused, setFocused] = useState(false);
  const [retryAt, setRetryAt] = useState(0);
  const [joined, setJoined] = useState<ClassSummary | null>(null);
  const retrySeconds = useCodeCountdown(retryAt);
  function close() { if (!mutation.busy) onClose(); }
  async function join() {
    if (mutation.busy || retrySeconds > 0) return;
    if (!isClassCode(normalizeClassCode(code))) {
      setFieldError('Masukkan kode kelas 8 karakter yang diberikan guru.');
      return;
    }
    setFieldError('');
    Keyboard.dismiss();
    const result = await mutation.run((credential, signal) => classesApi.join(credential, code, signal));
    if (result.ok) setJoined(result.value);
    else if (result.error instanceof ApiError && result.error.status === 429)
      setRetryAt(performance.now() + (result.error.resendAfter ?? 60) * 1000);
  }
  if (joined) return <AppDialog title="Berhasil Bergabung" description={`Anda sudah tergabung dalam ${joined.className}.`}
    onClose={() => onJoined(joined)}>
    <DialogButton label="Konfirmasi berhasil bergabung" onPress={() => onJoined(joined)} style={styles.okButton}>
      <Text style={styles.label}>OK</Text>
    </DialogButton>
  </AppDialog>;
  return (
    <AppDialog title="Masuk ke Kelas" description="Masukkan kode kelas yang masih aktif dari guru Anda." onClose={close}>
      <Text style={styles.label}>Kode Kelas</Text>
      <TextInput accessibilityLabel="Kode kelas 8 karakter" value={code} editable={!mutation.busy}
        onChangeText={(value) => { setCode(value); setFieldError(''); mutation.clearError(); }}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        autoCapitalize="characters" autoCorrect={false} autoComplete="off" maxLength={64}
        placeholder="Contoh: ABCD2345" placeholderTextColor="#626262" returnKeyType="done"
        onSubmitEditing={() => { void join(); }} style={[styles.input, focused && styles.focused]} />
      {(fieldError || mutation.error) !== '' && <Text accessibilityRole="alert" style={styles.error}>{fieldError || mutation.error}</Text>}
      {retrySeconds > 0 && <Text style={styles.note}>Coba lagi dalam {retrySeconds} detik.</Text>}
      {mutation.busy && <Text accessibilityLiveRegion="polite" style={styles.note}>Bergabung ke kelas…</Text>}
      <DialogActions onCancel={close} onConfirm={() => { void join(); }} confirmLabel="Konfirmasi gabung kelas"
        busy={mutation.busy} disabled={retrySeconds > 0} />
    </AppDialog>
  );
}

const styles = StyleSheet.create({
  label: { color: '#111827', fontSize: 16, fontWeight: '600' },
  input: { minHeight: 52, borderWidth: 2, borderColor: '#737373', borderRadius: 8, padding: 12,
    color: '#111827', fontSize: 18, backgroundColor: '#FFFFFF' },
  focused: { borderColor: '#111827' },
  error: { color: '#9B1C1C', fontSize: 15, lineHeight: 22 },
  note: { color: '#4B5563', fontSize: 15, lineHeight: 22, textAlign: 'center' },
  okButton: { backgroundColor: '#BDBDBD', borderColor: '#525252', padding: 12, minHeight: 52 },
});

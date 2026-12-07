import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { Redirect, useNavigation, useRouter } from 'expo-router';
import { ApiError, authApi } from '../auth/api';
import { useAuth } from '../auth/AuthProvider';
import { Action, AuthForm, Field, Message, styles } from '../components/AuthForm';

export default function ResetPasswordScreen() {
  const { online, passwordResetGrant, setPasswordResetGrant } = useAuth();
  const router = useRouter();
  const navigation = useNavigation();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [returningToRecovery, setReturningToRecovery] = useState(false);
  const submitting = useRef(false);
  const active = useRef(true);
  const recoveryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    active.current = true;
    function stopPendingWork() {
      active.current = false;
      if (recoveryTimer.current !== null) {
        clearTimeout(recoveryTimer.current);
        recoveryTimer.current = null;
      }
    }
    const unsubscribe = navigation.addListener('blur', () => {
      stopPendingWork();
      setPasswordResetGrant(null);
    });
    return () => { stopPendingWork(); unsubscribe(); };
  }, [navigation, setPasswordResetGrant]);

  if (!passwordResetGrant && !success) return <Redirect href="/forgot-password" />;

  function returnToRecovery() {
    if (!active.current || recoveryTimer.current !== null) return;
    setPassword(''); setConfirmPassword(''); setReturningToRecovery(true);
    setError('Izin ganti password sudah tidak berlaku. Anda akan kembali ke halaman Lupa Password dalam 2 detik.');
    recoveryTimer.current = setTimeout(() => {
      recoveryTimer.current = null;
      setPasswordResetGrant(null);
      router.replace('/forgot-password');
    }, 2000);
  }

  async function submit() {
    if (!active.current || submitting.current || returningToRecovery || success || !passwordResetGrant) return;
    if (passwordResetGrant.expiresAt <= Date.now()) { returnToRecovery(); return; }
    if (!password.trim() || password.length < 8 || password.length > 128) { setError('Password harus 8–128 karakter dan tidak boleh hanya spasi.'); return; }
    if (password !== confirmPassword) { setError('Konfirmasi password tidak sama.'); return; }
    submitting.current = true; setBusy(true); setError('');
    try {
      await authApi.resetPassword(passwordResetGrant.resetToken, password, confirmPassword);
      if (!active.current) return;
      setPassword(''); setConfirmPassword(''); setSuccess(true);
    } catch (failure) {
      if (!active.current) return;
      if (failure instanceof ApiError && failure.code === 'reset_expired') { returnToRecovery(); return; }
      setPassword(''); setConfirmPassword('');
      if (failure instanceof ApiError && failure.code === 'reset_expired') {
        setPasswordResetGrant(null);
        router.replace({ pathname: '/forgot-password', params: { expired: '1' } }); return;
      }
      setError(failure instanceof ApiError ? failure.message : 'Password belum dapat diganti. Coba lagi.');
    } finally { submitting.current = false; if (active.current) setBusy(false); }
  }

  function finish() { setPasswordResetGrant(null); router.replace('/'); }

  return <AuthForm>
    <Text accessibilityRole="header" style={styles.success}>Ganti Password</Text>
    <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none"
      autoComplete="new-password" textContentType="newPassword" maxLength={128} editable={!busy && !success && !returningToRecovery} />
    <Field label="Konfirmasi Password" value={confirmPassword} onChangeText={setConfirmPassword}
      secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword"
      maxLength={128} editable={!busy && !success && !returningToRecovery} onSubmitEditing={() => { void submit(); }} />
    <Message>{error || (!online ? 'Mengganti password memerlukan koneksi internet.' : '')}</Message>
    <Action title="Ganti Password" busy={busy} disabled={!online || success || returningToRecovery} onPress={() => { void submit(); }} />
    <Pressable accessibilityRole="link" disabled={busy || success} style={styles.link} onPress={finish}>
      <Text style={styles.linkText}>Kembali ke Masuk</Text>
    </Pressable>
    <Modal visible={success} transparent animationType="fade" onRequestClose={finish}>
      <View style={styles.overlay}>
        <View style={styles.modal} accessibilityViewIsModal>
          <Text accessibilityRole="header" style={styles.success}>Password Berhasil Diganti</Text>
          <Text style={styles.body}>Masuk menggunakan password baru Anda.</Text>
          <Action title="Kembali ke Masuk" onPress={finish} />
        </View>
      </View>
    </Modal>
  </AuthForm>;
}

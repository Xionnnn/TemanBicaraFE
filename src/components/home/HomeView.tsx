import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useState } from 'react';
import { AppDialog, DialogActions } from '../AppDialog';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth, useSyncStatus } from '../../auth/AuthProvider';
import { PecsPlaceholder } from '../pecs/PecsIcons';

export function HomeView() {
  const router = useRouter();
  const { snapshot, controller } = useAuth();
  const sync = useSyncStatus();
  const { width } = useWindowDimensions();

  const isTablet = width >= 600;
  const isTeacher = snapshot.account?.role === 'Teacher';
  const [logoutOpen, setLogoutOpen] = useState(false);

  const handleLogout = () => {
    void controller.logout().catch(() => undefined);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContainer,
          isTablet && styles.scrollContainerTablet,
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.contentWrapper, isTablet && styles.contentWrapperTablet]}>
          {/* Center Logo & Brand Name */}
          <View style={[styles.logoSection, isTablet && styles.logoSectionTablet]}>
            <PecsPlaceholder
              size={isTablet ? 74 : 64}
              lineColor="#111827"
              backgroundColor="#D1D5DB"
            />
            <Text
              accessibilityRole="header"
              style={[styles.brandTitle, isTablet && styles.brandTitleTablet]}
            >
              TemanBicara
            </Text>
          </View>

          {/* Action Buttons Stack */}
          <View style={[styles.buttonsStack, isTablet && styles.buttonsStackTablet]}>
            {isTeacher ? (
              /* ================= TEACHER HOMEPAGE (Image 2) ================= */
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Katalog Gambar"
                  onPress={() => router.push('/pecs')}
                  style={({ pressed }) => [
                    styles.menuButton,
                    isTablet && styles.menuButtonTablet,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.menuButtonText, isTablet && styles.menuButtonTextTablet]}>
                    Katalog Gambar
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Pengaturan Kelas dan Siswa"
                  onPress={() => router.push('/teacher-classes')}
                  style={({ pressed }) => [
                    styles.menuButton,
                    isTablet && styles.menuButtonTablet,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.menuButtonText, isTablet && styles.menuButtonTextTablet]}>
                    Pengaturan Kelas dan Siswa
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Keluar Akun"
                  onPress={() => setLogoutOpen(true)}
                  style={({ pressed }) => [
                    styles.logoutButton,
                    isTablet && styles.logoutButtonTablet,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.logoutButtonText, isTablet && styles.logoutButtonTextTablet]}>
                    Keluar Akun
                  </Text>
                </Pressable>
              </>
            ) : (
              /* ================= STUDENT HOMEPAGE (Image 1) ================= */
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Katalog Gambar"
                  onPress={() => router.push('/pecs')}
                  style={({ pressed }) => [
                    styles.menuButton,
                    isTablet && styles.menuButtonTablet,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.menuButtonText, isTablet && styles.menuButtonTextTablet]}>
                    Katalog Gambar
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Pengaturan Katalog"
                  onPress={() => router.push('/catalog-settings')}
                  style={({ pressed }) => [
                    styles.menuButton,
                    isTablet && styles.menuButtonTablet,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.menuButtonText, isTablet && styles.menuButtonTextTablet]}>
                    Pengaturan Katalog
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Riwayat Penggunaan"
                  onPress={() => router.push('/usage-history')}
                  style={({ pressed }) => [
                    styles.menuButton,
                    isTablet && styles.menuButtonTablet,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.menuButtonText, isTablet && styles.menuButtonTextTablet]}>
                    Riwayat Penggunaan
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Pengaturan Kelas"
                  onPress={() => router.push('/class-settings')}
                  style={({ pressed }) => [
                    styles.menuButton,
                    isTablet && styles.menuButtonTablet,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.menuButtonText, isTablet && styles.menuButtonTextTablet]}>
                    Pengaturan Kelas
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Keluar Akun"
                  onPress={() => setLogoutOpen(true)}
                  style={({ pressed }) => [
                    styles.logoutButton,
                    isTablet && styles.logoutButtonTablet,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.logoutButtonText, isTablet && styles.logoutButtonTextTablet]}>
                    Keluar Akun
                  </Text>
                </Pressable>
              </>
            )}
          </View>
          {sync.accountId === snapshot.account?.id && sync.phase !== 'idle' && <Text
            accessibilityLiveRegion="polite" style={styles.syncNotice}>
            {sync.phase === 'sending' ? 'Mengirim data ke server…'
              : 'Data lokal masih menunggu pengiriman. Akan dicoba pada tindakan berikutnya.'}
          </Text>}
        </View>
      </ScrollView>
      {logoutOpen && <AppDialog title="Keluar Akun?" description="Keluar dari akun dan kembali ke halaman masuk?"
        onClose={() => setLogoutOpen(false)}>
        <DialogActions onCancel={() => setLogoutOpen(false)} onConfirm={handleLogout} confirmLabel="Konfirmasi keluar akun" />
      </AppDialog>}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  syncNotice: { color: '#4B5563', fontSize: 16, textAlign: 'center', marginTop: 16 },
  safeArea: {
    flex: 1,
    backgroundColor: '#F7F8F9',
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 32,
    justifyContent: 'center',
  },
  scrollContainerTablet: {
    paddingHorizontal: 40,
    paddingVertical: 24,
  },
  contentWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  contentWrapperTablet: {
    paddingVertical: 12,
  },
  logoSection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    marginBottom: 32,
    gap: 12,
  },
  logoSectionTablet: {
    marginTop: 8,
    marginBottom: 36,
    gap: 14,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  brandTitleTablet: {
    fontSize: 30,
    letterSpacing: 0.3,
  },
  buttonsStack: {
    width: '100%',
    maxWidth: 380,
    gap: 16,
  },
  buttonsStackTablet: {
    maxWidth: 780,
    gap: 18,
  },
  menuButton: {
    minHeight: 56,
    backgroundColor: '#BDBDBD',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  menuButtonTablet: {
    minHeight: 62,
    borderRadius: 10,
    paddingHorizontal: 24,
  },
  menuButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000000',
    textAlign: 'center',
  },
  menuButtonTextTablet: {
    fontSize: 18,
  },
  logoutButton: {
    minHeight: 56,
    backgroundColor: '#2E2E2E',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  logoutButtonTablet: {
    minHeight: 62,
    borderRadius: 10,
    paddingHorizontal: 24,
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  logoutButtonTextTablet: {
    fontSize: 18,
  },
  pressed: {
    opacity: 0.75,
  },
});

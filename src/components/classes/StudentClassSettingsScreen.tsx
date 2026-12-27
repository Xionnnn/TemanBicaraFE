import { useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Plus, Trash2 } from 'lucide-react-native';
import { classesApi, type ClassSummary } from '../../classes/api';
import { useClassMutation, useClassQuery } from '../../classes/useClassRequests';
import { ClassRequestStatus } from './ClassRequestStatus';
import { HomeIcon } from '../pecs/PecsIcons';
import { ClassButton, ClassDialog, ClassDialogActions } from './ClassDialog';
import { JoinClassDialog } from './JoinClassDialog';

type Dialog = { type: 'leave'; classroom: ClassSummary } | { type: 'join' } | null;


export function StudentClassSettingsScreen({ accountId, onHome }: { accountId: string; onHome?: () => void }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isTablet = width >= 600;
  const query = useClassQuery(accountId, classesApi.list);
  const mutation = useClassMutation(accountId);
  const classes = query.data ?? [];
  const [dialog, setDialog] = useState<Dialog>(null);
  const [announcement, setAnnouncement] = useState('');

  function closeDialog() { if (!mutation.busy) { setDialog(null); mutation.clearError(); } }

  async function leaveClass(classroom: ClassSummary) {
    const result = await mutation.run((credential, signal) => classesApi.leave(credential, classroom.id, signal));
    if (!result.ok) return;
    query.update((current) => current.filter((item) => item.id !== classroom.id));
    setAnnouncement(`Anda sudah keluar dari ${classroom.className}.`);
    setDialog(null);
    void query.refresh();
  }

  return (
    <SafeAreaView style={styles.page} edges={['top', 'bottom', 'left', 'right']}>
      <ScrollView keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.scroll, isTablet && styles.scrollTablet]}>
        <View style={styles.content}>
          <ClassButton label="Kembali ke Beranda" onPress={onHome ?? (() => router.replace('/home'))}
            style={[styles.home, isTablet && styles.homeTablet]}>
            <HomeIcon size={isTablet ? 44 : 40} color="#000000" />
          </ClassButton>

          <View style={[styles.heading, isTablet && styles.headingTablet]}>
            <Text accessibilityRole="header" style={[styles.title, isTablet && styles.titleTablet]}>
              Pengaturan Kelas
            </Text>
            <Text style={styles.subtitle}>Lihat dan kelola kelas yang Anda ikuti.</Text>
          </View>

          <View style={styles.toolbar}>
            <ClassButton label="Tambah Kelas" onPress={() => setDialog({ type: 'join' })} style={styles.addButton}>
              <Plus size={22} color="#111827" accessible={false} />
              <Text style={styles.addText}>Tambah Kelas</Text>
            </ClassButton>
          </View>

          <ClassRequestStatus loading={query.loading} error={query.error} hasData={query.data !== undefined}
            onRefresh={() => { void query.refresh(); }} />
          <View style={styles.table}>
            <View style={[styles.row, styles.tableHeader]}>
              <Text style={[styles.headerText, styles.yearColumn, isTablet && styles.headerTextTablet]}>Tahun</Text>
              <Text style={[styles.headerText, styles.nameColumn, isTablet && styles.headerTextTablet]}>Kelas</Text>
              <Text style={[styles.headerText, styles.detailColumn, isTablet && styles.headerTextTablet]}>Detail</Text>
            </View>
            {classes.map((classroom, index) => (
              <View key={classroom.id} style={[styles.row, index % 2 === 0 ? styles.rowDark : styles.rowLight]}>
                <Text style={[styles.cellText, styles.yearColumn, isTablet && styles.cellTextTablet]}>
                  {classroom.createdAt.slice(0, 4)}
                </Text>
                <Text style={[styles.cellText, styles.nameColumn, isTablet && styles.cellTextTablet]}>{classroom.className}</Text>
                <View style={[styles.detailColumn, styles.actions]}>
                  <ClassButton label={`Keluar dari ${classroom.className}`} disabled={query.loading || !!query.error}
                    onPress={() => { mutation.clearError(); setDialog({ type: 'leave', classroom }); }}>
                    <Trash2 size={24} color="#000000" strokeWidth={2.5} accessible={false} />
                  </ClassButton>
                </View>
              </View>
            ))}
            {query.data?.length === 0 && !query.loading && !query.error && (
              <View style={styles.empty}>
                <Text accessibilityRole="header" style={styles.emptyTitle}>Anda belum mengikuti kelas</Text>
                <Text style={styles.subtitle}>Tekan Tambah Kelas untuk memasukkan kode dari guru.</Text>
              </View>
            )}
          </View>

          <Text style={styles.previewNotice}>
            Tahun menunjukkan tahun kelas dibuat.
          </Text>
          {announcement !== '' && <Text accessibilityLiveRegion="polite" style={styles.announcement}>{announcement}</Text>}
        </View>
      </ScrollView>

      {dialog?.type === 'join' && <JoinClassDialog accountId={accountId} onClose={() => setDialog(null)}
        onJoined={(classroom) => {
          query.update((current) => [...current.filter((item) => item.id !== classroom.id), classroom]);
          setDialog(null);
          setAnnouncement(`Anda tergabung dalam ${classroom.className}.`);
          void query.refresh();
        }} />}
      {dialog?.type === 'leave' && (
        <ClassDialog title="Keluar dari Kelas?"
          description={`Keluar dari ${dialog.classroom.className}? Akun dan riwayat penggunaan Anda tetap tersimpan.`} onClose={closeDialog}>
          {mutation.error !== '' && <Text accessibilityRole="alert" style={styles.error}>{mutation.error}</Text>}
          {mutation.busy && <Text accessibilityLiveRegion="polite" style={styles.dialogNote}>Keluar dari kelas…</Text>}
          <ClassDialogActions destructive onCancel={closeDialog} onConfirm={() => { void leaveClass(dialog.classroom); }} busy={mutation.busy}
            confirmLabel={`Konfirmasi keluar dari ${dialog.classroom.className}`} />
        </ClassDialog>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#FAFAFA' },
  scroll: { flexGrow: 1, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 32 },
  scrollTablet: { paddingHorizontal: 32, paddingTop: 20 },
  content: { width: '100%', maxWidth: 1040, alignSelf: 'center' },
  home: { width: 72, height: 72, backgroundColor: '#D9D9D9', borderRadius: 12 },
  homeTablet: { width: 84, height: 84 },
  heading: { alignItems: 'center', gap: 4, marginTop: 18, marginBottom: 20 },
  headingTablet: { marginTop: 24, marginBottom: 28 },
  title: { color: '#111827', fontSize: 25, fontWeight: '700', textAlign: 'center' },
  titleTablet: { fontSize: 32 },
  subtitle: { color: '#4B5563', fontSize: 15, lineHeight: 22, textAlign: 'center' },
  toolbar: { alignItems: 'flex-end', marginBottom: 10 },
  addButton: { flexDirection: 'row', gap: 6, minHeight: 52, maxWidth: '100%', paddingHorizontal: 12,
    backgroundColor: '#BDBDBD', borderColor: '#525252' },
  addText: { color: '#111827', fontSize: 14, fontWeight: '700', flexShrink: 1 },
  table: { width: '100%' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, minHeight: 60 },
  tableHeader: { backgroundColor: '#3F3F3F', minHeight: 36, paddingVertical: 8 },
  headerText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', textAlign: 'center' },
  headerTextTablet: { fontSize: 14 },
  yearColumn: { flex: 1, minWidth: 0, paddingHorizontal: 2 },
  nameColumn: { flex: 1.4, minWidth: 0, paddingHorizontal: 2 },
  detailColumn: { flex: 1.6, minWidth: 44 },
  actions: { alignItems: 'center', paddingVertical: 8 },
  rowDark: { backgroundColor: '#D9D9D9' },
  rowLight: { backgroundColor: '#EEEEEE' },
  cellText: { color: '#111827', fontSize: 13, fontWeight: '600', textAlign: 'center', paddingVertical: 10 },
  cellTextTablet: { fontSize: 16 },
  previewNotice: { color: '#4B5563', fontSize: 13, lineHeight: 20, marginTop: 16 },
  announcement: { color: '#374151', fontSize: 14, lineHeight: 20, marginTop: 8 },
  empty: { padding: 24, backgroundColor: '#EEEEEE', gap: 8 },
  emptyTitle: { color: '#111827', fontSize: 17, fontWeight: '600', textAlign: 'center' },
  error: { color: '#9B1C1C', fontSize: 15, lineHeight: 22 },
  dialogNote: { color: '#4B5563', fontSize: 14, lineHeight: 21, textAlign: 'center' },
});

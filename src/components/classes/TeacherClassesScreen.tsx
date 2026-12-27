import { useEffect, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Eye, Files, Plus, Trash2 } from 'lucide-react-native';
import { Field } from '../AuthForm';
import { HomeIcon } from '../pecs/PecsIcons';
import { ClassButton, ClassDialog, ClassDialogActions } from './ClassDialog';
import { ApiError } from '../../auth/api';
import { classesApi, type ClassSummary } from '../../classes/api';
import { useClassMutation, useClassQuery } from '../../classes/useClassRequests';
import { ClassRequestStatus } from './ClassRequestStatus';
import { TeacherStudentsView } from './TeacherStudentsView';
import { TeacherHistoryView } from './TeacherHistoryView';

type Dialog = { type: 'create' }
  | { type: 'created'; className: string }
  | { type: 'delete'; classroom: ClassSummary }
  | null;

export function TeacherClassesScreen({ accountId, onHome }: { accountId: string; onHome?: () => void }) {
  const router = useRouter();
  const goHome = onHome ?? (() => router.replace('/home'));
  const { width, fontScale } = useWindowDimensions();
  const isTablet = width >= 600;
  const largeText = fontScale > 1.3;
  const query = useClassQuery(accountId, classesApi.list);
  const mutation = useClassMutation(accountId);
  const classes = query.data ?? [];
  const [detail, setDetail] = useState<{ classId: number; kind: 'students' | 'history' } | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [className, setClassName] = useState('');
  const [error, setError] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const activeClass = classes.find((item) => item.id === detail?.classId);
  const canManage = !query.loading && !query.error && query.data !== undefined;

  useEffect(() => {
    if (!detail) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setDetail(null);
      return true;
    });
    return () => subscription.remove();
  }, [detail]);

  function closeDialog() {
    if (mutation.busy) return;
    setDialog(null); setError(''); mutation.clearError();
  }

  function openCreate() {
    setClassName('');
    setError('');
    mutation.clearError();
    setDialog({ type: 'create' });
  }

  async function addClass() {
    const name = className.trim();
    if (!name) { setError('Isi nama kelas terlebih dahulu.'); return; }
    const result = await mutation.run((credential, signal) => classesApi.create(credential, name, signal));
    if (!result.ok) return;
    query.update((current) => [...current.filter((item) => item.id !== result.value.id), result.value]);
    setAnnouncement(`${result.value.className} berhasil dibuat.`);
    setDialog({ type: 'created', className: result.value.className }); setError('');
    void query.refresh();
  }

  async function deleteClass(classroom: ClassSummary) {
    const result = await mutation.run(async (credential, signal) => {
      try {
        await classesApi.deleteClass(credential, classroom.id, signal);
        return 'deleted';
      } catch (error) {
        if (error instanceof ApiError && error.status === 404 && error.code === 'class_not_found') return 'unavailable';
        throw error;
      }
    });
    if (!result.ok) return;
    query.update((current) => current.filter((item) => item.id !== classroom.id));
    setAnnouncement(result.value === 'deleted' ? `${classroom.className} berhasil dihapus.`
      : `${classroom.className} tidak ditemukan atau tidak lagi dapat diakses. Daftar kelas diperbarui.`);
    setDialog(null);
    void query.refresh();
  }

  if (activeClass) {
    if (detail?.kind === 'history')
      return <TeacherHistoryView key={activeClass.id} accountId={accountId} classroom={activeClass}
        onBack={() => { setDetail(null); void query.refresh(); }} onHome={goHome} />;
    return <TeacherStudentsView key={activeClass.id} accountId={accountId} classroom={activeClass}
      onBack={() => { setDetail(null); void query.refresh(); }} onHome={goHome}
      onMembershipChanged={() => { void query.refresh(); }} />;
  }

  return (
    <SafeAreaView style={styles.page} edges={['top', 'bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={[styles.scroll, isTablet && styles.scrollTablet]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.content}>
          <ClassButton label="Kembali ke Beranda" onPress={goHome}
            style={[styles.home, isTablet && styles.homeTablet]}>
            <HomeIcon size={isTablet ? 44 : 40} color="#000000" />
          </ClassButton>

          <View style={[styles.heading, isTablet && styles.headingTablet]}>
            <Text accessibilityRole="header" style={[styles.title, isTablet && styles.titleTablet]}>
              Kelas dan Siswa
            </Text>
            <Text style={styles.subtitle}>Kelola kelas dan lihat aktivitas siswa.</Text>
          </View>

          <View style={styles.toolbar}>
            <ClassButton label="Tambah Kelas" onPress={openCreate} disabled={!canManage} style={styles.addButton}>
              <Plus size={22} color="#111827" accessible={false} />
              <Text style={styles.addText}>Tambah Kelas</Text>
            </ClassButton>
          </View>

          <ClassRequestStatus loading={query.loading} error={query.error} hasData={query.data !== undefined}
            onRefresh={() => { void query.refresh(); }} />
          <View style={styles.table}>
            <View style={[styles.row, styles.tableHeader]}>
              <Text style={[styles.headerText, styles.nameColumn]}>Kelas</Text>
              <Text style={[styles.headerText, styles.countColumn, isTablet && styles.countTablet,
                largeText && styles.countLarge]}>Siswa</Text>
              <Text style={[styles.headerText, styles.yearColumn, isTablet && styles.yearTablet,
                largeText && styles.yearLarge]}>Tahun</Text>
              {!largeText && <Text style={[styles.headerText, styles.detailColumn]}>Detail</Text>}
            </View>
            {classes.map((classroom, index) => (
              <View key={classroom.id} style={[styles.row, index % 2 === 0 ? styles.rowDark : styles.rowLight,
                largeText && styles.stackedRow]}>
                <View style={[styles.cells, largeText && styles.fullWidth]}>
                  <Text style={[styles.cellText, styles.nameColumn]}>{classroom.className}</Text>
                  <Text accessibilityLabel={`${classroom.studentCount} siswa`}
                    style={[styles.cellText, styles.countColumn, isTablet && styles.countTablet,
                      largeText && styles.countLarge]}>
                    {classroom.studentCount}
                  </Text>
                  <Text style={[styles.cellText, styles.yearColumn, isTablet && styles.yearTablet,
                    largeText && styles.yearLarge]}>{classroom.createdAt.slice(0, 4)}</Text>
                </View>
                <View style={[styles.rowActions, largeText && styles.fullWidth]}>
                  {largeText && <Text style={styles.detailLabel}>Detail</Text>}
                  <View style={[styles.detailColumn, styles.rowActions]}>
                    <ClassButton label={`Riwayat ${classroom.className}`} disabled={!canManage}
                      onPress={() => setDetail({ classId: classroom.id, kind: 'history' })}>
                      <Files size={24} color="#000000" strokeWidth={2.5} accessible={false} />
                    </ClassButton>
                    <ClassButton label={`Lihat siswa ${classroom.className}`} disabled={!canManage}
                      onPress={() => setDetail({ classId: classroom.id, kind: 'students' })}>
                      <Eye size={25} color="#000000" strokeWidth={2.5} accessible={false} />
                    </ClassButton>
                    <ClassButton label={`Hapus ${classroom.className}`} disabled={!canManage || mutation.busy}
                      onPress={() => { mutation.clearError(); setDialog({ type: 'delete', classroom }); }}>
                      <Trash2 size={24} color="#000000" strokeWidth={2.5} accessible={false} />
                    </ClassButton>
                  </View>
                </View>
              </View>
            ))}
            {query.data && classes.length === 0 && !query.loading && !query.error && (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>Belum ada kelas</Text>
                <Text style={styles.subtitle}>Ketuk Tambah Kelas untuk membuat kelas pertama Anda.</Text>
              </View>
            )}
          </View>

          <Text style={styles.previewNotice}>
            Tahun menunjukkan tahun kelas dibuat.
          </Text>
          {announcement !== '' && <Text accessibilityLiveRegion="polite" style={styles.announcement}>{announcement}</Text>}
        </View>
      </ScrollView>

      {dialog?.type === 'create' && (
        <ClassDialog title="Tambah Kelas" description="Menambahkan kelas baru" onClose={closeDialog}>
          <Field label="Nama Kelas" value={className} onChangeText={(value) => { setClassName(value); setError(''); }}
            autoFocus maxLength={255} editable={!mutation.busy} returnKeyType="done" onSubmitEditing={() => { void addClass(); }} />
          {error !== '' && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
          {mutation.error !== '' && <Text accessibilityRole="alert" style={styles.error}>{mutation.error}</Text>}
          <Text accessibilityLiveRegion="polite" style={styles.dialogNote}>
            {mutation.busy ? 'Menyimpan kelas…' : 'Kelas akan disimpan ke akun Anda.'}
          </Text>
          <ClassDialogActions onCancel={closeDialog} onConfirm={() => { void addClass(); }} busy={mutation.busy}
            confirmLabel="Simpan kelas" />
        </ClassDialog>
      )}
      {dialog?.type === 'delete' && (
        <ClassDialog title="Hapus Kelas?"
          description={`Hapus ${dialog.classroom.className} beserta seluruh keanggotaannya? Akun dan riwayat siswa tetap tersimpan.`}
          onClose={closeDialog}>
          {mutation.error !== '' && <Text accessibilityRole="alert" style={styles.error}>{mutation.error}</Text>}
          {mutation.busy && <Text accessibilityLiveRegion="polite" style={styles.dialogNote}>Menghapus kelas…</Text>}
          <ClassDialogActions destructive onCancel={closeDialog} onConfirm={() => { void deleteClass(dialog.classroom); }}
            busy={mutation.busy} confirmLabel={`Konfirmasi hapus ${dialog.classroom.className}`} />
        </ClassDialog>
      )}
      {dialog?.type === 'created' && <ClassDialog title="Kelas Berhasil Dibuat"
        description={`${dialog.className} sudah ditambahkan ke daftar kelas Anda.`} onClose={closeDialog}>
        <ClassButton label="Konfirmasi kelas berhasil dibuat" onPress={closeDialog} style={styles.addButton}>
          <Text style={styles.addText}>OK</Text>
        </ClassButton>
      </ClassDialog>}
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
  heading: { alignItems: 'center', gap: 4, marginTop: 14, marginBottom: 20 },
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
  nameColumn: { flex: 1, minWidth: 0, paddingHorizontal: 2 },
  countColumn: { width: 40 },
  countTablet: { width: 90 },
  countLarge: { width: 80 },
  yearColumn: { width: 46 },
  yearTablet: { width: 100 },
  yearLarge: { width: 90 },
  detailColumn: { width: 144 },
  cells: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  stackedRow: { flexDirection: 'column', alignItems: 'stretch', paddingVertical: 8 },
  fullWidth: { flex: 0, width: '100%' },
  detailLabel: { flex: 1, color: '#374151', fontSize: 13, paddingHorizontal: 2 },
  rowActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowDark: { backgroundColor: '#D9D9D9' },
  rowLight: { backgroundColor: '#EEEEEE' },
  cellText: { color: '#111827', fontSize: 13, fontWeight: '600', textAlign: 'center', paddingVertical: 10 },
  empty: { backgroundColor: '#EEEEEE', padding: 24, gap: 8 },
  emptyTitle: { color: '#111827', fontSize: 17, fontWeight: '600', textAlign: 'center' },
  previewNotice: { color: '#4B5563', fontSize: 13, lineHeight: 20, marginTop: 16 },
  announcement: { color: '#374151', fontSize: 14, lineHeight: 20, marginTop: 8 },
  error: { color: '#9B1C1C', fontSize: 15, lineHeight: 22 },
  dialogNote: { color: '#4B5563', fontSize: 14, lineHeight: 21, textAlign: 'center' },
});

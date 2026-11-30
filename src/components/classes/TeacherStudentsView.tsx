import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Plus, Trash2 } from 'lucide-react-native';
import { AppDialog, DialogActions, DialogButton } from '../AppDialog';
import { classesApi, type ClassStudent, type ClassSummary } from '../../classes/api';
import { useClassMutation, useClassQuery } from '../../classes/useClassRequests';
import { ClassRequestStatus } from './ClassRequestStatus';
import { TeacherDetailLayout } from './TeacherDetailLayout';

export function TeacherStudentsView({ accountId, classroom, onBack, onHome, onMembershipChanged }:
  { accountId: string; classroom: ClassSummary; onBack: () => void; onHome: () => void; onMembershipChanged: () => void }) {
  const load = useCallback((credential: string, signal: AbortSignal) =>
    classesApi.students(credential, classroom.id, signal), [classroom.id]);
  const query = useClassQuery(accountId, load);
  const mutation = useClassMutation(accountId);
  const [codeOpen, setCodeOpen] = useState(false);
  const [removing, setRemoving] = useState<ClassStudent | null>(null);
  const [announcement, setAnnouncement] = useState('');
  function closeRemoval() { if (!mutation.busy) { setRemoving(null); mutation.clearError(); } }
  async function removeStudent() {
    if (!removing) return;
    const student = removing;
    const result = await mutation.run((credential, signal) =>
      classesApi.removeStudent(credential, classroom.id, student.id, signal));
    if (!result.ok) return;
    query.update((current) => current.filter((item) => item.id !== student.id));
    setRemoving(null);
    setAnnouncement(`${student.username} sudah dikeluarkan dari kelas.`);
    onMembershipChanged();
    void query.refresh();
  }
  return (
    <>
      <TeacherDetailLayout title="Kelas dan Siswa" className={classroom.className} onBack={onBack} onHome={onHome}
        notice="Daftar siswa yang terdaftar dalam kelas Anda.">
        <View style={styles.toolbar}>
          <DialogButton label="Tambah Siswa, belum tersedia" onPress={() => setCodeOpen(true)} style={styles.add}>
            <Plus size={22} color="#111827" accessible={false} />
            <Text style={styles.addText}>Tambah Siswa</Text>
          </DialogButton>
        </View>
        <Text style={styles.note}>Menambah siswa dengan kode kelas belum tersedia.</Text>
        <ClassRequestStatus loading={query.loading} error={query.error} hasData={query.data !== undefined}
          onRefresh={() => { void query.refresh(); }} />
        <View>
          <View style={[styles.row, styles.header]}>
            <Text style={[styles.headerText, styles.number]}>No.</Text>
            <Text style={[styles.headerText, styles.name]}>Siswa</Text>
            <Text style={[styles.headerText, styles.detail]}>Detail</Text>
          </View>
          {(query.data ?? []).map((student, index) => (
            <View key={student.id} style={[styles.row, { backgroundColor: index % 2 === 0 ? '#D9D9D9' : '#EEEEEE' }]}>
              <Text style={[styles.cell, styles.number]}>{index + 1}</Text>
              <Text style={[styles.cell, styles.name]}>{student.username}</Text>
              <View style={styles.detail}>
                <DialogButton label={`Hapus ${student.username} dari kelas`} disabled={query.loading || !!query.error}
                  onPress={() => { mutation.clearError(); setRemoving(student); }}>
                  <Trash2 size={24} color="#111827" strokeWidth={2.5} accessible={false} />
                </DialogButton>
              </View>
            </View>
          ))}
          {query.data?.length === 0 && !query.loading && !query.error && <Text style={styles.empty}>Belum ada siswa dalam kelas ini.</Text>}
        </View>
        {announcement !== '' && <Text accessibilityLiveRegion="polite" style={styles.note}>{announcement}</Text>}
      </TeacherDetailLayout>
      {codeOpen && <AppDialog title="Kode Kelas Belum Tersedia"
        description="Siswa belum dapat bergabung menggunakan kode kelas." onClose={() => setCodeOpen(false)}>
        <DialogButton label="Tutup" onPress={() => setCodeOpen(false)}><Text style={styles.addText}>Tutup</Text></DialogButton>
      </AppDialog>}
      {removing && <AppDialog title="Hapus Siswa dari Kelas?"
        description={`Keluarkan ${removing.username} dari ${classroom.className}? Akun siswa dan riwayatnya tetap tersimpan.`}
        onClose={closeRemoval}>
        {mutation.error !== '' && <Text accessibilityRole="alert" style={styles.error}>{mutation.error}</Text>}
        {mutation.busy && <Text accessibilityLiveRegion="polite" style={styles.note}>Mengeluarkan siswa…</Text>}
        <DialogActions onCancel={closeRemoval} confirmLabel="Konfirmasi keluarkan siswa" busy={mutation.busy}
          onConfirm={() => { void removeStudent(); }} />
      </AppDialog>}
    </>
  );
}

const styles = StyleSheet.create({
  toolbar: { alignItems: 'flex-end' },
  add: { flexDirection: 'row', gap: 6, padding: 12, maxWidth: '100%', backgroundColor: '#BDBDBD', borderColor: '#525252' },
  addText: { fontSize: 15, fontWeight: '700', color: '#111827', flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 8, minHeight: 60 },
  header: { backgroundColor: '#3F3F3F', minHeight: 36 },
  headerText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', textAlign: 'center' },
  number: { width: '18%' },
  name: { flex: 1, paddingHorizontal: 8 },
  detail: { width: '25%', alignItems: 'center' },
  cell: { color: '#111827', fontSize: 15, fontWeight: '600', textAlign: 'center' },
  empty: { backgroundColor: '#EEEEEE', padding: 24, fontSize: 16, color: '#4B5563', textAlign: 'center' },
  note: { color: '#4B5563', fontSize: 14, lineHeight: 21 },
  error: { color: '#9B1C1C', fontSize: 15, lineHeight: 22 },
});

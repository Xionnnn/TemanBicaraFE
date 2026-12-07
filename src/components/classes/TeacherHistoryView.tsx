import { useCallback, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { classesApi, type ClassSummary, type StudentActivity } from '../../classes/api';
import { useClassQuery } from '../../classes/useClassRequests';
import { TeacherDetailLayout } from './TeacherDetailLayout';
import { ClassRequestStatus } from './ClassRequestStatus';
import { ClassButton } from './ClassDialog';

type Bar = { id: string; name: string; value: number; detail: string };

function ActivityChart({ title, caption, bars }: { title: string; caption: string; bars: Bar[] }) {
  const maximum = Math.max(1, ...bars.map((bar) => bar.value));
  return (
    <View style={styles.chart}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.caption}>{caption}</Text>
      {bars.map((bar) => (
        <View key={bar.id} style={styles.barRow} accessible
          accessibilityLabel={`${bar.name}, ${bar.detail}: ${bar.value}`}>
          <View style={styles.barLabel}>
            <Text style={styles.studentLabel}>{bar.name}</Text>
            <Text style={styles.caption}>{bar.detail}</Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.bar, { width: `${bar.value / maximum * 100}%` }]} />
          </View>
          <Text style={styles.value}>{bar.value}</Text>
        </View>
      ))}
      {bars.length === 0 && <Text style={styles.empty}>Belum ada siswa dalam kelas ini.</Text>}
    </View>
  );
}

export function TeacherHistoryView({ accountId, classroom, onBack, onHome }:
  { accountId: string; classroom: ClassSummary; onBack: () => void; onHome: () => void }) {
  const load = useCallback((credential: string, signal: AbortSignal) =>
    classesApi.activitySummary(credential, classroom.id, signal), [classroom.id]);
  const query = useClassQuery(accountId, load);
  const report = !query.loading && !query.error ? query.data : undefined;
  const hasHistory = report?.students.some(student => student.messageCount > 0) ?? false;
  const { width, fontScale } = useWindowDimensions();
  const sideBySide = width >= 900 && fontScale <= 1.3;
  const mostUsed = (report?.students ?? []).map((student) => {
    const top = student.words[0];
    return { id: student.id, name: student.username, value: top?.frequency ?? 0, detail: top?.word ?? 'Belum ada kata tercatat' };
  });
  const totals = (report?.students ?? []).map((student) => ({
    id: student.id, name: student.username, value: student.totalWords, detail: 'Total penggunaan kata',
  }));
  return (
    <TeacherDetailLayout title="Riwayat Kelas dan Siswa" className={report?.className ?? classroom.className}
      onBack={onBack} onHome={onHome} notice="Menampilkan aktivitas yang telah diterima server. Aktivitas di perangkat bisa belum tercakup.">
      <ClassRequestStatus loading={query.loading} error={query.error} onRefresh={() => { void query.refresh(); }}
        refreshLabel="Perbarui laporan" loadingMessage="Memuat laporan aktivitas…" />
      {report && <>
        <Text style={styles.caption}>Aktivitas siswa aktif sejak bergabung pada keanggotaan saat ini.</Text>
        <Text style={styles.caption}>Data server per {new Date(report.asOf).toLocaleString('id-ID')}.</Text>
        <Text style={styles.caption}>Setiap kemunculan kartu dalam kalimat tercatat dihitung satu penggunaan kata.</Text>
        {report.students.some(student => student.ignoredMessageCount > 0) && <Text accessibilityRole="alert" style={styles.warning}>
          Sebagian aktivitas tidak dapat dihitung karena format datanya belum didukung. Angka di bawah hanya mencakup aktivitas yang dapat dihitung.
        </Text>}
        {!hasHistory && <Text style={styles.empty}>{report.students.length
          ? 'Belum ada riwayat kelas dan siswa yang dapat ditampilkan dari data server.' : 'Belum ada siswa dalam kelas ini.'}</Text>}
        {hasHistory && <><View style={[styles.charts, sideBySide && styles.chartsWide]}>
          <ActivityChart title="Kata yang paling sering digunakan" caption="Frekuensi penggunaan kata teratas setiap siswa." bars={mostUsed} />
          <ActivityChart title="Jumlah Kata per Siswa" caption="Total penggunaan kata setiap siswa." bars={totals} />
        </View>
        <Text accessibilityRole="header" style={styles.title}>Riwayat Per Siswa</Text>
        {report.students.length === 0 && <Text style={styles.empty}>Belum ada siswa dalam kelas ini.</Text>}
        {report.students.map(student => <StudentHistory key={student.id} student={student} />)}
        </>}
      </>}
    </TeacherDetailLayout>
  );
}

function StudentHistory({ student }: { student: StudentActivity }) {
  const [visibleWords, setVisibleWords] = useState(20);
  return (
    <View style={styles.studentHistory}>
      <Text accessibilityRole="header" style={styles.studentTitle}>{student.username}</Text>
      <Text style={styles.caption}>{student.totalWords} penggunaan kata dari {student.messageCount} kalimat tercatat.</Text>
      {student.ignoredMessageCount > 0 && <Text style={styles.warning}>
        {student.ignoredMessageCount} aktivitas tidak dihitung karena format datanya belum didukung.
      </Text>}
      <Text style={styles.sectionTitle}>Kata yang paling sering digunakan</Text>
      <View>
        <View style={[styles.tableRow, styles.header]}>
          <Text style={[styles.headerText, styles.rank]}>Urutan</Text>
          <Text style={[styles.headerText, styles.word]}>Kata</Text>
          <Text style={[styles.headerText, styles.frequency]}>Frekuensi</Text>
        </View>
        {student.words.slice(0, visibleWords).map((item, index) => (
          <View key={item.word} style={[styles.tableRow, { backgroundColor: index % 2 === 0 ? '#D9D9D9' : '#EEEEEE' }]}>
            <Text style={[styles.cell, styles.rank]}>{index + 1}</Text>
            <Text style={[styles.cell, styles.word]}>{item.word}</Text>
            <Text style={[styles.cell, styles.frequency]}>{item.frequency}</Text>
          </View>
        ))}
        {student.words.length === 0 && <Text style={styles.empty}>Belum ada aktivitas yang dapat dihitung dari data server untuk siswa ini.</Text>}
        {student.words.length > visibleWords && <ClassButton label={`Tampilkan lebih banyak kata ${student.username}`}
          onPress={() => setVisibleWords(current => current + 20)} style={styles.more}>
          <Text style={styles.moreText}>Tampilkan Lebih Banyak Kata</Text>
        </ClassButton>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  charts: { gap: 28 },
  chartsWide: { flexDirection: 'row', alignItems: 'flex-start' },
  chart: { flex: 1, gap: 12, minWidth: 0 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#111827', textAlign: 'center' },
  caption: { fontSize: 13, color: '#4B5563', textAlign: 'center' },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 },
  barLabel: { width: '32%', gap: 4 },
  studentLabel: { color: '#111827', fontSize: 14, fontWeight: '600', textAlign: 'center' },
  track: { flex: 1, height: 24, backgroundColor: '#EEEEEE', borderLeftWidth: 2, borderColor: '#111827' },
  bar: { height: '100%', backgroundColor: '#525252' },
  value: { width: '15%', fontSize: 14, fontWeight: '600', color: '#111827', textAlign: 'center' },
  title: { fontSize: 25, fontWeight: '700', color: '#111827', textAlign: 'center', marginTop: 12 },
  studentHistory: { gap: 12, marginBottom: 16 },
  studentTitle: { fontSize: 23, fontWeight: '700', color: '#111827', textAlign: 'center' },
  tableRow: { flexDirection: 'row', alignItems: 'center', padding: 8, minHeight: 40 },
  header: { backgroundColor: '#3F3F3F' },
  headerText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700', textAlign: 'center' },
  rank: { width: '23%' },
  word: { flex: 1, paddingHorizontal: 6 },
  frequency: { width: '32%' },
  cell: { color: '#111827', fontSize: 14, fontWeight: '600', textAlign: 'center' },
  empty: { color: '#4B5563', fontSize: 15, lineHeight: 22, textAlign: 'center', padding: 20 },
  warning: { color: '#8A3413', fontSize: 15, lineHeight: 22, textAlign: 'center' },
  more: { alignSelf: 'center', padding: 12, marginTop: 12, backgroundColor: '#EEEEEE', borderColor: '#525252', minHeight: 52 },
  moreText: { color: '#111827', fontSize: 15, fontWeight: '600', textAlign: 'center' },
});

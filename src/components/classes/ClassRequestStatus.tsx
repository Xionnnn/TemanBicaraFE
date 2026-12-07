import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { ClassButton } from './ClassDialog';

export function ClassRequestStatus({ loading, error, onRefresh, hasData = false,
  refreshLabel = 'Perbarui daftar', loadingMessage = 'Memuat data kelas…' }:
  { loading: boolean; error: string; onRefresh: () => void; hasData?: boolean;
    refreshLabel?: string; loadingMessage?: string }) {
  return <View style={styles.container}>
    {loading && <View style={styles.loading}>
      <ActivityIndicator color="#374151" />
      <Text accessibilityLiveRegion="polite" style={styles.text}>{loadingMessage}</Text>
    </View>}
    {error !== '' && <>
      <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
      {hasData && <Text style={styles.text}>Data yang tampil belum diperbarui.</Text>}
    </>}
    <ClassButton label={refreshLabel} onPress={onRefresh} disabled={loading} style={styles.refresh}>
      <Text style={styles.refreshText}>{error ? 'Coba lagi' : refreshLabel}</Text>
    </ClassButton>
  </View>;
}

const styles = StyleSheet.create({
  container: { gap: 8, marginBottom: 12 },
  loading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  text: { fontSize: 15, lineHeight: 22, color: '#4B5563', textAlign: 'center', flexShrink: 1 },
  error: { fontSize: 15, lineHeight: 22, color: '#9B1C1C', textAlign: 'center' },
  refresh: { alignSelf: 'center', paddingHorizontal: 14, backgroundColor: '#EEEEEE', borderColor: '#525252' },
  refreshText: { color: '#111827', fontSize: 14, fontWeight: '600', textAlign: 'center' },
});

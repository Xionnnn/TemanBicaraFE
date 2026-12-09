import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Action } from '../AuthForm';
import type { PlaybackState } from '../../speech/PlaybackController';

type Props = {
  visible: boolean;
  state: PlaybackState;
  busy: boolean;
  onClose(): void;
  onChoose(identifier: string): void;
  onTest(): void;
  onRetry(): void;
  onStop(): void;
};

export function SpeechSettings({ visible, state, busy, onClose, onChoose, onTest, onRetry, onStop }: Props) {
  return <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
    <View style={styles.backdrop}>
      <View style={styles.panel} accessibilityViewIsModal>
        <ScrollView contentContainerStyle={styles.content}>
          <Text accessibilityRole="header" style={styles.title}>Suara Bahasa Indonesia</Text>
          <Text style={styles.text}>Pilih suara, lalu tekan Uji suara. Untuk memastikan suara dapat dipakai tanpa internet,
            aktifkan mode pesawat dan coba lagi. Suara tidak diputar otomatis.</Text>
          {state.status === 'loading' && <Text accessibilityLiveRegion="polite" style={styles.text}>Memuat daftar suara…</Text>}
          {state.status !== 'loading' && state.voices.length === 0 && <Text style={styles.text}>
            Suara Indonesia belum tersedia. Buka pengaturan Android dan cari Teks ke ucapan. Pilih engine,
            lalu pasang data suara Bahasa Indonesia. Unduhan awal mungkin memerlukan internet. Setelah selesai, tekan Muat ulang suara.
          </Text>}
          <View accessibilityRole="radiogroup">
            {state.voices.map(voice => <Pressable key={voice.identifier} accessibilityRole="radio"
              accessibilityLabel={`${voice.name}, ${voice.language}`}
              accessibilityState={{ checked: state.selectedId === voice.identifier, disabled: busy }}
              disabled={busy} onPress={() => onChoose(voice.identifier)}
              style={({ pressed }) => [styles.voice, state.selectedId === voice.identifier && styles.selected, pressed && styles.pressed]}>
              <Text style={styles.voiceName}>{state.selectedId === voice.identifier ? 'Dipilih: ' : ''}{voice.name}</Text>
              <Text style={styles.text}>{voice.language}</Text>
            </Pressable>)}
          </View>
          {!!state.error && <Text accessibilityRole="alert" style={styles.error}>{state.error}</Text>}
          {state.status === 'starting' && <Text accessibilityLiveRegion="polite" style={styles.text}>Menyiapkan suara…</Text>}
          {state.status === 'speaking' && <Text accessibilityLiveRegion="polite" style={styles.text}>Membaca: {state.text}</Text>}
          {state.status === 'stopping' && <Text accessibilityLiveRegion="polite" style={styles.text}>Menghentikan suara…</Text>}
          <Action title="Uji suara" disabled={busy || !state.selectedId} onPress={onTest} />
          {['starting', 'speaking'].includes(state.status) && <Action title="Hentikan suara" onPress={onStop} />}
          <Action title="Muat ulang suara" disabled={busy} onPress={onRetry} />
          <Action title="Tutup" onPress={onClose} />
        </ScrollView>
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#00000099', justifyContent: 'center', alignItems: 'center', padding: 16 },
  panel: { width: '100%', maxWidth: 480, maxHeight: '90%', backgroundColor: '#FAFAFA', borderRadius: 12 },
  content: { padding: 20, gap: 16 },
  title: { fontSize: 22, fontWeight: '700', color: '#17202E' },
  text: { fontSize: 16, lineHeight: 24, color: '#17202E' },
  voice: { minHeight: 56, borderWidth: 2, borderColor: '#737373', borderRadius: 8, padding: 12, marginBottom: 12 },
  selected: { borderColor: '#17202E', backgroundColor: '#E5E7EB' },
  voiceName: { fontSize: 16, fontWeight: '700', color: '#17202E', flexShrink: 1 },
  error: { fontSize: 16, lineHeight: 24, color: '#9F1239' },
  pressed: { opacity: 0.7 },
});

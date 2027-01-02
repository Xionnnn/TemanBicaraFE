import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { CategoryBar } from './CategoryBar';
import { PecsCardGrid } from './PecsCardGrid';
import { PecsHeader } from './PecsHeader';
import { SentenceStrip } from './SentenceStrip';
import { useCatalog } from '../../catalog/useCatalog';
import { resolveAssetImage } from '../../catalog/images';
import { catalogBackground, readableTextColor } from '../../catalog/color';
import { Action } from '../AuthForm';
import { usePecsActivity } from '../../activity/usePecsActivity';
import type { HistoryItem } from '../../activity/historyStore';
import type { PecsCard, SentenceItem } from './types';
import { useSentenceSpeech } from '../../speech/useSentenceSpeech';
import { SpeechSettings } from './SpeechSettings';
import { SHOW_MISSING_VOICE_NOTICE, SHOW_SPEECH_SETTINGS } from '../../speech/config';

export function PecsCommunicationScreen({ accountId }: { accountId: string }) {
  const router = useRouter();
  const [sentenceItems, setSentenceItems] = useState<SentenceItem[]>([]);
  const sentence = useRef<SentenceItem[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const { state, retry } = useCatalog(accountId);
  const catalog = state.status === 'ready' ? state.catalog : null;
  const selected = catalog?.dictionaries.find(dictionary => dictionary.id === selectedCategoryId)
    ?? catalog?.dictionaries[0];
  const selectedId = selected?.id ?? '';
  const backgroundColor = catalogBackground(selected?.color);
  const textColor = readableTextColor(backgroundColor);
  const speech = useSentenceSpeech(accountId);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const resetSentence = useCallback(() => {
    sentence.current = []; setSentenceItems([]); setSettingsVisible(false);
  }, []);
  const activity = usePecsActivity(accountId, resetSentence);

  // Filter cards by selected category
  const filteredCards = useMemo(() => {
    return (catalog?.assetsByDictionary[selectedId] ?? []).map(card => ({
      id: card.id, name: card.name, category: selectedId, image: resolveAssetImage(card),
      activity: { assetId: card.id, label: card.name, image: { path: card.path, sourceType: card.sourceType } } satisfies HistoryItem,
    }));
  }, [catalog, selectedId]);

  // Append card to sentence strip
  const handleSelectCard = (card: PecsCard) => {
    const newItem: SentenceItem = {
      instanceId: `${card.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      card,
    };
    sentence.current = [...sentence.current, newItem];
    setSentenceItems(sentence.current);
    if (card.activity) activity.select(card.activity);
  };

  // Remove individual card from strip
  const handleRemoveItem = (instanceId: string) => {
    sentence.current = sentence.current.filter(item => item.instanceId !== instanceId);
    setSentenceItems(sentence.current);
  };

  // Clear entire sentence strip
  const handleClearStrip = () => {
    void speech.stop();
    resetSentence();
    activity.clear();
  };

  const handleSpeakSentence = () => {
    const items = sentence.current;
    if (!items.length) return;
    if (!speech.state.selectedId && (SHOW_MISSING_VOICE_NOTICE || SHOW_SPEECH_SETTINGS)) {
      if (SHOW_SPEECH_SETTINGS) setSettingsVisible(true);
      else void speech.refresh();
      return;
    }
    const snapshots = items.flatMap(item => item.card.activity ? [{ ...item.card.activity,
      image: item.card.activity.image ? { ...item.card.activity.image } : undefined }] : []);
    speech.play(items.map(item => item.card.name).join(' '), () => { activity.complete(snapshots); });
  };

  const closeSpeechSettings = () => { void speech.stop(); setSettingsVisible(false); };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={[styles.container, { backgroundColor }]}>
        {/* Top Header: Home, Trash, Speaker */}
        <PecsHeader
          onGoHome={() => { void speech.stop(); router.replace('/home'); }}
          onClearStrip={handleClearStrip}
          onSpeakSentence={handleSpeakSentence}
          isStripEmpty={sentenceItems.length === 0}
          isSpeechBusy={speech.busy}
        />

        {SHOW_SPEECH_SETTINGS && <View style={styles.speechControls}>
          <Text style={[styles.speechStatus, { color: textColor }]}>{speech.state.status === 'loading' ? 'Menyiapkan suara…'
            : speech.state.selectedId ? 'Suara Indonesia siap' : 'Suara Indonesia belum tersedia'}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Atur suara Bahasa Indonesia"
            disabled={speech.busy && speech.state.status !== 'loading'}
            accessibilityState={{ disabled: speech.busy && speech.state.status !== 'loading' }}
            onPress={() => setSettingsVisible(true)} style={({ pressed }) => [styles.settingsButton, pressed && { opacity: 0.7 }]}>
            <Text style={styles.settingsText}>Atur suara</Text>
          </Pressable>
        </View>}
        {SHOW_MISSING_VOICE_NOTICE && !SHOW_SPEECH_SETTINGS && !speech.busy && !speech.state.selectedId && <View style={{ padding: 12, gap: 8 }}>
          <Text style={styles.activityError}>Suara Indonesia belum tersedia. Pasang data suara Bahasa Indonesia
            melalui pengaturan Teks ke ucapan di perangkat, lalu coba lagi.</Text>
          <Action title="Coba lagi suara" onPress={() => { void speech.refresh(); }} />
        </View>}
        {['starting', 'speaking', 'stopping'].includes(speech.state.status) && (
          <View style={styles.feedbackBanner} accessibilityLiveRegion="polite">
            <Text style={styles.feedbackText}>{speech.state.status === 'speaking' ? `Membaca: ${speech.state.text}`
              : speech.state.status === 'starting' ? 'Menyiapkan pembacaan…' : 'Menghentikan suara…'}</Text>
          </View>
        )}
        {!!speech.state.error && <Text accessibilityRole="alert" style={styles.activityError}>{speech.state.error}</Text>}
        {!!activity.error && <Text accessibilityRole="alert" style={styles.activityError}>{activity.error}</Text>}
        {SHOW_SPEECH_SETTINGS && <SpeechSettings visible={settingsVisible} state={speech.state} busy={speech.busy}
          onClose={closeSpeechSettings} onChoose={speech.chooseVoice}
          onTest={() => { speech.play('Halo, saya menggunakan Teman Bicara.'); }}
          onRetry={() => { void speech.refresh(); }} onStop={() => { void speech.stop(); }} />}

        {/* Sentence Strip */}
        <SentenceStrip
          items={sentenceItems}
          onRemoveItem={handleRemoveItem}
        />

        {/* Category Bar ("Kamus") with Left/Right Arrows */}
        <CategoryBar
          categories={catalog?.dictionaries ?? []}
          selectedCategoryId={selectedId}
          onSelectCategory={setSelectedCategoryId}
          largeTabletLandscape
        />

        {state.status === 'loading' && <ActivityIndicator accessibilityLabel="Memuat katalog" color={textColor} />}
        {state.status === 'error' && <View style={{ padding: 16, gap: 8 }}>
          <Text accessibilityRole="alert" style={{ color: textColor }}>Katalog belum dapat dimuat.</Text>
          <Action title="Coba lagi" onPress={retry} />
        </View>}
        {catalog && filteredCards.length === 0 && <Text style={{ color: textColor, padding: 16, textAlign: 'center' }}>
          {catalog.dictionaries.length ? 'Kamus ini belum berisi gambar.' : 'Belum ada kamus gambar.'}
        </Text>}

        {/* 2x2 Grid of Picture Cards with Up/Down Arrows */}
        <PecsCardGrid
          cards={filteredCards}
          onSelectCard={handleSelectCard}
          largeNavigation
          backgroundColor={backgroundColor}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  container: {
    flex: 1,
  },
  feedbackBanner: {
    backgroundColor: '#FEF3C7',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderColor: '#F59E0B',
    alignItems: 'center',
  },
  feedbackText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#92400E',
  },
  activityError: { color: '#FFFFFF', backgroundColor: '#3F4940', padding: 8, fontSize: 16 },
  speechControls: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, paddingHorizontal: 12, paddingVertical: 4 },
  speechStatus: { fontSize: 16, flexGrow: 1, flexShrink: 1, flexBasis: 160 },
  settingsButton: { minHeight: 48, minWidth: 100, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12,
    backgroundColor: '#F3F4F6', borderRadius: 8 },
  settingsText: { color: '#17202E', fontSize: 16, fontWeight: '700' },
});

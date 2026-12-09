import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { CategoryBar } from './CategoryBar';
import { PecsCardGrid } from './PecsCardGrid';
import { PecsHeader } from './PecsHeader';
import { SentenceStrip } from './SentenceStrip';
import { useCatalog } from '../../catalog/useCatalog';
import { resolveAssetImage } from '../../catalog/images';
import { Action } from '../AuthForm';
import { usePecsActivity } from '../../activity/usePecsActivity';
import type { HistoryItem } from '../../activity/historyStore';
import type { PecsCard, SentenceItem } from './types';
import { useSentenceSpeech } from '../../speech/useSentenceSpeech';

export function PecsCommunicationScreen({ accountId }: { accountId: string }) {
  const router = useRouter();
  const [sentenceItems, setSentenceItems] = useState<SentenceItem[]>([]);
  const sentence = useRef<SentenceItem[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const { state, retry } = useCatalog(accountId);
  const catalog = state.status === 'ready' ? state.catalog : null;
  const selectedId = catalog?.dictionaries.find(dictionary => dictionary.id === selectedCategoryId)?.id
    ?? catalog?.dictionaries[0]?.id ?? '';
  const { speech, state: speechState, busy: speechBusy } = useSentenceSpeech(accountId);
  const resetSentence = useCallback(() => {
    speech.stop();
    sentence.current = []; setSentenceItems([]);
  }, [speech]);
  const activity = usePecsActivity(accountId, resetSentence);

  const filteredCards = useMemo(() => {
    return (catalog?.assetsByDictionary[selectedId] ?? []).map(card => ({
      id: card.id, name: card.name, category: selectedId, image: resolveAssetImage(card),
      activity: { assetId: card.id, label: card.name, image: { path: card.path, sourceType: card.sourceType } } satisfies HistoryItem,
    }));
  }, [catalog, selectedId]);

  const handleSelectCard = (card: PecsCard) => {
    const newItem: SentenceItem = {
      instanceId: `${card.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      card,
    };
    sentence.current = [...sentence.current, newItem];
    setSentenceItems(sentence.current);
    if (card.activity) activity.select(card.activity);
  };

  const handleRemoveItem = (instanceId: string) => {
    sentence.current = sentence.current.filter(item => item.instanceId !== instanceId);
    setSentenceItems(sentence.current);
  };

  const handleClearStrip = () => {
    resetSentence();
    activity.clear();
  };

  const handleSpeakSentence = () => {
    const items = sentence.current.map(({ card }) => ({
      ...card.activity, assetId: card.id, label: card.name,
    }));
    speech.speak(items, activity.complete);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.container}>
        <PecsHeader
          onGoHome={() => { speech.stop(); router.replace('/home'); }}
          onClearStrip={handleClearStrip}
          onSpeakSentence={handleSpeakSentence}
          isStripEmpty={sentenceItems.length === 0}
          isSpeaking={speechBusy}
        />

        {speechBusy && (
          <View style={styles.feedbackBanner} accessibilityLiveRegion="polite">
            <Text style={styles.feedbackText}>{speechState.phase === 'playing'
              ? `Membacakan: ${speechState.text}` : 'Menyiapkan suara…'}</Text>
          </View>
        )}
        {!!speechState.error && <Text accessibilityRole="alert" style={styles.activityError}>{speechState.error}</Text>}
        {!!activity.error && <Text accessibilityRole="alert" style={styles.activityError}>{activity.error}</Text>}

        <SentenceStrip
          items={sentenceItems}
          onRemoveItem={handleRemoveItem}
        />

        <CategoryBar
          categories={catalog?.dictionaries ?? []}
          selectedCategoryId={selectedId}
          onSelectCategory={setSelectedCategoryId}
          largeTabletLandscape
        />

        {state.status === 'loading' && <ActivityIndicator accessibilityLabel="Memuat katalog" color="#FFFFFF" />}
        {state.status === 'error' && <View style={{ padding: 16, gap: 8 }}>
          <Text accessibilityRole="alert" style={{ color: '#FFFFFF' }}>Katalog belum dapat dimuat.</Text>
          <Action title="Coba lagi" onPress={retry} />
        </View>}
        {catalog && filteredCards.length === 0 && <Text style={{ color: '#FFFFFF', padding: 16, textAlign: 'center' }}>
          {catalog.dictionaries.length ? 'Kamus ini belum berisi gambar.' : 'Belum ada kamus gambar.'}
        </Text>}

        <PecsCardGrid
          cards={filteredCards}
          onSelectCard={handleSelectCard}
          largeNavigation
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
    backgroundColor: '#3F4940',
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
});

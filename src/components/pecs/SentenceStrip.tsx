import { useRef, type ElementRef } from 'react';
import {
  Pressable,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { PecsPlaceholder } from './PecsIcons';
import type { SentenceItem } from './types';

type SentenceStripProps = {
  items: SentenceItem[];
  onRemoveItem: (instanceId: string) => void;
};

export function SentenceStrip({ items, onRemoveItem }: SentenceStripProps) {
  const scrollRef = useRef<ElementRef<typeof ScrollView>>(null);
  const { width, height } = useWindowDimensions();
  const isTablet = width >= 600;
  const isLandscape = width > height;
  const placeholderSize = isLandscape ? 44 : isTablet ? 68 : 58;

  return (
    <View style={[styles.container, isTablet && styles.containerTablet, isLandscape && styles.containerLandscape]}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, isTablet && styles.scrollContentTablet,
          isLandscape && styles.scrollContentLandscape]}
        onContentSizeChange={() => {
          scrollRef.current?.scrollToEnd({ animated: true });
        }}
      >
        {items.length === 0 ? (
          <View style={[styles.emptyContainer, isLandscape && styles.emptyContainerLandscape]}>
            <Text style={[styles.emptyText, isTablet && styles.emptyTextTablet]}>
              Pilih kartu di bawah untuk menyusun kalimat
            </Text>
          </View>
        ) : (
          items.map((item, index) => (
            <Pressable
              key={item.instanceId}
              accessibilityRole="button"
              accessibilityLabel={`Hapus kata ${item.card.name} ke-${index + 1}`}
              accessibilityHint="Ketuk untuk menghapus kartu ini dari kalimat"
              onPress={() => onRemoveItem(item.instanceId)}
              style={({ pressed }) => [
                styles.stripCard,
                isTablet && styles.stripCardTablet,
                isLandscape && styles.stripCardLandscape,
                pressed && styles.cardPressed,
              ]}
            >
              {item.card.image ? <Image source={item.card.image} resizeMode="contain" resizeMethod="resize"
                accessible={false} style={{ width: placeholderSize, height: placeholderSize }} /> : <PecsPlaceholder
                size={placeholderSize}
                lineColor="#374151"
                backgroundColor="#F9FAFB"
              />}
              <Text
                numberOfLines={1}
                style={[styles.cardLabel, isTablet && styles.cardLabelTablet, isLandscape && styles.cardLabelLandscape]}
              >
                {item.card.name}
              </Text>
            </Pressable>
          ))
        )}
      </ScrollView>

      {/* Wireframe's bottom indicator bar */}
      <View style={styles.indicatorTrack}>
        <View style={[styles.indicatorThumb, isTablet && styles.indicatorThumbTablet]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#E5E7EB',
    minHeight: 110,
    justifyContent: 'center',
  },
  containerTablet: {
    minHeight: 124,
  },
  containerLandscape: {
    minHeight: 80,
  },
  scrollContent: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 100,
  },
  scrollContentTablet: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 16,
    minHeight: 114,
  },
  scrollContentLandscape: {
    paddingVertical: 6,
    minHeight: 72,
  },
  emptyContainer: {
    flex: 1,
    minHeight: 80,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  emptyContainerLandscape: {
    minHeight: 56,
  },
  emptyText: {
    fontSize: 15,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  emptyTextTablet: {
    fontSize: 17,
  },
  stripCard: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 4,
    minWidth: 70,
  },
  stripCardTablet: {
    minWidth: 84,
    padding: 6,
  },
  stripCardLandscape: {
    padding: 4,
  },
  cardPressed: {
    opacity: 0.6,
    transform: [{ scale: 0.95 }],
  },
  cardLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginTop: 4,
    textAlign: 'center',
  },
  cardLabelTablet: {
    fontSize: 16,
    marginTop: 6,
  },
  cardLabelLandscape: {
    marginTop: 4,
  },
  indicatorTrack: {
    height: 4,
    backgroundColor: '#E5E7EB',
    width: '100%',
    alignItems: 'center',
  },
  indicatorThumb: {
    width: 60,
    height: 4,
    backgroundColor: '#9CA3AF',
    borderRadius: 2,
  },
  indicatorThumbTablet: {
    width: 90,
  },
});

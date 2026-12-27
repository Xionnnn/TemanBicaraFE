import { Fragment, type ElementRef, type ReactNode, useEffect, useRef, useState } from 'react';
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
  Pressable,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { ArrowIcon, PecsPlaceholder } from './PecsIcons';
import type { PecsCard } from './types';
import { CATALOG_BACKGROUND, readableTextColor } from '../../catalog/color';

export type PecsCardLayout = {
  width: number;
  imageSize: number;
  cardStyle: StyleProp<ViewStyle>;
  labelStyle: StyleProp<TextStyle>;
  labelLines: 1 | 2;
};

type PecsCardGridProps<T> = {
  cards: T[];
  onSelectCard?: (card: T) => void;
  renderCard?: (card: T, layout: PecsCardLayout) => ReactNode;
  pagination?: {
    hasPreviousPage: boolean;
    hasNextPage: boolean;
    onPreviousPage: () => void;
    onNextPage: () => void;
  };
  previousLabel?: string;
  nextLabel?: string;
  listLabel?: string;
  footer?: ReactNode;
  largeNavigation?: boolean;
  backgroundColor?: string;
};

const GRID_VERTICAL_PADDING = 4;
const CARD_BORDER_WIDTH = 2;
const LANDSCAPE_CARD_PADDING = 8;
const LANDSCAPE_LABEL_MARGIN = 6;
const LANDSCAPE_LABEL_LINE_HEIGHT = 28;

export function PecsCardGrid<T extends Pick<PecsCard, 'id' | 'name'> & { image?: PecsCard['image'] }>({ cards, onSelectCard, renderCard,
  pagination, previousLabel = 'Kartu sebelumnya', nextLabel = 'Kartu berikutnya',
  listLabel = 'Daftar kartu PECS', footer, largeNavigation = false,
  backgroundColor = CATALOG_BACKGROUND }: PecsCardGridProps<T>) {
  const scrollViewRef = useRef<ElementRef<typeof ScrollView>>(null);
  const [scrollY, setScrollY] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);
  const [containerWidth, setContainerWidth] = useState(0);

  const { width, height, fontScale } = useWindowDimensions();
  const isTablet = width >= 600;
  const isLandscape = width > height;
  const numColumns = isTablet ? 4 : 2;

  // Responsive sizing calculations
  const horizontalPadding = largeNavigation ? (isTablet ? 16 : 12) : isTablet ? 24 : 16;
  const gap = isTablet ? 16 : 14;
  const totalGaps = (numColumns - 1) * gap;
  const availableWidth = (containerWidth > 0 ? containerWidth : width - horizontalPadding * 2) - totalGaps;
  const cardWidth = Math.max(80, Math.floor(availableWidth / numColumns));
  const landscapeInsets = GRID_VERTICAL_PADDING * 2 + CARD_BORDER_WIDTH * 2 +
    LANDSCAPE_CARD_PADDING * 2 + LANDSCAPE_LABEL_MARGIN;
  const landscapeImageHeight = containerHeight > 0
    ? Math.max(44, Math.floor(containerHeight - landscapeInsets - LANDSCAPE_LABEL_LINE_HEIGHT * fontScale * 2))
    : 96;
  const placeholderSize = Math.min(isLandscape ? Math.min(96, landscapeImageHeight) : isTablet ? 135 : 115,
    Math.floor(cardWidth * 0.7));

  const arrowIconSize = largeNavigation
    ? (isLandscape ? 36 : isTablet ? 48 : 40)
    : isLandscape ? 28 : isTablet ? 40 : 36;
  const disabledArrowColor = readableTextColor(backgroundColor);

  // Reset scroll to top whenever the cards list changes (e.g. category changed)
  useEffect(() => {
    scrollViewRef.current?.scrollTo({ y: 0, animated: false });
  }, [cards]);

  const canScrollUp = scrollY > 4;
  const canScrollDown =
    containerHeight > 0
      ? contentHeight > containerHeight + 4 && scrollY < contentHeight - containerHeight - 4
      : cards.length > 4;
  const canGoUp = canScrollUp || pagination?.hasPreviousPage === true;
  const canGoDown = canScrollDown || pagination?.hasNextPage === true;
  const cardLayout: PecsCardLayout = {
    width: cardWidth,
    imageSize: placeholderSize,
    cardStyle: [styles.card, isTablet && styles.cardTablet, isLandscape && styles.cardLandscape, { width: cardWidth }],
    labelStyle: [styles.cardText, isTablet && styles.cardTextTablet, isLandscape && styles.cardTextLandscape],
    labelLines: isLandscape ? 2 : 1,
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setScrollY(event.nativeEvent.contentOffset.y);
  };

  const handleContentSizeChange = (_w: number, height: number) => {
    setContentHeight(height);
  };

  const handleLayout = (event: LayoutChangeEvent) => {
    setContainerHeight(event.nativeEvent.layout.height);
    setContainerWidth(event.nativeEvent.layout.width);
  };

  const handleUp = () => {
    if (!canGoUp) return;
    if (!canScrollUp) { pagination?.onPreviousPage(); return; }
    const scrollStep = Math.max(160, containerHeight * 0.75);
    const targetY = Math.max(0, scrollY - scrollStep);
    scrollViewRef.current?.scrollTo({ y: targetY, animated: true });
  };

  const handleDown = () => {
    if (!canGoDown) return;
    if (!canScrollDown) { pagination?.onNextPage(); return; }
    const scrollStep = Math.max(160, containerHeight * 0.75);
    const maxScroll = Math.max(0, contentHeight - containerHeight);
    const targetY = Math.min(maxScroll, scrollY + scrollStep);
    scrollViewRef.current?.scrollTo({ y: targetY, animated: true });
  };

  // Determine spacers needed for left-aligning the last row
  const remainder = cards.length % numColumns;
  const spacerCount = remainder === 0 ? 0 : numColumns - remainder;

  return (
    <View
      style={[
        styles.container,
        isTablet && styles.containerTablet,
        isLandscape && styles.containerLandscape,
        { paddingHorizontal: horizontalPadding, backgroundColor },
      ]}
    >
      {/* Top Wide Up Arrow */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={previousLabel}
        accessibilityHint="Menggeser daftar kartu ke atas"
        accessibilityState={{ disabled: !canGoUp }}
        disabled={!canGoUp}
        onPress={handleUp}
        style={({ pressed }) => [
          styles.wideArrowButton,
          isTablet && styles.wideArrowButtonTablet,
          isLandscape && styles.wideArrowButtonLandscape,
          largeNavigation && styles.wideArrowButtonLarge,
          largeNavigation && isTablet && styles.wideArrowButtonLargeTablet,
          largeNavigation && isLandscape && styles.wideArrowButtonLargeLandscape,
          !canGoUp && [styles.arrowDisabled, { borderColor: disabledArrowColor }],
          pressed && canGoUp && styles.pressed,
        ]}
      >
        <ArrowIcon direction="up" size={arrowIconSize} color={canGoUp ? '#111827' : disabledArrowColor} />
      </Pressable>

      {/* Scrollable Responsive Cards Grid */}
      <ScrollView
        ref={scrollViewRef}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={handleScroll}
        onContentSizeChange={handleContentSizeChange}
        onLayout={handleLayout}
        style={styles.gridScrollView}
        contentContainerStyle={[styles.gridContent, { gap }]}
        accessibilityRole="list"
        accessibilityLabel={listLabel}
      >
        {cards.map((card) => renderCard ? (
          <Fragment key={card.id}>{renderCard(card, cardLayout)}</Fragment>
        ) : (
          <Pressable
            key={card.id}
            accessibilityRole="button"
            accessibilityLabel={`Pilih kartu ${card.name}`}
            accessibilityHint="Menambahkan kartu ini ke baris kalimat"
            onPress={() => onSelectCard?.(card)}
            style={({ pressed }) => [
              cardLayout.cardStyle,
              pressed && styles.cardPressed,
            ]}
          >
            {card.image ? <Image source={card.image}
              resizeMode="contain" resizeMethod="resize" accessible={false}
              style={{ width: placeholderSize, height: placeholderSize }} /> : <PecsPlaceholder
              size={placeholderSize}
              lineColor="#1F2937"
              backgroundColor="#F3F4F6"
            />}
            <Text
              numberOfLines={cardLayout.labelLines}
              style={cardLayout.labelStyle}
            >
              {card.name}
            </Text>
          </Pressable>
        ))}

        {/* Invisible spacers to keep the last row cleanly aligned to the left */}
        {spacerCount > 0 &&
          Array.from({ length: spacerCount }).map((_, i) => (
            <View key={`grid-spacer-${i}`} style={{ width: cardWidth }} />
          ))}
        {footer}
      </ScrollView>

      {/* Bottom Wide Down Arrow */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={nextLabel}
        accessibilityHint="Menggeser daftar kartu ke bawah"
        accessibilityState={{ disabled: !canGoDown }}
        disabled={!canGoDown}
        onPress={handleDown}
        style={({ pressed }) => [
          styles.wideArrowButton,
          isTablet && styles.wideArrowButtonTablet,
          isLandscape && styles.wideArrowButtonLandscape,
          largeNavigation && styles.wideArrowButtonLarge,
          largeNavigation && isTablet && styles.wideArrowButtonLargeTablet,
          largeNavigation && isLandscape && styles.wideArrowButtonLargeLandscape,
          !canGoDown && [styles.arrowDisabled, { borderColor: disabledArrowColor }],
          pressed && canGoDown && styles.pressed,
        ]}
      >
        <ArrowIcon direction="down" size={arrowIconSize} color={canGoDown ? '#111827' : disabledArrowColor} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingVertical: 12,
  },
  containerTablet: {
    paddingVertical: 14,
  },
  containerLandscape: {
    paddingVertical: 8,
  },
  wideArrowButton: {
    width: '100%',
    height: 52,
    borderRadius: 8,
    backgroundColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#6B7280',
  },
  wideArrowButtonTablet: {
    height: 56,
    borderRadius: 10,
  },
  wideArrowButtonLandscape: {
    height: 44,
  },
  wideArrowButtonLarge: {
    height: 64,
  },
  wideArrowButtonLargeTablet: {
    height: 72,
  },
  wideArrowButtonLargeLandscape: {
    height: 60,
  },
  // Hollow, because a filled disabled button stands out more than the active one on light backgrounds.
  arrowDisabled: {
    backgroundColor: 'transparent',
    opacity: 0.3,
  },
  gridScrollView: {
    flex: 1,
    marginVertical: 8,
  },
  gridContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingVertical: GRID_VERTICAL_PADDING,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: CARD_BORDER_WIDTH,
    borderColor: '#6B7280',
    minHeight: 160,
  },
  cardTablet: {
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 12,
    minHeight: 180,
  },
  cardLandscape: {
    paddingVertical: LANDSCAPE_CARD_PADDING,
    minHeight: 44,
  },
  cardPressed: {
    opacity: 0.8,
    backgroundColor: '#E5E7EB',
    transform: [{ scale: 0.97 }],
  },
  cardText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    marginTop: 10,
    textAlign: 'center',
  },
  cardTextTablet: {
    fontSize: 22,
    marginTop: 12,
  },
  cardTextLandscape: {
    lineHeight: LANDSCAPE_LABEL_LINE_HEIGHT,
    marginTop: LANDSCAPE_LABEL_MARGIN,
  },
  pressed: {
    opacity: 0.7,
  },
});

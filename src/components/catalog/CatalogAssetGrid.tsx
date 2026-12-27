import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react-native';
import { resolveAssetImage } from '../../catalog/images';
import { readableTextColor } from '../../catalog/color';
import { pageWithFixedSlots } from '../../catalog/paging';
import type { CatalogAsset } from '../../catalog/types';
import { PecsCardGrid } from '../pecs/PecsCardGrid';
import { PecsPlaceholder } from '../pecs/PecsIcons';
import { PencilButton } from './CatalogControls';

type Props = {
  assets: CatalogAsset[];
  onCreate?: () => void;
  onEdit: (asset: CatalogAsset) => void;
  backgroundColor: string;
};
type GridEntry = CatalogAsset | { id: string; name: string; kind: 'create' };

export function CatalogAssetGrid({ assets, onCreate, onEdit, backgroundColor }: Props) {
  const [requestedPage, setRequestedPage] = useState(0);
  const { width } = useWindowDimensions();
  const slots = width >= 600 ? 8 : 4;
  const { items, page, totalPages } = useMemo(() => pageWithFixedSlots(assets, requestedPage, slots, onCreate ? 1 : 0),
    [assets, requestedPage, slots, onCreate]);
  const entries = useMemo<GridEntry[]>(() => onCreate
    ? [{ id: 'create-word', name: 'Tambah kata', kind: 'create' }, ...items] : items, [items, onCreate]);

  return <PecsCardGrid cards={entries} largeNavigation backgroundColor={backgroundColor}
    previousLabel="Halaman gambar sebelumnya" nextLabel="Halaman gambar berikutnya" listLabel="Daftar gambar dalam kamus"
    pagination={{ hasPreviousPage: page > 0, hasNextPage: page < totalPages - 1,
      onPreviousPage: () => setRequestedPage(page - 1), onNextPage: () => setRequestedPage(page + 1) }}
    footer={assets.length === 0 ? <Text style={[styles.empty, { color: readableTextColor(backgroundColor) }]}>Kamus ini belum berisi gambar.</Text> : undefined}
    renderCard={(entry, layout) => {
      if ('kind' in entry) return (
        <Pressable accessibilityRole="button" accessibilityLabel="Tambah kata baru" onPress={onCreate}
          style={({ pressed }) => [layout.cardStyle, pressed && styles.pressed]}>
          <View style={[styles.imageBox, { width: layout.imageSize, height: layout.imageSize }]}>
            <Plus size={Math.round(layout.imageSize * 0.7)} color="#111827" strokeWidth={2} accessible={false} />
          </View>
          <Text numberOfLines={layout.labelLines} style={layout.labelStyle}>Tambah kata</Text>
        </Pressable>
      );
      const image = resolveAssetImage(entry);
      return <View style={{ width: layout.width }}>
        <View accessible accessibilityLabel={`Kata ${entry.name}`} style={layout.cardStyle}>
          {image ? (
            <Image source={image} resizeMode="contain" resizeMethod="resize" accessible={false}
              style={{ width: layout.imageSize, height: layout.imageSize }} />
          ) : (
            <PecsPlaceholder size={layout.imageSize} lineColor="#1F2937" backgroundColor="#F3F4F6" />
          )}
          <Text numberOfLines={layout.labelLines} style={layout.labelStyle}>{entry.name}</Text>
        </View>
        <PencilButton label={`Ubah kata ${entry.name}`} onPress={() => onEdit(entry)} />
      </View>;
    }} />;
}

const styles = StyleSheet.create({
  imageBox: { alignItems: 'center', justifyContent: 'center' },
  empty: { width: '100%', fontSize: 16, fontWeight: '600', textAlign: 'center', padding: 12 },
  pressed: { opacity: 0.75 },
});
